import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import Anthropic from "@anthropic-ai/sdk";
import type { AppType } from "../types";
import { db } from "../db";
import {
  createCustomViewRequestSchema,
  updateCustomViewRequestSchema,
  getCustomViewRepositoriesQuerySchema,
  aiGenerateViewsRequestSchema,
  type CustomView,
  type CustomViewFilters,
} from "@/shared/contracts";

const customViewsRouter = new Hono<AppType>();

// Helper to serialize CustomView for API response
function serializeCustomView(view: any): CustomView {
  return {
    id: view.id,
    userId: view.userId,
    name: view.name,
    description: view.description,
    filters: JSON.parse(view.filters),
    isDefault: view.isDefault,
    viewOrder: view.viewOrder,
    color: view.color,
    icon: view.icon,
    aiGenerated: view.aiGenerated,
    aiPrompt: view.aiPrompt,
    aiReasoning: view.aiReasoning,
    lastUsedAt: view.lastUsedAt?.toISOString() ?? null,
    usageCount: view.usageCount,
    createdAt: view.createdAt.toISOString(),
    updatedAt: view.updatedAt.toISOString(),
  };
}

// Default views for AI/code-related content
const DEFAULT_VIEWS = [
  {
    name: "🤖 Claude & LLM Projects",
    description: "AI assistants, Claude API integrations, and LLM applications",
    icon: "🤖",
    filters: {
      topics: ["claude", "anthropic", "llm", "ai-assistant", "large-language-models", "claude-code"],
      minStars: 50,
      sortOrder: "updated" as const,
    },
  },
  {
    name: "⚡ React Native & Expo",
    description: "Mobile development with React Native and Expo SDK",
    icon: "⚡",
    filters: {
      topics: ["react-native", "expo", "mobile-development", "cross-platform"],
      languages: ["TypeScript", "JavaScript"],
      minStars: 100,
      sortOrder: "trending" as const,
    },
  },
  {
    name: "🔥 Trending AI Tools",
    description: "Hot AI libraries and frameworks gaining traction",
    icon: "🔥",
    filters: {
      topics: ["artificial-intelligence", "machine-learning", "deep-learning", "ai"],
      minStars: 500,
      sortOrder: "trending" as const,
    },
  },
  {
    name: "💎 TypeScript Gems",
    description: "Well-crafted TypeScript libraries and tools",
    icon: "💎",
    filters: {
      languages: ["TypeScript"],
      minStars: 200,
      sortOrder: "stars" as const,
    },
  },
];

