/**
 * AI Assistant API Routes
 * Provides AI-powered features for end users using Anthropic Claude API
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { AppType } from "../types";
import { githubService } from "../services/github";
import { db } from "../db";

const aiRouter = new Hono<AppType>();

// Anthropic API configuration (read dynamically to support runtime env changes)
const getAnthropicApiKey = () => process.env.ANTHROPIC_API_KEY || process.env.EXPO_PUBLIC_VIBECODE_ANTHROPIC_API_KEY;
const ANTHROPIC_BASE_URL = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";

/**
 * POST /api/ai/chat
 * Chat with AI assistant about GitHub topics, repos, and trends
 */
aiRouter.post(
  "/chat",
  zValidator(
    "json",
    z.object({
      message: z.string().min(1).max(1000),
      context: z.object({
        followedTopics: z.array(z.string()).optional(),
        currentRepo: z.string().optional(),
        currentTopic: z.string().optional(),
      }).optional(),
      conversationHistory: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })).optional(),
    })
  ),
  async (c) => {
    const { message, context, conversationHistory } = c.req.valid("json");

    const ANTHROPIC_API_KEY = getAnthropicApiKey();
    if (!ANTHROPIC_API_KEY) {
      return c.json({ error: "AI service not configured" }, 500);
    }

    try {
      console.log(`🤖 [AI Chat] User message: "${message.substring(0, 50)}..."`);

      // Fetch trending topics from database
      const trendingTopics = await db.topic.findMany({
        orderBy: { trendingScore: "desc" },
        take: 10,
        select: {
          name: true,
          displayName: true,
          trendingScore: true,
          repoCount: true,
        },
      });

      // Fetch top repositories (by stars) from followed topics if available
      let topRepos: Array<{ nameWithOwner: string; description: string | null; stargazerCount: number; primaryLanguage: string | null }> = [];
      if (context?.followedTopics && context.followedTopics.length > 0) {
        // Get repos that match the user's followed topics
        topRepos = await db.repository.findMany({
          where: {
            topics: {
              contains: context.followedTopics[0], // Search for first followed topic in JSON topics field
            },
          },
          orderBy: { stargazerCount: "desc" },
          take: 5,
          select: {
            nameWithOwner: true,
            description: true,
            stargazerCount: true,
            primaryLanguage: true,
          },
        });
      }

      // If no repos from followed topics, get general trending repos
      if (topRepos.length === 0) {
        topRepos = await db.repository.findMany({
          orderBy: { trendingScore: "desc" },
          take: 5,
          select: {
            nameWithOwner: true,
            description: true,
            stargazerCount: true,
            primaryLanguage: true,
          },
        });
      }

      // Build system prompt with actual data
      let systemPrompt = `You are an AI assistant for Topic Nexus, a GitHub topic discovery app. Help users discover repositories, topics, and trends based on their interests.

IMPORTANT: When users ask about topics or repos, you MUST recommend from the actual data provided below. Do NOT make up repositories or topics.

## Trending Topics Right Now:
${trendingTopics.map((t: { displayName: string; repoCount: number; trendingScore: number }) => `- ${t.displayName} (${t.repoCount} repos, trending score: ${t.trendingScore.toFixed(1)})`).join('\n')}

## Top Repositories${context?.followedTopics ? ` (related to user's interests: ${context.followedTopics.join(', ')})` : ''}:
${topRepos.map(r => `- ${r.nameWithOwner} - ${r.description || 'No description'} (⭐ ${r.stargazerCount}, ${r.primaryLanguage || 'N/A'})`).join('\n')}`;

      if (context?.followedTopics && context.followedTopics.length > 0) {
        systemPrompt += `\n\nThe user follows these topics: ${context.followedTopics.join(", ")}. Prioritize recommendations related to these topics.`;
      }

      if (context?.currentRepo) {
        systemPrompt += `\n\nThe user is currently viewing the repository: ${context.currentRepo}`;
      }

      if (context?.currentTopic) {
        systemPrompt += `\n\nThe user is currently viewing the topic: ${context.currentTopic}`;
      }

      systemPrompt += `\n\nProvide clear, engaging, and personalized recommendations. Explain WHY each repo or topic is useful and what makes it stand out.`;

      // Build messages array
      const messages = [
        ...(conversationHistory || []),
        { role: "user", content: message }
      ];

      // Call Anthropic API
      const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1024,
          system: systemPrompt,
          messages: messages,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ [AI Chat] Anthropic API error:`, errorText);

        let errorMessage = "AI service error";
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.type === "authentication_error") {
            errorMessage = "authentication error: invalid API key";
          } else if (errorData.error?.type === "rate_limit_error") {
            errorMessage = "rate limit exceeded";
          }
        } catch {
          // If parsing fails, use default message
        }

        return c.json({ error: errorMessage }, 500);
      }

      const data = await response.json() as { id: string; content: Array<{ text: string }> };
      const aiMessage = data.content?.[0]?.text || "No response generated";

      console.log(`✅ [AI Chat] Response generated (${aiMessage.length} chars)`);

      return c.json({
        message: aiMessage,
        conversationId: data.id,
      });
    } catch (error) {
      console.error("❌ [AI Chat] Error:", error);
      return c.json(
        {
          error: "Failed to generate AI response",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * POST /api/ai/summarize-repo
 * Generate AI summary of a repository in plain English
 */
aiRouter.post(
  "/summarize-repo",
  zValidator(
    "json",
    z.object({
      owner: z.string(),
      repo: z.string(),
    })
  ),
  async (c) => {
    const { owner, repo } = c.req.valid("json");

    const ANTHROPIC_API_KEY = getAnthropicApiKey();
    if (!ANTHROPIC_API_KEY) {
      return c.json({ error: "AI service not configured" }, 500);
    }

    try {
      console.log(`📝 [AI Summary] Generating summary for ${owner}/${repo}`);

      // Fetch repository details from GitHub
      const repoDetails = await githubService.fetchRepoDetails(owner, repo);

      if (!repoDetails) {
        return c.json({ error: "Repository not found" }, 404);
      }

      // Fetch README if available
      let readmeContent = "";
      try {
        const contents = await githubService.fetchRepoContents({ owner, repo, path: "README.md" });
        if (contents.type === "file" && contents.content) {
          readmeContent = contents.content.substring(0, 5000); // Limit to first 5000 chars
        }
      } catch (error) {
        console.log(`  No README found for ${owner}/${repo}`);
      }

      // Build prompt for AI
      const prompt = `Analyze this GitHub repository and provide a clear, concise summary in 2-3 sentences that a non-technical person can understand.

Repository: ${repoDetails.nameWithOwner}
Description: ${repoDetails.description || "No description"}
Stars: ${repoDetails.stargazerCount}
Language: ${repoDetails.primaryLanguage?.name || "Not specified"}
Topics: ${repoDetails.repositoryTopics.nodes.map(n => n.topic.name).join(", ") || "None"}
${readmeContent ? `\nREADME excerpt:\n${readmeContent}` : ""}

Provide:
1. What this project does (in simple terms)
2. Who would use it and why
3. Key features or benefits

Keep it under 150 words and use plain English.`;

      // Call Anthropic API
      const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 500,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ [AI Summary] Anthropic API error:`, errorText);

        let errorMessage = "AI service error";
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.type === "authentication_error") {
            errorMessage = "authentication error: invalid API key";
          } else if (errorData.error?.type === "rate_limit_error") {
            errorMessage = "rate limit exceeded";
          }
        } catch {
          // If parsing fails, use default message
        }

        return c.json({ error: errorMessage }, 500);
      }

      const data = await response.json() as { content: Array<{ text: string }> };
      const summary = data.content?.[0]?.text || "Unable to generate summary";

      console.log(`✅ [AI Summary] Generated summary for ${owner}/${repo}`);

      return c.json({
        summary,
        repository: {
          nameWithOwner: repoDetails.nameWithOwner,
          stars: repoDetails.stargazerCount,
          language: repoDetails.primaryLanguage?.name,
        },
      });
    } catch (error) {
      console.error("❌ [AI Summary] Error:", error);
      return c.json(
        {
          error: "Failed to generate repository summary",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * POST /api/ai/explain-trend
 * Explain why a topic is trending with AI analysis
 */
aiRouter.post(
  "/explain-trend",
  zValidator(
    "json",
    z.object({
      topicName: z.string(),
    })
  ),
  async (c) => {
    const { topicName } = c.req.valid("json");

    const ANTHROPIC_API_KEY = getAnthropicApiKey();
    if (!ANTHROPIC_API_KEY) {
      return c.json({ error: "AI service not configured" }, 500);
    }

    try {
      console.log(`🔥 [AI Trend] Explaining trend for topic: ${topicName}`);

      // Fetch topic repositories to analyze
      const repos = await githubService.fetchTopicRepositories({
        topic: topicName,
        sort: "stars",
        limit: 10,
      });

      // Build prompt with repository data
      const repoList = repos.items
        .slice(0, 5)
        .map(
          (r) =>
            `- ${r.nameWithOwner}: ${r.description || "No description"} (${r.stargazerCount} stars, updated ${r.updatedAt})`
        )
        .join("\n");

      const prompt = `Analyze why the GitHub topic "${topicName}" is trending and explain it in 2-3 sentences that anyone can understand.

Top repositories in this topic:
${repoList}

Consider:
- Recent activity and stars growth
- Industry trends and relevance
- What problems these repos solve
- Why developers are interested now

Provide a clear, engaging explanation in plain English.`;

      // Call Anthropic API
      const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 400,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ [AI Trend] Anthropic API error:`, errorText);

        let errorMessage = "AI service error";
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.type === "authentication_error") {
            errorMessage = "authentication error: invalid API key";
          } else if (errorData.error?.type === "rate_limit_error") {
            errorMessage = "rate limit exceeded";
          }
        } catch {
          // If parsing fails, use default message
        }

        return c.json({ error: errorMessage }, 500);
      }

      const data = await response.json() as { content: Array<{ text: string }> };
      const explanation = data.content?.[0]?.text || "Unable to explain trend";

      console.log(`✅ [AI Trend] Generated explanation for ${topicName}`);

      return c.json({
        explanation,
        topicName,
        topRepositories: repos.items.slice(0, 5).map((r) => ({
          nameWithOwner: r.nameWithOwner,
          stars: r.stargazerCount,
          description: r.description,
        })),
      });
    } catch (error) {
      console.error("❌ [AI Trend] Error:", error);
      return c.json(
        {
          error: "Failed to explain trend",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * POST /api/ai/smart-search
 * Natural language search for repositories
 */
aiRouter.post(
  "/smart-search",
  zValidator(
    "json",
    z.object({
      query: z.string().min(1).max(200),
    })
  ),
  async (c) => {
    const { query } = c.req.valid("json");

    const ANTHROPIC_API_KEY = getAnthropicApiKey();
    if (!ANTHROPIC_API_KEY) {
      return c.json({ error: "AI service not configured" }, 500);
    }

    try {
      console.log(`🔍 [AI Search] Smart search query: "${query}"`);

      // Use AI to extract search keywords and intent
      const prompt = `Extract the key GitHub search terms from this natural language query. Return ONLY a comma-separated list of search keywords, no explanation.

Query: "${query}"

Example:
Query: "Find React hooks for data fetching"
Output: react, hooks, data-fetching, fetch

Query: "Best Python machine learning libraries"
Output: python, machine-learning, ml, library

Now extract keywords for the user's query:`;

      const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 100,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ [AI Search] Anthropic API error:`, errorText);

        let errorMessage = "AI service error";
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.type === "authentication_error") {
            errorMessage = "authentication error: invalid API key";
          } else if (errorData.error?.type === "rate_limit_error") {
            errorMessage = "rate limit exceeded";
          }
        } catch {
          // If parsing fails, use default message
        }

        return c.json({ error: errorMessage }, 500);
      }

      const data = await response.json() as { content: Array<{ text: string }> };
      const keywords = data.content?.[0]?.text.trim() || query;

      console.log(`  Extracted keywords: ${keywords}`);

      // Search GitHub with extracted keywords
      const searchQuery = keywords.split(",").map((k: string) => k.trim()).join(" ");

      // Use first keyword as topic search
      const primaryKeyword = keywords.split(",")[0]?.trim() || query;
      const repos = await githubService.fetchTopicRepositories({
        topic: primaryKeyword,
        sort: "stars",
        limit: 20,
      });

      console.log(`✅ [AI Search] Found ${repos.items.length} repositories`);

      return c.json({
        query,
        keywords: keywords.split(",").map((k: string) => k.trim()),
        repositories: repos.items.slice(0, 10).map((r) => ({
          nameWithOwner: r.nameWithOwner,
          description: r.description,
          stars: r.stargazerCount,
          language: r.primaryLanguage?.name,
          topics: r.repositoryTopics.nodes.map(n => n.topic.name),
        })),
      });
    } catch (error) {
      console.error("❌ [AI Search] Error:", error);
      return c.json(
        {
          error: "Failed to perform smart search",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

export { aiRouter };
