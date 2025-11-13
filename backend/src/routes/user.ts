/**
 * User API Routes
 * Handles user profile, followed topics, and user-specific data
 */

import { Hono } from "hono";
import type { AppType } from "../types";
import { db } from "../db";
import { topicSchema, getUserStarredReposQuerySchema, getUserHighlightsQuerySchema } from "../../../shared/contracts";
import { githubService } from "../services/github";
import { TopicSyncService } from "../services/topic-sync";
import { recommendationService } from "../services/recommendations";

const user = new Hono<AppType>();

// In-memory cache for followed topics (per user)
// Cache structure: Map<userId, { topics: Topic[], timestamp: number }>
const followedTopicsCache = new Map<string, { topics: any[], timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * GET /api/user/github-token
 * Get user's GitHub access token for direct API calls
 */
user.get("/github-token", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    // Get user's GitHub token from account table
    const account = await db.account.findFirst({
      where: {
        userId: currentUser.id,
        providerId: "github",
      },
      select: {
        accessToken: true,
      },
    });

    if (!account || !account.accessToken) {
      return c.json({ error: "GitHub account not connected" }, 400);
    }

    return c.json({
      token: account.accessToken,
    });
  } catch (error) {
    console.error("❌ Error fetching GitHub token:", error);
    return c.json(
      {
        error: "Failed to fetch GitHub token",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/user/followed-topics
 * Get topics the user has starred on GitHub
 * Implements 5-minute cache to avoid slow GitHub API calls on every request
 */
user.get("/followed-topics", async (c) => {
  const currentUser = c.get("user");

  // If not authenticated, return empty array
  if (!currentUser) {
    return c.json({ topics: [] });
  }

  try {
    // Check cache first
    const cached = followedTopicsCache.get(currentUser.id);
    const now = Date.now();

    if (cached && (now - cached.timestamp) < CACHE_TTL) {
      console.log(`💾 [Cache HIT] Returning cached topics for user: ${currentUser.id} (${cached.topics.length} topics)`);
      return c.json({ topics: cached.topics });
    }

    console.log(`📋 [Cache MISS] Fetching starred topics from GitHub for user: ${currentUser.id}`);

    // Get user's GitHub token from account
    const account = await db.account.findFirst({
      where: {
        userId: currentUser.id,
        providerId: "github",
      },
    });

    if (!account || !account.accessToken) {
      console.log("⚠️  No GitHub access token found, returning empty list");
      return c.json({ topics: [] });
    }

    // Fetch starred topics from GitHub using GraphQL API
    const starredTopics = await githubService.fetchUserStarredTopics(account.accessToken);

    // Cache the results
    followedTopicsCache.set(currentUser.id, {
      topics: starredTopics,
      timestamp: now,
    });

    console.log(`✅ Found ${starredTopics.length} starred topics from GitHub (cached for 5 minutes)`);
    return c.json({ topics: starredTopics });
  } catch (error) {
    console.error("❌ Error fetching starred topics from GitHub:", error);
    return c.json(
      {
        error: "Failed to fetch starred topics",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/user/profile
 * Get user profile with stats
 */
user.get("/profile", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    console.log(`👤 Fetching profile for user: ${currentUser.id}`);

    // Get user from database
    const dbUser = await db.user.findUnique({
      where: {
        id: currentUser.id,
      },
    });

    if (!dbUser) {
      return c.json({ error: "User not found" }, 404);
    }

    // Get stats
    const starredCount = await db.starredRepo.count({
      where: {
        userId: currentUser.id,
      },
    });

    const collectionsCount = await db.collection.count({
      where: {
        userId: currentUser.id,
      },
    });

    const profile = {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      image: dbUser.image,
      githubId: dbUser.githubId,
      githubLogin: dbUser.githubLogin,
      bio: dbUser.bio,
      company: dbUser.company,
      location: dbUser.location,
      blog: dbUser.blog,
      twitterUsername: dbUser.twitterUsername,
      publicRepos: dbUser.publicRepos,
      publicGists: dbUser.publicGists,
      followers: dbUser.followers,
      following: dbUser.following,
      lastSyncedAt: dbUser.lastSyncedAt?.toISOString() || null,
    };

    console.log(`✅ Profile retrieved for user: ${currentUser.id}`);
    return c.json({
      profile,
      stats: {
        starredCount,
        collectionsCount,
      },
    });
  } catch (error) {
    console.error("❌ Error fetching user profile:", error);
    return c.json(
      {
        error: "Failed to fetch user profile",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/user/starred-repos
 * Get user's starred repositories from GitHub
 */
user.get("/starred-repos", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const query = getUserStarredReposQuerySchema.parse({
      limit: c.req.query("limit"),
      page: c.req.query("page"),
    });

    console.log(`⭐ Fetching starred repos for user: ${currentUser.id}`);

    // Get starred repos from database
    const starredRepos = await db.starredRepo.findMany({
      where: {
        userId: currentUser.id,
      },
      include: {
        repository: true,
      },
      orderBy: {
        starredAt: "desc",
      },
      take: parseInt(query.limit),
      skip: (parseInt(query.page) - 1) * parseInt(query.limit),
    });

    // Get total count
    const total = await db.starredRepo.count({
      where: {
        userId: currentUser.id,
      },
    });

    // Transform to repository format
    const repositories = starredRepos.map((sr: any) => {
      const repo = sr.repository;
      return {
        id: repo.id,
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
        languages: repo.languages as Record<string, number> | null,
        topics: repo.topics as string[] | null,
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

    const hasMore = total > parseInt(query.page) * parseInt(query.limit);

    console.log(`✅ Found ${repositories.length} starred repos (${total} total)`);
    return c.json({
      repositories,
      total,
      hasMore,
    });
  } catch (error) {
    console.error("❌ Error fetching starred repos:", error);
    return c.json(
      {
        error: "Failed to fetch starred repos",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/user/highlights
 * Get personalized highlights from followed topics
 */
user.get("/highlights", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const query = getUserHighlightsQuerySchema.parse({
      timeframe: c.req.query("timeframe"),
      limit: c.req.query("limit"),
    });

    console.log(`✨ Fetching highlights for user: ${currentUser.id}`);

    // Get followed topics
    const topicPreferences = await db.topicPreference.findMany({
      where: {
        userId: currentUser.id,
      },
      include: {
        topic: true,
      },
    });

    if (topicPreferences.length === 0) {
      console.log("No followed topics, returning empty highlights");
      return c.json({ highlights: [] });
    }

    // Calculate date range based on timeframe
    const now = new Date();
    const daysAgo = query.timeframe === "today" ? 1 : query.timeframe === "week" ? 7 : 30;
    const sinceDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

    // Get repositories from followed topics
    const topicNames = topicPreferences.map((pref: any) => pref.topic.name);

    // Search for repositories in each topic
    const highlights: any[] = [];

    for (const topicName of topicNames) {
      try {
        // Fetch repos for this topic from GitHub
        const searchResults = await githubService.searchRepos(`topic:${topicName}`, {
          sort: "updated",
          limit: 10,
        });

        const topic = {
          id: `topic_${topicName}`,
          name: topicName,
          displayName: topicName.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
          description: null,
          repoCount: searchResults.totalCount,
          trendingScore: 0,
        };

        for (const githubRepo of searchResults.items) {
          const createdAt = new Date(githubRepo.createdAt);
          const updatedAt = new Date(githubRepo.updatedAt);
          const pushedAt = githubRepo.pushedAt ? new Date(githubRepo.pushedAt) : updatedAt;

          // Check if repo is new
          const isNew = createdAt >= sinceDate;

          // Check if repo has recent activity
          const hasRecentActivity = pushedAt >= sinceDate;

          // Calculate highlight score
          let score = 0;
          let reason = "";
          let type: "new_repo" | "trending_repo" | "topic_activity" = "topic_activity";

          if (isNew) {
            score += 10;
            reason = `New repository in ${topic.displayName}`;
            type = "new_repo";
          } else if (hasRecentActivity) {
            score += 7;
            reason = `Recent activity in ${topic.displayName}`;
            type = "topic_activity";
          }

          // Boost score based on stars
          if (githubRepo.stargazerCount > 1000) score += 5;
          else if (githubRepo.stargazerCount > 100) score += 3;
          else if (githubRepo.stargazerCount > 10) score += 1;

          // Boost score based on recent stars growth
          const daysSinceCreated = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSinceCreated > 0) {
            const starsPerDay = githubRepo.stargazerCount / daysSinceCreated;
            if (starsPerDay > 10) {
              score += 5;
              reason = `🔥 Rapidly growing in ${topic.displayName}`;
              type = "trending_repo";
            } else if (starsPerDay > 5) {
              score += 3;
            }
          }

          // Only include if score is meaningful
          if (score >= 5) {
            // Transform to repository format
            const repository = {
              id: githubRepo.id,
              githubId: githubRepo.nodeId,
              nameWithOwner: githubRepo.nameWithOwner,
              name: githubRepo.name,
              ownerLogin: githubRepo.owner.login,
              description: githubRepo.description,
              isPrivate: githubRepo.isPrivate,
              isFork: githubRepo.isFork,
              isArchived: githubRepo.isArchived,
              stargazerCount: githubRepo.stargazerCount,
              watcherCount: githubRepo.watcherCount,
              forkCount: githubRepo.forkCount,
              openIssuesCount: githubRepo.openIssuesCount,
              primaryLanguage: githubRepo.primaryLanguage?.name || null,
              languages: githubRepo.languages.edges.reduce((acc: any, edge: any) => {
                acc[edge.node.name] = edge.size;
                return acc;
              }, {}),
              topics: githubRepo.repositoryTopics.nodes.map((n: any) => n.topic.name),
              htmlUrl: githubRepo.url,
              apiUrl: `https://api.github.com/repos/${githubRepo.nameWithOwner}`,
              cloneUrl: `https://github.com/${githubRepo.nameWithOwner}.git`,
              homepageUrl: githubRepo.homepageUrl,
              createdAt: githubRepo.createdAt,
              updatedAt: githubRepo.updatedAt,
              pushedAt: githubRepo.pushedAt,
              trendingScore: score,
              velocityScore: 0,
              qualityScore: 0,
            };

            highlights.push({
              type,
              repository,
              topic,
              reason,
              score,
              createdAt: isNew ? createdAt.toISOString() : pushedAt.toISOString(),
            });
          }
        }
      } catch (error) {
        console.error(`Error fetching highlights for topic ${topicName}:`, error);
        // Continue with other topics
      }
    }

    // Sort by score (highest first) and limit
    highlights.sort((a, b) => b.score - a.score);
    const limitedHighlights = highlights.slice(0, parseInt(query.limit));

    console.log(`✅ Found ${limitedHighlights.length} highlights from ${topicNames.length} topics`);
    return c.json({ highlights: limitedHighlights });
  } catch (error) {
    console.error("❌ Error fetching highlights:", error);
    return c.json(
      {
        error: "Failed to fetch highlights",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/user/recommended-topics
 * Get personalized topic recommendations based on followed topics
 */
user.get("/recommended-topics", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const limit = c.req.query("limit") || "10";
    console.log(`🎯 Fetching recommended topics for user: ${currentUser.id}`);

    // Get followed topics
    const topicPreferences = await db.topicPreference.findMany({
      where: {
        userId: currentUser.id,
      },
      include: {
        topic: true,
      },
      orderBy: {
        createdAt: "desc", // Most recent first for recency weighting
      },
    });

    const followedTopicNames = topicPreferences.map((pref: any) => pref.topic.name);

    // Get recommendations from service
    const recommendations = await recommendationService.getRecommendedTopics({
      followedTopicNames,
      limit: parseInt(limit),
      timeWeighting: true, // Weight recent follows higher
    });

    // Transform to topic format
    const topics = recommendations.map((rec) => ({
      id: `topic_${rec.name}`,
      name: rec.name,
      displayName: rec.displayName,
      description: rec.reason, // Use reason as description
      repoCount: rec.repoCount,
      trendingScore: rec.score,
    }));

    console.log(`✅ Generated ${topics.length} topic recommendations`);
    return c.json({ topics, recommendations });
  } catch (error) {
    console.error("❌ Error fetching recommended topics:", error);
    return c.json(
      {
        error: "Failed to fetch recommended topics",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * POST /api/user/sync-github
 * Sync user profile with GitHub
 */
user.post("/sync-github", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    console.log(`🔄 Syncing GitHub profile for user: ${currentUser.id}`);

    // Get user's GitHub token from account
    const account = await db.account.findFirst({
      where: {
        userId: currentUser.id,
        providerId: "github",
      },
    });

    if (!account || !account.accessToken) {
      return c.json({ error: "GitHub account not connected" }, 400);
    }

    // Fetch GitHub profile data
    const githubProfile = await githubService.fetchUserProfile(account.accessToken);

    if (!githubProfile) {
      return c.json({ error: "Failed to fetch GitHub profile" }, 500);
    }

    // Update user with GitHub data
    const updatedUser = await db.user.update({
      where: {
        id: currentUser.id,
      },
      data: {
        githubId: githubProfile.id?.toString(),
        githubLogin: githubProfile.login,
        name: githubProfile.name || currentUser.name,
        image: githubProfile.avatar_url,
        bio: githubProfile.bio,
        company: githubProfile.company,
        location: githubProfile.location,
        blog: githubProfile.blog,
        twitterUsername: githubProfile.twitter_username,
        publicRepos: githubProfile.public_repos,
        publicGists: githubProfile.public_gists,
        followers: githubProfile.followers,
        following: githubProfile.following,
        lastSyncedAt: new Date(),
      },
    });

    const profile = {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      image: updatedUser.image,
      githubId: updatedUser.githubId,
      githubLogin: updatedUser.githubLogin,
      bio: updatedUser.bio,
      company: updatedUser.company,
      location: updatedUser.location,
      blog: updatedUser.blog,
      twitterUsername: updatedUser.twitterUsername,
      publicRepos: updatedUser.publicRepos,
      publicGists: updatedUser.publicGists,
      followers: updatedUser.followers,
      following: updatedUser.following,
      lastSyncedAt: updatedUser.lastSyncedAt?.toISOString() || null,
    };

    console.log(`✅ GitHub profile synced for user: ${currentUser.id}`);
    return c.json({
      success: true,
      profile,
    });
  } catch (error) {
    console.error("❌ Error syncing GitHub profile:", error);
    return c.json(
      {
        error: "Failed to sync GitHub profile",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * POST /api/user/sync-starred-repos
 * Sync user's GitHub starred repositories to local database
 */
user.post("/sync-starred-repos", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    console.log(`⭐ Syncing starred repos for user: ${currentUser.id}`);

    // Get user's GitHub token from account
    const account = await db.account.findFirst({
      where: {
        userId: currentUser.id,
        providerId: "github",
      },
    });

    if (!account || !account.accessToken) {
      return c.json({ error: "GitHub account not connected" }, 400);
    }

    // Fetch starred repos from GitHub
    const starredRepos = await githubService.fetchUserStarredRepos(account.accessToken);

    console.log(`📊 Starting to sync ${starredRepos.length} starred repositories to database...`);

    let syncedCount = 0;

    // Save to database - process in progress batches for better logging
    for (const githubRepo of starredRepos) {
      try {
        // Upsert repository
        const repo = await db.repository.upsert({
          where: {
            githubId: githubRepo.nodeId,
          },
          create: {
            id: `repo_${githubRepo.id}_${Date.now()}`,
            githubId: githubRepo.nodeId,
            nodeId: githubRepo.nodeId,
            nameWithOwner: githubRepo.nameWithOwner,
            name: githubRepo.name,
            ownerLogin: githubRepo.owner.login,
            description: githubRepo.description,
            isPrivate: githubRepo.isPrivate,
            isFork: githubRepo.isFork,
            isArchived: githubRepo.isArchived,
            stargazerCount: githubRepo.stargazerCount,
            watcherCount: githubRepo.watcherCount,
            forkCount: githubRepo.forkCount,
            openIssuesCount: githubRepo.openIssuesCount,
            primaryLanguage: githubRepo.primaryLanguage?.name || null,
            languages: null,
            topics: JSON.stringify(githubRepo.repositoryTopics.nodes.map((n) => n.topic.name)),
            htmlUrl: githubRepo.url,
            apiUrl: `https://api.github.com/repos/${githubRepo.nameWithOwner}`,
            cloneUrl: `https://github.com/${githubRepo.nameWithOwner}.git`,
            homepageUrl: githubRepo.homepageUrl,
            createdAt: new Date(githubRepo.createdAt),
            updatedAt: new Date(githubRepo.updatedAt),
            pushedAt: githubRepo.pushedAt ? new Date(githubRepo.pushedAt) : null,
          },
          update: {
            nodeId: githubRepo.nodeId,
            stargazerCount: githubRepo.stargazerCount,
            watcherCount: githubRepo.watcherCount,
            forkCount: githubRepo.forkCount,
            openIssuesCount: githubRepo.openIssuesCount,
            updatedAt: new Date(githubRepo.updatedAt),
            pushedAt: githubRepo.pushedAt ? new Date(githubRepo.pushedAt) : null,
          },
        });

        // Create starred relationship
        await db.starredRepo.upsert({
          where: {
            userId_repositoryId: {
              userId: currentUser.id,
              repositoryId: repo.id,
            },
          },
          create: {
            id: `starred_${currentUser.id}_${repo.id}_${Date.now()}`,
            userId: currentUser.id,
            repositoryId: repo.id,
          },
          update: {},
        });

        // Sync repository topics to TopicRepository table
        const topicNames = githubRepo.repositoryTopics.nodes.map((n) => n.topic.name);
        await TopicSyncService.syncRepositoryTopics(repo.id, topicNames);

        syncedCount++;

        // Log progress every 100 repos
        if (syncedCount % 100 === 0) {
          console.log(`📊 Progress: ${syncedCount}/${starredRepos.length} repos synced (${Math.round((syncedCount / starredRepos.length) * 100)}%)`);
        }
      } catch (repoError) {
        console.error(`Error syncing repo ${githubRepo.nameWithOwner}:`, repoError);
        // Continue with other repos
      }
    }

    console.log(`✅ Synced ${syncedCount} starred repositories`);
    return c.json({
      success: true,
      syncedCount,
      totalFromGitHub: starredRepos.length,
    });
  } catch (error) {
    console.error("❌ Error syncing starred repos:", error);
    return c.json(
      {
        error: "Failed to sync starred repos",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * POST /api/user/auto-follow-topics
 * Automatically follow topics from user's starred repositories
 *
 * NOTE: This endpoint is available but NOT called automatically during sync.
 * Topic extraction happens via TopicSyncService for recommendation purposes only.
 * Users must manually follow topics they're interested in through the app UI.
 */
user.post("/auto-follow-topics", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    console.log(`🏷️  Auto-following topics for user: ${currentUser.id}`);

    // Get user's starred repos with topics
    const starredRepos = await db.starredRepo.findMany({
      where: {
        userId: currentUser.id,
      },
      include: {
        repository: {
          select: {
            topics: true,
          },
        },
      },
    });

    // Collect all unique topics from starred repos
    const topicCounts = new Map<string, number>();

    for (const starredRepo of starredRepos) {
      const topicsString = starredRepo.repository.topics as string | null;
      if (topicsString) {
        try {
          const topics = JSON.parse(topicsString) as string[];
          if (Array.isArray(topics)) {
            for (const topicName of topics) {
              topicCounts.set(topicName, (topicCounts.get(topicName) || 0) + 1);
            }
          }
        } catch (error) {
          console.error(`Failed to parse topics for repo:`, error);
        }
      }
    }

    console.log(`📊 Found ${topicCounts.size} unique topics from ${starredRepos.length} starred repos`);

    // Auto-follow topics that appear frequently - use dynamic threshold based on repo count
    // For large collections, only follow topics that appear in at least 1% of starred repos (minimum 5)
    let threshold: number;
    if (starredRepos.length < 50) {
      threshold = 2; // Small collections: topics in 2+ repos
    } else if (starredRepos.length < 500) {
      threshold = 5; // Medium collections: topics in 5+ repos
    } else {
      // Large collections: 1% of repos, minimum 10, maximum 50
      threshold = Math.min(Math.max(Math.floor(starredRepos.length * 0.01), 10), 50);
    }

    console.log(`🎯 Using threshold: topics must appear in at least ${threshold} repos to be auto-followed`);
    let followedCount = 0;

    for (const [topicName, count] of topicCounts.entries()) {
      if (count >= threshold) {
        try {
          // Ensure topic exists in database
          let topic = await db.topic.findUnique({
            where: { name: topicName },
          });

          if (!topic) {
            // Create the topic if it doesn't exist
            topic = await db.topic.create({
              data: {
                id: `topic_${topicName}_${Date.now()}`,
                name: topicName,
                displayName: topicName
                  .split("-")
                  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                  .join(" "),
                repoCount: 0,
                trendingScore: 0,
              },
            });
          }

          // Check if already following
          const existing = await db.topicPreference.findFirst({
            where: {
              userId: currentUser.id,
              topicId: topic.id,
            },
          });

          if (!existing) {
            // Auto-follow
            await db.topicPreference.create({
              data: {
                id: `pref_${currentUser.id}_${topic.id}_${Date.now()}`,
                userId: currentUser.id,
                topicId: topic.id,
              },
            });
            followedCount++;
            console.log(`✅ Auto-followed topic: ${topicName} (appears in ${count} repos)`);
          }
        } catch (topicError) {
          console.error(`Error auto-following topic ${topicName}:`, topicError);
          // Continue with other topics
        }
      }
    }

    console.log(`✅ Auto-followed ${followedCount} topics`);
    return c.json({
      success: true,
      followedCount,
      totalTopics: topicCounts.size,
    });
  } catch (error) {
    console.error("❌ Error auto-following topics:", error);
    return c.json(
      {
        error: "Failed to auto-follow topics",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * POST /api/user/track-activity
 * Track user activity (view topic, view repo, etc.)
 */
user.post("/track-activity", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    // Allow anonymous activity tracking, but don't save it
    return c.json({ success: true, tracked: false });
  }

  try {
    const body = await c.req.json();
    const { activityType, entityType, entityId, entityName, metadata } = body;

    if (!activityType || !entityType || !entityId) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    console.log(`📊 Tracking activity for user ${currentUser.id}: ${activityType} ${entityType} ${entityId}`);

    // Create activity record
    await db.userActivity.create({
      data: {
        id: `activity_${currentUser.id}_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        userId: currentUser.id,
        activityType,
        entityType,
        entityId,
        entityName: entityName || entityId,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });

    return c.json({ success: true, tracked: true });
  } catch (error) {
    console.error("❌ Error tracking activity:", error);
    return c.json(
      {
        error: "Failed to track activity",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

export { user as userRouter };