// GET /api/custom-views - Get all custom views for the current user
customViewsRouter.get("/", async (c) => {
  const session = c.get("session");
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let views = await db.customView.findMany({
    where: { userId: session.userId },
    orderBy: [{ viewOrder: "asc" }, { createdAt: "desc" }],
  });

  // If user has no views, try to auto-generate with AI first
  if (views.length === 0) {
    console.log(`🆕 New user ${session.userId} - checking for starred repos to generate AI views`);

    // Check if user has starred repos
    const starredCount = await db.starredRepo.count({
      where: { userId: session.userId },
    });

    if (starredCount >= 10) {
      // User has enough starred repos - generate AI views
      console.log(`✨ User has ${starredCount} starred repos - generating AI views`);

      try {
        // Call the AI generation logic inline
        const starredRepos = await db.starredRepo.findMany({
          where: { userId: session.userId },
          include: { repository: true },
          orderBy: { starredAt: "desc" },
          take: 100,
        });

        // Quick analysis for AI generation
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const recentRepos = starredRepos.filter(s => s.starredAt >= thirtyDaysAgo);

        const topicCount: Record<string, number> = {};
        const recentTopicCount: Record<string, number> = {};

        for (const starred of starredRepos) {
          const repo = starred.repository;
          const isRecent = starred.starredAt >= thirtyDaysAgo;

          if (repo.topics) {
            const topics = JSON.parse(repo.topics);
            for (const topic of topics) {
              topicCount[topic] = (topicCount[topic] ?? 0) + 1;
              if (isRecent) {
                recentTopicCount[topic] = (recentTopicCount[topic] ?? 0) + 1;
              }
            }
          }
        }

        const recentTopTopics = Object.entries(recentTopicCount)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([topic]) => topic);

        // Create AI-generated views if we found recent activity
        if (recentTopTopics.length > 0 && process.env.ANTHROPIC_API_KEY) {
          const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

          const quickPrompt = `Generate 3 smart GitHub repository filter views for a user who recently starred repos in these topics: ${recentTopTopics.join(", ")}.

Return ONLY a JSON array (no markdown):
[
  {
    "name": "Specific View Name",
    "description": "Brief description",
    "icon": "🔥",
    "filters": {
      "topics": ["topic1", "topic2"],
      "minStars": 100,
      "sortOrder": "updated"
    }
  }
]`;

          try {
            const response = await anthropic.messages.create({
              model: "claude-3-5-sonnet-20241022",
              max_tokens: 1500,
              temperature: 0.7,
              messages: [{ role: "user", content: quickPrompt }],
            });

            const content = response.content[0];
            if (content?.type === "text") {
              let jsonText = content.text.trim();
              if (jsonText.startsWith("```json")) {
                jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
              } else if (jsonText.startsWith("```")) {
                jsonText = jsonText.replace(/```\n?/g, "");
              }

              const aiViews = JSON.parse(jsonText);
              const createdViews = [];

              for (let i = 0; i < aiViews.length; i++) {
                const aiView = aiViews[i];
                const newView = await db.customView.create({
                  data: {
                    userId: session.userId,
                    name: aiView.name,
                    description: aiView.description ?? null,
                    filters: JSON.stringify(aiView.filters),
                    icon: aiView.icon ?? null,
                    color: null,
                    viewOrder: i,
                    isDefault: true,
                    aiGenerated: true,
                  },
                });
                createdViews.push(newView);
              }

              views = createdViews;
              console.log(`✅ Created ${createdViews.length} AI-generated views for new user`);
            }
          } catch (aiError) {
            console.error("❌ AI generation failed, falling back to defaults:", aiError);
          }
        }
      } catch (error) {
        console.error("❌ Error during AI view generation:", error);
      }
    }

    // Fallback to default views if AI generation didn't work or not enough starred repos
    if (views.length === 0) {
      console.log(`📋 Seeding with default views`);
      const createdViews = [];
      for (let i = 0; i < DEFAULT_VIEWS.length; i++) {
        const defaultView = DEFAULT_VIEWS[i]!;
        const newView = await db.customView.create({
          data: {
            userId: session.userId,
            name: defaultView.name,
            description: defaultView.description,
            filters: JSON.stringify(defaultView.filters),
            icon: defaultView.icon,
            color: null,
            viewOrder: i,
            isDefault: true,
            aiGenerated: false,
          },
        });
        createdViews.push(newView);
      }
      views = createdViews;
    }
  }

  return c.json({
    views: views.map(serializeCustomView),
  });
});

// POST /api/custom-views - Create a new custom view
customViewsRouter.post("/", zValidator("json", createCustomViewRequestSchema), async (c) => {
  const session = c.get("session");
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const body = c.req.valid("json");

  // Get the highest viewOrder to append new view at the end
  const maxOrderView = await db.customView.findFirst({
    where: { userId: session.userId },
    orderBy: { viewOrder: "desc" },
    select: { viewOrder: true },
  });

  const newView = await db.customView.create({
    data: {
      userId: session.userId,
      name: body.name,
      description: body.description ?? null,
      filters: JSON.stringify(body.filters),
      color: body.color ?? null,
      icon: body.icon ?? null,
      viewOrder: (maxOrderView?.viewOrder ?? -1) + 1,
      isDefault: false,
      aiGenerated: false,
    },
  });

  return c.json({
    view: serializeCustomView(newView),
  });
});

// GET /api/custom-views/:id - Get a specific custom view
customViewsRouter.get("/:id", async (c) => {
  const session = c.get("session");
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");

  const view = await db.customView.findFirst({
    where: { id, userId: session.userId },
  });

  if (!view) {
    return c.json({ error: "View not found" }, 404);
  }

  return c.json({
    view: serializeCustomView(view),
  });
});

// PUT /api/custom-views/:id - Update a custom view
customViewsRouter.put("/:id", zValidator("json", updateCustomViewRequestSchema), async (c) => {
  const session = c.get("session");
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");
  const body = c.req.valid("json");

  // Check if view exists and belongs to user
  const existingView = await db.customView.findFirst({
    where: { id, userId: session.userId },
  });

  if (!existingView) {
    return c.json({ error: "View not found" }, 404);
  }

  const updateData: any = {};
  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.filters !== undefined) updateData.filters = JSON.stringify(body.filters);
  if (body.color !== undefined) updateData.color = body.color;
  if (body.icon !== undefined) updateData.icon = body.icon;
  if (body.viewOrder !== undefined) updateData.viewOrder = body.viewOrder;

  const updatedView = await db.customView.update({
    where: { id },
    data: updateData,
  });

  return c.json({
    view: serializeCustomView(updatedView),
  });
});

// DELETE /api/custom-views/:id - Delete a custom view
customViewsRouter.delete("/:id", async (c) => {
  const session = c.get("session");
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");

  // Check if view exists and belongs to user
  const existingView = await db.customView.findFirst({
    where: { id, userId: session.userId },
  });

  if (!existingView) {
    return c.json({ error: "View not found" }, 404);
  }

  await db.customView.delete({
    where: { id },
  });

  return c.json({ success: true });
});

// GET /api/custom-views/:id/repositories - Get repositories for a custom view
customViewsRouter.get(
  "/:id/repositories",
  zValidator("query", getCustomViewRepositoriesQuerySchema),
  async (c) => {
    const session = c.get("session");
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const id = c.req.param("id");
    const query = c.req.valid("query");
    const limit = parseInt(query.limit);
    const offset = parseInt(query.offset);

    // Get the view
    const view = await db.customView.findFirst({
      where: { id, userId: session.userId },
    });

    if (!view) {
      return c.json({ error: "View not found" }, 404);
    }

    // Parse filters
    const filters: CustomViewFilters = JSON.parse(view.filters);

    // Build query
    const where: any = {};

    // Topic filter
    if (filters.topics && filters.topics.length > 0) {
      where.OR = filters.topics.map((topic) => ({
        topics: {
          contains: topic,
        },
      }));
    }

    // Language filter
    if (filters.languages && filters.languages.length > 0) {
      where.primaryLanguage = {
        in: filters.languages,
      };
    }

    // Stars filter
    if (filters.minStars !== undefined || filters.maxStars !== undefined) {
      where.stargazerCount = {};
      if (filters.minStars !== undefined) {
        where.stargazerCount.gte = filters.minStars;
      }
      if (filters.maxStars !== undefined) {
        where.stargazerCount.lte = filters.maxStars;
      }
    }

    // Keywords filter
    if (filters.keywords && filters.keywords.length > 0) {
      where.OR = [
        ...(where.OR ?? []),
        ...filters.keywords.flatMap((keyword) => [
          { name: { contains: keyword, mode: "insensitive" } },
          { description: { contains: keyword, mode: "insensitive" } },
          { nameWithOwner: { contains: keyword, mode: "insensitive" } },
        ]),
      ];
    }

    // Date range filter
    if (filters.dateRange && filters.dateRange !== "all") {
      const now = new Date();
      const dateRangeMap = {
        day: 1,
        week: 7,
        month: 30,
        year: 365,
      };
      const days = dateRangeMap[filters.dateRange];
      const dateThreshold = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      where.createdAt = {
        gte: dateThreshold,
      };
    }

    // Sort order
    let orderBy: any = {};
    switch (filters.sortOrder) {
      case "stars":
        orderBy = { stargazerCount: "desc" };
        break;
      case "forks":
        orderBy = { forkCount: "desc" };
        break;
      case "updated":
        orderBy = { updatedAt: "desc" };
        break;
      case "trending":
        orderBy = { trendingScore: "desc" };
        break;
      default:
        orderBy = { stargazerCount: "desc" };
    }

    // Get total count
    const total = await db.repository.count({ where });

    // Get repositories
    const repositories = await db.repository.findMany({
      where,
      orderBy,
      take: limit,
      skip: offset,
    });

    // Update view usage
    await db.customView.update({
      where: { id },
      data: {
        lastUsedAt: new Date(),
        usageCount: { increment: 1 },
      },
    });

    // Serialize repositories
    const serializedRepos = repositories.map((repo) => ({
      ...repo,
      languages: repo.languages ? JSON.parse(repo.languages) : null,
      topics: repo.topics ? JSON.parse(repo.topics) : null,
      createdAt: repo.createdAt.toISOString(),
      updatedAt: repo.updatedAt.toISOString(),
      pushedAt: repo.pushedAt?.toISOString() ?? null,
      lastFetchedAt: repo.lastFetchedAt.toISOString(),
    }));

    return c.json({
      repositories: serializedRepos,
      total,
      hasMore: offset + limit < total,
    });
  }
);

// POST /api/custom-views/ai-generate - AI-generate custom views based on starred repos
customViewsRouter.post(
  "/ai-generate",
  zValidator("json", aiGenerateViewsRequestSchema),
  async (c) => {
    const session = c.get("session");
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const body = c.req.valid("json");
    const limit = body.limit ?? 3;

    // Get user's starred repos (last 100, ordered by most recent)
    const starredRepos = await db.starredRepo.findMany({
      where: { userId: session.userId },
      include: {
        repository: true,
      },
      orderBy: { starredAt: "desc" },
      take: 100,
    });

    if (starredRepos.length === 0) {
      return c.json({
        views: [],
        reasoning: "No starred repositories found. Star some repositories to get AI-generated views!",
      });
    }

    // Separate recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentRepos = starredRepos.filter(s => s.starredAt >= thirtyDaysAgo);

    // Analyze starred repos to extract patterns (with recency weighting)
    const languageCount: Record<string, number> = {};
    const recentLanguageCount: Record<string, number> = {};
    const topicCount: Record<string, number> = {};
    const recentTopicCount: Record<string, number> = {};
    const starRanges: number[] = [];
    const recentRepoNames: string[] = [];

    for (const starred of starredRepos) {
      const repo = starred.repository;
      const isRecent = starred.starredAt >= thirtyDaysAgo;

      if (isRecent) {
        recentRepoNames.push(repo.nameWithOwner);
      }

      // Count languages
      if (repo.primaryLanguage) {
        languageCount[repo.primaryLanguage] = (languageCount[repo.primaryLanguage] ?? 0) + 1;
        if (isRecent) {
          recentLanguageCount[repo.primaryLanguage] = (recentLanguageCount[repo.primaryLanguage] ?? 0) + 1;
        }
      }

      // Count topics
      if (repo.topics) {
        const topics = JSON.parse(repo.topics);
        for (const topic of topics) {
          topicCount[topic] = (topicCount[topic] ?? 0) + 1;
          if (isRecent) {
            recentTopicCount[topic] = (recentTopicCount[topic] ?? 0) + 1;
          }
        }
      }

      // Track star ranges
      starRanges.push(repo.stargazerCount);
    }

    // Get top languages and topics (prioritizing recent activity)
    const topLanguages = Object.entries(languageCount)
      .sort((a, b) => {
        const recentA = recentLanguageCount[a[0]] || 0;
        const recentB = recentLanguageCount[b[0]] || 0;
        // Weight recent 3x more
        return (recentB * 3 + b[1]) - (recentA * 3 + a[1]);
      })
      .slice(0, 5)
      .map(([lang]) => lang);

    const topTopics = Object.entries(topicCount)
      .sort((a, b) => {
        const recentA = recentTopicCount[a[0]] || 0;
        const recentB = recentTopicCount[b[0]] || 0;
        // Weight recent 3x more
        return (recentB * 3 + b[1]) - (recentA * 3 + a[1]);
      })
      .slice(0, 15)
      .map(([topic]) => topic);

    const recentTopTopics = Object.entries(recentTopicCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([topic]) => topic);

    // Build AI prompt with recent activity emphasis
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const prompt = `You are an AI assistant that helps developers discover GitHub repositories. Based on a user's starred repositories, generate ${limit} custom view configurations that will help them discover NEW repositories they haven't starred yet.

User's GitHub Activity Analysis:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 Overall Stats:
- Total starred repos analyzed: ${starredRepos.length}
- Recent activity (last 30 days): ${recentRepos.length} repos starred

🔥 Recent Topics (Last 30 Days) - PRIORITIZE THESE:
${recentTopTopics.length > 0 ? recentTopTopics.join(", ") : "None"}

📈 All-Time Top Topics:
${topTopics.join(", ")}

💻 Top Languages:
${topLanguages.join(", ")}

⭐ Star Count Range:
${Math.min(...starRanges).toLocaleString()} - ${Math.max(...starRanges).toLocaleString()}

${recentRepoNames.length > 0 ? `🆕 Recently Starred Examples:\n${recentRepoNames.slice(0, 5).join("\n")}` : ""}

TASK: Generate ${limit} smart filter views that will help this user discover repositories they HAVEN'T starred yet.

IMPORTANT GUIDELINES:
1. **Prioritize Recent Activity**: Focus heavily on topics from the last 30 days
2. **Be Specific**: Instead of broad topics like "ai", create specific views like "Claude Code Skills" or "LLM Voice Agents"
3. **Mix Perspectives**: Combine different filters (topics + languages, topics + min stars, etc.)
4. **Discovery-Focused**: Help user find NEW repos in their areas of interest
5. **Actionable Names**: Use clear, specific names that explain what the view shows

Return ONLY a JSON array with this exact structure (no markdown, no explanation):
[
  {
    "name": "View Name (be specific and catchy)",
    "description": "Brief description of what this view shows",
    "icon": "🔥",
    "filters": {
      "topics": ["topic1", "topic2"],
      "languages": ["Language1"],
      "minStars": 100,
      "sortOrder": "updated"
    },
    "reasoning": "Why this view is recommended based on user's recent activity"
  }
]

sortOrder options: "stars" | "forks" | "updated" | "trending"
Valid icons: 🔥 ⚡ 🚀 💎 🎯 🌟 ✨ 🤖 💡 🔮 🎨 🏆 📊 🔬 🎭 🛠️

Generate ${limit} diverse, discovery-focused views now:`;

    try {
      const response = await anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 2000,
        temperature: 0.7,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      const content = response.content[0];
      if (!content || content.type !== "text") {
        throw new Error("Unexpected response type from AI");
      }

      // Extract JSON from response
      let jsonText = content.text.trim();

      // Remove markdown code blocks if present
      if (jsonText.startsWith("```json")) {
        jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
      } else if (jsonText.startsWith("```")) {
        jsonText = jsonText.replace(/```\n?/g, "");
      }

      const aiViews = JSON.parse(jsonText);

      // Get current max viewOrder
      const maxOrderView = await db.customView.findFirst({
        where: { userId: session.userId },
        orderBy: { viewOrder: "desc" },
        select: { viewOrder: true },
      });

      let currentOrder = (maxOrderView?.viewOrder ?? -1) + 1;

      // Create views in database
      const createdViews = [];
      for (const aiView of aiViews) {
        const newView = await db.customView.create({
          data: {
            userId: session.userId,
            name: aiView.name,
            description: aiView.description ?? null,
            filters: JSON.stringify(aiView.filters),
            icon: aiView.icon ?? null,
            color: null,
            viewOrder: currentOrder++,
            isDefault: true,
            aiGenerated: true,
            aiPrompt: prompt,
            aiReasoning: aiView.reasoning,
          },
        });

        createdViews.push(serializeCustomView(newView));
      }

      return c.json({
        views: createdViews,
        reasoning: "AI has analyzed your starred repositories and generated custom views to help you discover similar projects.",
      });
    } catch (error) {
      console.error("AI generation error:", error);
      return c.json(
        {
          error: "Failed to generate views with AI",
          details: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

// POST /api/custom-views/:id/track-usage - Track usage of a view
customViewsRouter.post("/:id/track-usage", async (c) => {
  const session = c.get("session");
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");

  const view = await db.customView.findFirst({
    where: { id, userId: session.userId },
  });

  if (!view) {
    return c.json({ error: "View not found" }, 404);
  }

  await db.customView.update({
    where: { id },
    data: {
      lastUsedAt: new Date(),
      usageCount: { increment: 1 },
    },
  });

  return c.json({ success: true });
});

export default customViewsRouter;
