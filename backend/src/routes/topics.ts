/**
 * Topics API Routes
 * Handles topic discovery, trending topics, and topic following
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { AppType } from "../types";
import { githubService } from "../services/github";
import { trendingService } from "../services/trending";
import { githubTrendingService } from "../services/github-trending";
import { getTrendingTopicsResponseSchema } from "../../../shared/contracts";

const topics = new Hono<AppType>();

/**
 * GET /api/topics/trending
 * Get trending GitHub topics based on repository activity
 */
topics.get(
  "/trending",
  zValidator(
    "query",
    z.object({
      timeframe: z.enum(["daily", "weekly", "monthly"]).optional().default("daily"),
      limit: z.string().optional().default("30"),
    })
  ),
  async (c) => {
    const { timeframe, limit } = c.req.valid("query");
    const limitNum = parseInt(limit, 10);

    try {
      console.log(`📊 Fetching trending topics for timeframe: ${timeframe}`);

      // Check cache first (cache for 1 hour to match update frequency)
      const cached = await trendingService.getCachedTrending({
        cacheType: "topics",
        timeframe,
      });

      if (cached) {
        console.log("✅ Returning cached trending topics");
        return c.json(cached);
      }

      // Fetch real-time trending data from GitHub
      console.log("🔥 Fetching real-time trending topics from GitHub");
      const trendingTopics = await githubTrendingService.fetchTrendingTopics(limitNum);

      if (trendingTopics.length === 0) {
        console.log("⚠️  No trending topics found, returning empty list");
        return c.json({ topics: [] });
      }

      console.log(`✅ Found ${trendingTopics.length} trending topics with real scores`);

      // Update database with fresh trending scores
      const { db } = await import("../db");
      for (const topic of trendingTopics) {
        try {
          const existingTopic = await db.topic.findFirst({
            where: { name: topic.name },
          });

          if (existingTopic) {
            await db.topic.update({
              where: { id: existingTopic.id },
              data: {
                trendingScore: topic.trendingScore,
                repoCount: topic.repoCount,
                updatedAt: new Date(),
              },
            });
          } else {
            await db.topic.create({
              data: {
                id: `topic_${topic.name}_${Date.now()}`,
                name: topic.name,
                displayName: topic.name
                  .split("-")
                  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                  .join(" "),
                repoCount: topic.repoCount,
                trendingScore: topic.trendingScore,
              },
            });
          }
        } catch (error) {
          console.error(`⚠️  Failed to update topic ${topic.name} in database:`, error);
        }
      }
      console.log(`✅ Updated ${trendingTopics.length} topics in database`);

      // Transform to expected format
      const formattedTopics = trendingTopics.map((topic) => ({
        id: `topic_${topic.name}`,
        name: topic.name,
        displayName: topic.name
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" "),
        description: topic.repoCount > 1000
          ? `${(topic.repoCount / 1000).toFixed(1)}k+ repositories with active development`
          : `${topic.repoCount} repositories with active development`,
        repoCount: topic.repoCount,
        trendingScore: topic.trendingScore,
      }));

      const response = {
        topics: formattedTopics,
      };

      // Cache the results for 1 hour (matching update frequency)
      await trendingService.setCachedTrending({
        cacheType: "topics",
        timeframe,
        data: response,
        ttlMinutes: 60, // 1 hour cache
      });

      console.log(`✅ Returning ${formattedTopics.length} trending topics with scores`);
      return c.json(response);
    } catch (error) {
      console.error("❌ Error fetching trending topics:", error);
      return c.json(
        {
          error: "Failed to fetch trending topics",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * GET /api/topics/search
 * Search for topics by name
 */
topics.get(
  "/search",
  zValidator(
    "query",
    z.object({
      q: z.string().min(1),
      limit: z.string().optional().default("20"),
    })
  ),
  async (c) => {
    const { q, limit } = c.req.valid("query");
    const limitNum = parseInt(limit, 10);
    const user = c.get("user");

    try {
      console.log(`🔍 Searching topics for query: ${q}`);

      // Get user's GitHub token if available
      let token: string | undefined;
      if (user) {
        const { db } = await import("../db");
        const account = await db.account.findFirst({
          where: {
            userId: user.id,
            providerId: "github",
          },
        });
        token = account?.accessToken || undefined;
      }

      // Search repos with the topic
      const result = await githubService.searchRepos(`topic:${q}`, {
        limit: limitNum * 2,
        token,
      });

      // Extract unique topics
      const topicMap = new Map<string, { name: string; displayName: string; repoCount: number }>();

      result.items.forEach((repo) => {
        const topics = repo.repositoryTopics.nodes || [];
        topics.forEach((topicNode) => {
          const topicName = topicNode.topic.name;
          if (topicName.toLowerCase().includes(q.toLowerCase())) {
            const existing = topicMap.get(topicName);
            if (existing) {
              existing.repoCount += 1;
            } else {
              topicMap.set(topicName, {
                name: topicName,
                displayName: topicName
                  .split("-")
                  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                  .join(" "),
                repoCount: 1,
              });
            }
          }
        });
      });

      // Get starred status for each topic if user is authenticated
      const topicsArray = Array.from(topicMap.values())
        .sort((a, b) => b.repoCount - a.repoCount)
        .slice(0, limitNum);

      const topics = await Promise.all(
        topicsArray.map(async (topic) => {
          let isFollowing = false;
          let topicId = `topic_${topic.name}`;

          if (user && token) {
            const topicDetails = await githubService.getTopicWithStarredStatus(topic.name, token);
            if (topicDetails) {
              isFollowing = topicDetails.viewerHasStarred;
              topicId = topicDetails.id;
            }
          }

          return {
            id: topicId,
            name: topic.name,
            displayName: topic.displayName,
            description: null,
            repoCount: topic.repoCount,
            trendingScore: 0,
            isFollowing,
          };
        })
      );

      console.log(`✅ Found ${topics.length} matching topics`);
      return c.json({ topics });
    } catch (error) {
      console.error("❌ Error searching topics:", error);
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
 * GET /api/topics/:name
 * Get details about a specific topic
 */
topics.get("/:name", async (c) => {
  const name = c.req.param("name");
  const user = c.get("user");

  try {
    console.log(`📖 Fetching details for topic: ${name}`);

    // Import db
    const { db } = await import("../db");

    // First check if topic exists in database (with trending score)
    const dbTopic = await db.topic.findFirst({
      where: { name: name },
    });

    // Get user's GitHub token if available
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

    // Search repos with this topic to get current repo count
    let repoCount = dbTopic?.repoCount || 0;
    try {
      const result = await githubService.searchRepos(`topic:${name}`, {
        limit: 100,
        sort: "stars",
        token,
      });
      repoCount = result.totalCount;
    } catch (error: any) {
      console.warn(`⚠️  Could not fetch fresh repo count for topic ${name}, using database value:`, error?.message);
      // Use database value or 0 if not available
    }

    // Check if user has starred this topic on GitHub
    let isFollowing = false;
    let topicId = dbTopic?.id || `topic_${name}`;

    if (user && token) {
      const topicDetails = await githubService.getTopicWithStarredStatus(name, token);
      if (topicDetails) {
        isFollowing = topicDetails.viewerHasStarred;
        topicId = topicDetails.id; // Use GitHub's topic ID
      }
    }

    const topic = {
      id: topicId,
      name,
      displayName: dbTopic?.displayName || name
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
      description: dbTopic?.description || (repoCount > 1000
        ? `Explore ${(repoCount / 1000).toFixed(1)}k+ repositories tagged with #${name}`
        : `Explore ${repoCount} repositories tagged with #${name}`),
      repoCount: repoCount,
      trendingScore: dbTopic?.trendingScore || 0,
      isFollowing,
    };

    console.log(`✅ Found topic with ${repoCount} repos (trendingScore: ${topic.trendingScore}, isFollowing: ${isFollowing})`);
    return c.json(topic);
  } catch (error) {
    console.error("❌ Error fetching topic details:", error);
    return c.json(
      {
        error: "Failed to fetch topic details",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/topics/:name/repositories
 * Get repositories for a specific topic from database
 */
topics.get(
  "/:name/repositories",
  zValidator(
    "query",
    z.object({
      sort: z.enum(["stars", "forks", "updated"]).optional().default("stars"),
      limit: z.string().optional().default("20"),
      page: z.string().optional().default("1"),
    })
  ),
  async (c) => {
    const name = c.req.param("name");
    const { sort, limit, page } = c.req.valid("query");
    const limitNum = parseInt(limit, 10);
    const pageNum = parseInt(page, 10);
    const skip = (pageNum - 1) * limitNum;

    try {
      console.log(`📚 Fetching repositories for topic: ${name} (sort: ${sort}, page: ${pageNum})`);

      const { db } = await import("../db");

      // Find topic by name
      const topic = await db.topic.findUnique({
        where: { name },
      });

      if (!topic) {
        console.log(`⚠️  Topic not found: ${name}`);
        return c.json({
          repositories: [],
          total: 0,
          hasMore: false,
        });
      }

      // Determine sort field
      let orderBy: any = {};
      switch (sort) {
        case "stars":
          orderBy = { stargazerCount: "desc" };
          break;
        case "forks":
          orderBy = { forkCount: "desc" };
          break;
        case "updated":
          orderBy = { updatedAt: "desc" };
          break;
        default:
          orderBy = { stargazerCount: "desc" };
      }

      // Get repositories from TopicRepository join table
      const topicRepos = await db.topicRepository.findMany({
        where: {
          topicId: topic.id,
        },
        include: {
          repository: true,
        },
        skip,
        take: limitNum,
        orderBy: {
          repository: orderBy,
        },
      });

      // Get total count
      const total = await db.topicRepository.count({
        where: {
          topicId: topic.id,
        },
      });

      // Transform to API format
      const repositories = topicRepos.map((tr) => {
        const repo = tr.repository;
        let topics: string[] = [];
        let languages: Record<string, number> = {};

        try {
          topics = repo.topics ? JSON.parse(repo.topics) : [];
        } catch (e) {
          console.error(`Failed to parse topics for ${repo.nameWithOwner}`);
        }

        try {
          languages = repo.languages ? JSON.parse(repo.languages) : {};
        } catch (e) {
          console.error(`Failed to parse languages for ${repo.nameWithOwner}`);
        }

        return {
          id: repo.githubId,
          githubId: repo.githubId,
          nameWithOwner: repo.nameWithOwner,
          name: repo.name,
          ownerLogin: repo.ownerLogin,
          description: repo.description,
          isPrivate: repo.isPrivate,
          isFork: repo.isFork,
          isArchived: repo.isArchived,
          stargazerCount: repo.stargazerCount,
          watcherCount: repo.watcherCount,
          forkCount: repo.forkCount,
          openIssuesCount: repo.openIssuesCount,
          primaryLanguage: repo.primaryLanguage,
          languages,
          topics,
          htmlUrl: repo.htmlUrl,
          apiUrl: repo.apiUrl,
          cloneUrl: repo.cloneUrl,
          homepageUrl: repo.homepageUrl,
          createdAt: repo.createdAt.toISOString(),
          updatedAt: repo.updatedAt.toISOString(),
          pushedAt: repo.pushedAt?.toISOString() || null,
          trendingScore: repo.trendingScore,
          velocityScore: repo.velocityScore,
          qualityScore: repo.qualityScore,
        };
      });

      console.log(`✅ Found ${repositories.length} repositories from database (total: ${total})`);
      return c.json({
        repositories,
        total,
        hasMore: total > pageNum * limitNum,
      });
    } catch (error) {
      console.error("❌ Error fetching topic repositories:", error);
      return c.json(
        {
          error: "Failed to fetch topic repositories",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * POST /api/topics/:name/follow
 * Star or unstar a topic on GitHub (toggle)
 */
topics.post("/:name/follow", async (c) => {
  const name = c.req.param("name");
  const user = c.get("user");

  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    console.log(`💙 Toggle star for topic: ${name} (user: ${user.id})`);

    // Import db here to avoid circular dependencies
    const { db } = await import("../db");

    // Get user's GitHub token from account
    const account = await db.account.findFirst({
      where: {
        userId: user.id,
        providerId: "github",
      },
    });

    if (!account || !account.accessToken) {
      return c.json({ error: "GitHub account not connected" }, 400);
    }

    // Get topic details with viewer starred status from GitHub
    const topicDetails = await githubService.getTopicWithStarredStatus(name, account.accessToken);

    if (!topicDetails) {
      return c.json({ error: "Topic not found on GitHub" }, 404);
    }

    // Toggle star status
    let success = false;
    let isFollowing = false;

    if (topicDetails.viewerHasStarred) {
      // Unstar the topic
      success = await githubService.unstarTopic(topicDetails.id, account.accessToken);
      isFollowing = false;
      console.log(`✅ Unstarred topic: ${name}`);
    } else {
      // Star the topic
      success = await githubService.starTopic(topicDetails.id, account.accessToken);
      isFollowing = true;
      console.log(`✅ Starred topic: ${name}`);
    }

    if (!success) {
      return c.json({ error: "Failed to toggle topic star on GitHub" }, 500);
    }

    return c.json({ success: true, isFollowing });
  } catch (error) {
    console.error("❌ Error toggling topic star:", error);
    return c.json(
      {
        error: "Failed to toggle topic star",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

export { topics as topicsRouter };
