/**
 * Development Authentication Routes
 * Allows auto-login using GitHub token from environment for testing
 */

import { Hono } from "hono";
import type { AppType } from "../types";
import { db } from "../db";
import { env } from "../env";
import { githubService } from "../services/github";
import { auth } from "../auth";

const devAuth = new Hono<AppType>();

/**
 * POST /api/dev-auth/auto-login
 * Auto-login using GitHub token from environment
 * This creates/updates a user based on GitHub profile and creates a session
 */
devAuth.post("/auto-login", async (c) => {
  try {
    console.log("🔐 [DevAuth] Starting auto-login with environment GitHub token...");

    // Get GitHub token from environment
    const githubToken = process.env.GITHUB_TOKEN;

    if (!githubToken) {
      console.error("❌ [DevAuth] No GITHUB_TOKEN found in environment");
      return c.json({ error: "GITHUB_TOKEN not configured in environment" }, 500);
    }

    console.log("✅ [DevAuth] GitHub token found, fetching user profile...");

    // Fetch GitHub profile
    const githubProfile = await githubService.fetchUserProfile(githubToken);

    if (!githubProfile) {
      console.error("❌ [DevAuth] Failed to fetch GitHub profile - token may be invalid or expired");
      return c.json({
        error: "Failed to fetch GitHub profile with provided token",
        hint: "Please update your GITHUB_TOKEN in the ENV tab with a valid Personal Access Token from GitHub Settings → Developer Settings → Personal Access Tokens"
      }, 401); // Changed from 500 to 401 for authentication error
    }

    console.log(`✅ [DevAuth] GitHub profile fetched: ${githubProfile.login}`);

    // Check if user exists by GitHub ID
    let user = await db.user.findUnique({
      where: { githubId: githubProfile.id.toString() },
    });

    if (user) {
      console.log(`✅ [DevAuth] Existing user found: ${user.id}`);

      // Update user with latest GitHub data
      user = await db.user.update({
        where: { id: user.id },
        data: {
          githubLogin: githubProfile.login,
          name: githubProfile.name || user.name || githubProfile.login,
          email: user.email, // Keep existing email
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
          githubAccessToken: githubToken,
          lastSyncedAt: new Date(),
        },
      });
    } else {
      console.log("✅ [DevAuth] Creating new user...");

      // Generate a unique email if not provided by GitHub
      const email = githubProfile.email || `${githubProfile.login}@github.dev`;

      // Create new user
      user = await db.user.create({
        data: {
          id: `user_${githubProfile.id}_${Date.now()}`,
          githubId: githubProfile.id.toString(),
          githubLogin: githubProfile.login,
          name: githubProfile.name || githubProfile.login,
          email,
          emailVerified: !!githubProfile.email, // Only verify if GitHub provided email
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
          githubAccessToken: githubToken,
          lastSyncedAt: new Date(),
        },
      });

      console.log(`✅ [DevAuth] User created: ${user.id}`);
    }

    // Ensure GitHub account exists
    let account = await db.account.findFirst({
      where: {
        userId: user.id,
        providerId: "github",
      },
    });

    if (!account) {
      console.log("✅ [DevAuth] Creating GitHub account link...");
      account = await db.account.create({
        data: {
          id: `account_${user.id}_github_${Date.now()}`,
          accountId: githubProfile.id.toString(),
          providerId: "github",
          userId: user.id,
          accessToken: githubToken,
          scope: "read:user,user:email,public_repo",
        },
      });
    } else {
      // Update access token
      account = await db.account.update({
        where: { id: account.id },
        data: { accessToken: githubToken },
      });
    }

    // Create a session using Better Auth
    // Calculate expiration (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // Create session directly
    const sessionToken = `session_${user.id}_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    const session = await db.session.create({
      data: {
        id: `session_${user.id}_${Date.now()}`,
        userId: user.id,
        token: sessionToken,
        expiresAt,
      },
    });

    console.log(`✅ [DevAuth] Session created: ${session.id}`);

    // Sync starred repos in background (don't wait)
    console.log("🔄 [DevAuth] Starting background sync of starred repos...");
    syncStarredReposBackground(user.id, githubToken).catch((error) => {
      console.error("❌ [DevAuth] Background sync failed:", error);
    });

    // Return user data and session token
    return c.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        githubLogin: user.githubLogin,
      },
      session: {
        token: sessionToken,
        expiresAt: session.expiresAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ [DevAuth] Auto-login failed:", error);
    return c.json(
      {
        error: "Auto-login failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * Background function to sync starred repos and auto-follow topics
 */
async function syncStarredReposBackground(userId: string, githubToken: string) {
  try {
    console.log(`⭐ [DevAuth] Syncing starred repos for user: ${userId}`);

    // Fetch starred repos from GitHub
    const starredRepos = await githubService.fetchUserStarredRepos(githubToken);

    console.log(`📊 [DevAuth] Starting to sync ${starredRepos.length} starred repositories to database...`);

    let syncedCount = 0;
    const topicCounts = new Map<string, number>();

    // Save to database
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
              userId: userId,
              repositoryId: repo.id,
            },
          },
          create: {
            id: `starred_${userId}_${repo.id}_${Date.now()}`,
            userId: userId,
            repositoryId: repo.id,
          },
          update: {},
        });

        // Track topics
        const topics = githubRepo.repositoryTopics.nodes.map((n) => n.topic.name);
        for (const topicName of topics) {
          topicCounts.set(topicName, (topicCounts.get(topicName) || 0) + 1);
        }

        syncedCount++;

        // Log progress every 100 repos
        if (syncedCount % 100 === 0) {
          console.log(`📊 [DevAuth] Progress: ${syncedCount}/${starredRepos.length} repos synced (${Math.round((syncedCount / starredRepos.length) * 100)}%)`);
        }
      } catch (repoError) {
        console.error(`Error syncing repo ${githubRepo.nameWithOwner}:`, repoError);
        // Continue with other repos
      }
    }

    console.log(`✅ [DevAuth] Synced ${syncedCount} starred repositories`);

    // Auto-follow topics that appear in at least 2 repos (or 1 if user has few starred repos)
    const threshold = starredRepos.length < 10 ? 1 : 2;
    let followedCount = 0;

    console.log(`🏷️  [DevAuth] Auto-following topics (threshold: ${threshold})...`);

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
              userId: userId,
              topicId: topic.id,
            },
          });

          if (!existing) {
            // Auto-follow
            await db.topicPreference.create({
              data: {
                id: `pref_${userId}_${topic.id}_${Date.now()}`,
                userId: userId,
                topicId: topic.id,
              },
            });
            followedCount++;
            console.log(`✅ [DevAuth] Auto-followed topic: ${topicName} (appears in ${count} repos)`);
          }
        } catch (topicError) {
          console.error(`Error auto-following topic ${topicName}:`, topicError);
          // Continue with other topics
        }
      }
    }

    console.log(`✅ [DevAuth] Background sync complete: ${syncedCount} repos, ${followedCount} topics followed`);
  } catch (error) {
    console.error("❌ [DevAuth] Background sync failed:", error);
    throw error;
  }
}

export { devAuth as devAuthRouter };
