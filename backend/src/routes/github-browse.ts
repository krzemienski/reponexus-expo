/**
 * GitHub Browse API Routes
 * Enhanced routes for browsing GitHub topics and starred repositories
 * Mimics the GitHub web experience with advanced filtering
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { AppType } from "../types";
import { githubService } from "../services/github";
import { db } from "../db";

const githubBrowse = new Hono<AppType>();

/**
 * GET /api/github-browse/topics/popular
 * Get popular/featured topics from GitHub
 */
githubBrowse.get(
  "/topics/popular",
  zValidator(
    "query",
    z.object({
      limit: z.string().optional().default("20"),
    })
  ),
  async (c) => {
    const { limit } = c.req.valid("query");
    const user = c.get("user");

    // Get GitHub token if user is authenticated
    let token: string | undefined;
    if (user) {
      const account = await db.account.findFirst({
        where: {
          userId: user.id,
          providerId: "github",
        },
      });
      token = account?.accessToken || undefined;
    }

    try {
      console.log("🔥 Fetching popular GitHub topics");

      const topics = await githubService.fetchPopularTopics({
        limit: parseInt(limit, 10),
        token,
      });

      console.log(`✅ Found ${topics.length} popular topics`);
      return c.json({ topics });
    } catch (error) {
      console.error("❌ Error fetching popular topics:", error);
      return c.json(
        {
          error: "Failed to fetch popular topics",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * GET /api/github-browse/topics/search
 * Search GitHub topics with metadata
 */
githubBrowse.get(
  "/topics/search",
  zValidator(
    "query",
    z.object({
      q: z.string().min(1),
      limit: z.string().optional().default("20"),
    })
  ),
  async (c) => {
    const { q, limit } = c.req.valid("query");
    const user = c.get("user");

    // Get GitHub token if user is authenticated
    let token: string | undefined;
    if (user) {
      const account = await db.account.findFirst({
        where: {
          userId: user.id,
          providerId: "github",
        },
      });
      token = account?.accessToken || undefined;
    }

    try {
      console.log(`🔍 Searching GitHub topics for: ${q}`);

      const topics = await githubService.searchTopics({
        query: q,
        limit: parseInt(limit, 10),
        token,
      });

      console.log(`✅ Found ${topics.length} matching topics`);
      return c.json({ topics });
    } catch (error) {
      console.error("❌ Error searching GitHub topics:", error);
      return c.json(
        {
          error: "Failed to search topics",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * GET /api/github-browse/topics/:name/metadata
 * Get detailed metadata for a specific GitHub topic
 */
githubBrowse.get("/topics/:name/metadata", async (c) => {
  const name = c.req.param("name");
  const user = c.get("user");

  // Get GitHub token if user is authenticated
  let token: string | undefined;
  if (user) {
    const account = await db.account.findFirst({
      where: {
        userId: user.id,
        providerId: "github",
      },
    });
    token = account?.accessToken || undefined;
  }

  try {
    console.log(`📊 Fetching metadata for topic: ${name}`);

    const metadata = await githubService.fetchTopicMetadata(name, token);

    if (!metadata) {
      return c.json({ error: "Topic not found" }, 404);
    }

    console.log(`✅ Found metadata for topic: ${name}`);
    return c.json(metadata);
  } catch (error) {
    console.error(`❌ Error fetching topic metadata for ${name}:`, error);
    return c.json(
      {
        error: "Failed to fetch topic metadata",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/github-browse/topics/:name/repositories-enhanced
 * Get repositories for a topic with advanced filtering
 * Supports language, minimum stars, and sorting
 */
githubBrowse.get(
  "/topics/:name/repositories-enhanced",
  zValidator(
    "query",
    z.object({
      sort: z.enum(["stars", "forks", "updated"]).optional().default("stars"),
      language: z.string().optional(),
      minStars: z.string().optional(),
      limit: z.string().optional().default("30"),
      page: z.string().optional().default("1"),
    })
  ),
  async (c) => {
    const name = c.req.param("name");
    const { sort, language, minStars, limit, page } = c.req.valid("query");
    const user = c.get("user");

    // Get GitHub token if user is authenticated
    let token: string | undefined;
    if (user) {
      const account = await db.account.findFirst({
        where: {
          userId: user.id,
          providerId: "github",
        },
      });
      token = account?.accessToken || undefined;
    }

    try {
      console.log(
        `📚 Fetching enhanced repos for topic: ${name} (sort: ${sort}, language: ${language || "all"}, minStars: ${minStars || "any"})`
      );

      const result = await githubService.fetchTopicRepositories({
        topic: name,
        sort,
        language,
        minStars: minStars ? parseInt(minStars, 10) : undefined,
        limit: parseInt(limit, 10),
        page: parseInt(page, 10),
        token,
      });

      // Transform to match frontend contract
      const repositories = result.items.map((repo) => ({
        id: repo.id,
        githubId: repo.id,
        nameWithOwner: repo.nameWithOwner,
        name: repo.name,
        ownerLogin: repo.owner.login,
        description: repo.description,
        isPrivate: repo.isPrivate,
        isFork: repo.isFork,
        isArchived: repo.isArchived,
        stargazerCount: repo.stargazerCount,
        watcherCount: repo.watcherCount,
        forkCount: repo.forkCount,
        openIssuesCount: repo.openIssuesCount,
        primaryLanguage: repo.primaryLanguage?.name || null,
        languages: Object.fromEntries(
          repo.languages.edges.map((edge) => [edge.node.name, edge.size])
        ),
        topics: repo.repositoryTopics.nodes.map((node) => node.topic.name),
        htmlUrl: repo.url,
        apiUrl: `https://api.github.com/repos/${repo.nameWithOwner}`,
        cloneUrl: `https://github.com/${repo.nameWithOwner}.git`,
        homepageUrl: repo.homepageUrl,
        createdAt: repo.createdAt,
        updatedAt: repo.updatedAt,
        pushedAt: repo.pushedAt,
        trendingScore: 0,
        velocityScore: 0,
        qualityScore: 0,
      }));

      console.log(`✅ Found ${repositories.length} repositories`);
      return c.json({
        repositories,
        total: result.totalCount,
        hasMore: result.totalCount > parseInt(page, 10) * parseInt(limit, 10),
        filters: {
          sort,
          language: language || null,
          minStars: minStars ? parseInt(minStars, 10) : null,
        },
      });
    } catch (error) {
      console.error(`❌ Error fetching enhanced repos for ${name}:`, error);
      return c.json(
        {
          error: "Failed to fetch repositories",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * GET /api/github-browse/starred/paginated
 * Get user's starred repositories with cursor-based pagination
 * Mimics GitHub GraphQL API pagination
 */
githubBrowse.get(
  "/starred/paginated",
  zValidator(
    "query",
    z.object({
      limit: z.string().optional().default("30"),
      cursor: z.string().optional(),
    })
  ),
  async (c) => {
    const { limit, cursor } = c.req.valid("query");
    const user = c.get("user");

    if (!user) {
      return c.json({ error: "Unauthorized - Please sign in with GitHub" }, 401);
    }

    // Get user's GitHub token from account table
    const account = await db.account.findFirst({
      where: {
        userId: user.id,
        providerId: "github",
      },
    });

    if (!account || !account.accessToken) {
      return c.json({ error: "GitHub account not connected - Please sign in with GitHub" }, 400);
    }

    try {
      console.log(`⭐ Fetching starred repos for user ${user.id} with cursor pagination (cursor: ${cursor || "start"})`);

      const result = await githubService.fetchStarredRepositoriesCursor({
        token: account.accessToken,
        limit: parseInt(limit, 10),
        cursor,
      });

      // Transform to match frontend contract
      const repositories = result.repositories.map((repo) => ({
        id: repo.id,
        githubId: repo.id,
        nameWithOwner: repo.nameWithOwner,
        name: repo.name,
        ownerLogin: repo.owner.login,
        description: repo.description,
        isPrivate: repo.isPrivate,
        isFork: repo.isFork,
        isArchived: repo.isArchived,
        stargazerCount: repo.stargazerCount,
        watcherCount: repo.watcherCount,
        forkCount: repo.forkCount,
        openIssuesCount: repo.openIssuesCount,
        primaryLanguage: repo.primaryLanguage?.name || null,
        languages: Object.fromEntries(
          repo.languages.edges.map((edge) => [edge.node.name, edge.size])
        ),
        topics: repo.repositoryTopics.nodes.map((node) => node.topic.name),
        htmlUrl: repo.url,
        apiUrl: `https://api.github.com/repos/${repo.nameWithOwner}`,
        cloneUrl: `https://github.com/${repo.nameWithOwner}.git`,
        homepageUrl: repo.homepageUrl,
        createdAt: repo.createdAt,
        updatedAt: repo.updatedAt,
        pushedAt: repo.pushedAt,
      }));

      console.log(
        `✅ Found ${repositories.length} starred repos (hasNextPage: ${result.pageInfo.hasNextPage})`
      );

      return c.json({
        repositories,
        pageInfo: result.pageInfo,
      });
    } catch (error) {
      console.error("❌ Error fetching starred repos:", error);
      return c.json(
        {
          error: "Failed to fetch starred repositories",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * GET /api/github-browse/starred/by-topic
 * Get user's starred repositories organized by topic
 */
githubBrowse.get("/starred/by-topic", async (c) => {
  const user = c.get("user");

  if (!user) {
    return c.json({ error: "Unauthorized - Please sign in with GitHub" }, 401);
  }

  // Get user's GitHub token from account table
  const account = await db.account.findFirst({
    where: {
      userId: user.id,
      providerId: "github",
    },
  });

  if (!account || !account.accessToken) {
    return c.json({ error: "GitHub account not connected - Please sign in with GitHub" }, 400);
  }

  try {
    console.log(`📂 Organizing starred repos by topic for user ${user.id}`);

    // Fetch all starred repos (limit to first 100 for performance)
    const result = await githubService.fetchStarredRepositoriesCursor({
      token: account.accessToken,
      limit: 100,
    });

    // Organize by topic
    const byTopic = new Map<
      string,
      Array<{
        id: string;
        nameWithOwner: string;
        description: string | null;
        stars: number;
        language: string | null;
      }>
    >();

    result.repositories.forEach((repo) => {
      const topics = repo.repositoryTopics.nodes.map((node) => node.topic.name);

      if (topics.length === 0) {
        // Add to "untagged" category
        if (!byTopic.has("untagged")) {
          byTopic.set("untagged", []);
        }
        byTopic.get("untagged")!.push({
          id: repo.id,
          nameWithOwner: repo.nameWithOwner,
          description: repo.description,
          stars: repo.stargazerCount,
          language: repo.primaryLanguage?.name || null,
        });
      } else {
        // Add to each topic
        topics.forEach((topic) => {
          if (!byTopic.has(topic)) {
            byTopic.set(topic, []);
          }
          byTopic.get(topic)!.push({
            id: repo.id,
            nameWithOwner: repo.nameWithOwner,
            description: repo.description,
            stars: repo.stargazerCount,
            language: repo.primaryLanguage?.name || null,
          });
        });
      }
    });

    // Convert to array and sort by repo count
    const topicGroups = Array.from(byTopic.entries())
      .map(([topic, repos]) => ({
        topic,
        repoCount: repos.length,
        repositories: repos.sort((a, b) => b.stars - a.stars),
      }))
      .sort((a, b) => b.repoCount - a.repoCount);

    console.log(`✅ Organized into ${topicGroups.length} topic groups`);

    return c.json({
      topicGroups,
      totalRepos: result.repositories.length,
    });
  } catch (error) {
    console.error("❌ Error organizing starred repos by topic:", error);
    return c.json(
      {
        error: "Failed to organize starred repositories",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/github-browse/my-topics
 * Get topics from user's starred repositories for personalized recommendations
 */
githubBrowse.get("/my-topics", async (c) => {
  const user = c.get("user");

  if (!user) {
    return c.json({ error: "Unauthorized - Please sign in with GitHub" }, 401);
  }

  // Get user's GitHub token from account table
  const account = await db.account.findFirst({
    where: {
      userId: user.id,
      providerId: "github",
    },
  });

  if (!account || !account.accessToken) {
    return c.json({ error: "GitHub account not connected - Please sign in with GitHub" }, 400);
  }

  try {
    console.log(`🏷️  Extracting topics from user ${user.id}'s starred repos`);

    // Fetch starred repos (first 100)
    const result = await githubService.fetchStarredRepositoriesCursor({
      token: account.accessToken,
      limit: 100,
    });

    // Extract all topics from starred repos
    const topicCounts = new Map<string, number>();
    const topicDisplayNames = new Map<string, string>();

    for (const repo of result.repositories) {
      const topics = repo.repositoryTopics.nodes.map((n) => n.topic.name);

      for (const topicName of topics) {
        const count = topicCounts.get(topicName) || 0;
        topicCounts.set(topicName, count + 1);

        // Store display name (capitalize first letter of each word)
        if (!topicDisplayNames.has(topicName)) {
          const displayName = topicName
            .split('-')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
          topicDisplayNames.set(topicName, displayName);
        }
      }
    }

    // Convert to array and sort by frequency
    const topics = Array.from(topicCounts.entries())
      .map(([name, count]) => ({
        name,
        displayName: topicDisplayNames.get(name) || name,
        count,
        score: count / Math.max(result.repositories.length, 1), // Normalize score
      }))
      .sort((a, b) => b.count - a.count);

    console.log(`✅ Extracted ${topics.length} topics from ${result.repositories.length} starred repos`);

    return c.json({
      topics,
      totalStarredRepos: result.repositories.length,
      hasMore: result.pageInfo.hasNextPage,
    });
  } catch (error) {
    console.error("❌ Error extracting topics from starred repos:", error);
    return c.json(
      {
        error: "Failed to extract topics",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

export { githubBrowse as githubBrowseRouter };
