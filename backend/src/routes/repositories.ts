/**
 * Repository Routes
 * Handles all repository-related API endpoints
 */

import { Hono } from "hono";
import { db } from "../db";
import { githubService } from "../services/github";
import { trendingService } from "../services/trending";
import { type AppType } from "../types";

export const repositoryRouter = new Hono<AppType>();

/**
 * GET /api/repos/trending
 * Get trending repositories
 */
repositoryRouter.get("/trending", async (c) => {
  const query = c.req.query();
  const timeframe = (query.timeframe as "daily" | "weekly" | "monthly") || "daily";
  const language = query.language;
  const limit = parseInt(query.limit || "30");

  try {
    // Check cache first
    const cached = await trendingService.getCachedTrending({
      cacheType: "repos",
      timeframe,
      language,
    });

    if (cached) {
      return c.json({
        repositories: cached.repositories,
        cached: true,
        calculatedAt: cached.calculatedAt,
      });
    }

    // Fetch from GitHub
    const githubRepos = await githubService.fetchTrendingRepos({
      timeframe,
      language,
      limit,
    });

    // Store in database and calculate trending scores
    const repositories = await Promise.all(
      githubRepos.map(async (repo) => {
        const existing = await db.repository.findUnique({
          where: { githubId: repo.id },
        });

        const scores = trendingService.calculateTrendingScore({
          stargazerCount: repo.stargazerCount,
          forkCount: repo.forkCount,
          watcherCount: repo.watcherCount,
          openIssuesCount: repo.openIssuesCount,
          createdAt: new Date(repo.createdAt),
          pushedAt: repo.pushedAt ? new Date(repo.pushedAt) : null,
        });

        const repoData = {
          githubId: repo.id,
          nodeId: repo.nodeId,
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
          languages: JSON.stringify(
            Object.fromEntries(
              repo.languages.edges.map((edge) => [edge.node.name, edge.size])
            )
          ),
          topics: JSON.stringify(
            repo.repositoryTopics.nodes.map((node) => node.topic.name)
          ),
          htmlUrl: repo.url,
          apiUrl: `https://api.github.com/repos/${repo.nameWithOwner}`,
          cloneUrl: `https://github.com/${repo.nameWithOwner}.git`,
          homepageUrl: repo.homepageUrl,
          createdAt: new Date(repo.createdAt),
          updatedAt: new Date(repo.updatedAt),
          pushedAt: repo.pushedAt ? new Date(repo.pushedAt) : null,
          trendingScore: scores.trendingScore,
          velocityScore: scores.velocityScore,
          qualityScore: scores.qualityScore,
          lastFetchedAt: new Date(),
        };

        if (existing) {
          return await db.repository.update({
            where: { id: existing.id },
            data: repoData,
          });
        } else {
          return await db.repository.create({
            data: repoData,
          });
        }
      })
    );

    // Transform for response
    const responseData = repositories.map((repo) => ({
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
      languages: repo.languages ? JSON.parse(repo.languages) : null,
      topics: repo.topics ? JSON.parse(repo.topics) : null,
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
    }));

    // Cache results
    await trendingService.setCachedTrending({
      cacheType: "repos",
      timeframe,
      language,
      data: {
        repositories: responseData,
        calculatedAt: new Date().toISOString(),
      },
      ttlMinutes: 60,
    });

    return c.json({
      repositories: responseData,
      cached: false,
      calculatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error fetching trending repos:", error);
    return c.json({ error: "Failed to fetch trending repositories" }, 500);
  }
});

/**
 * GET /api/repos/:owner/:repo/contents/*
 * Get repository file contents and directory structure
 */
repositoryRouter.get("/:owner/:repo/contents/*", async (c) => {
  const owner = c.req.param("owner");
  const repo = c.req.param("repo");

  // Extract the path after /contents/
  const fullPath = c.req.path;
  const contentsIndex = fullPath.indexOf("/contents/");
  const path = contentsIndex !== -1
    ? fullPath.substring(contentsIndex + "/contents/".length)
    : "";

  console.log(`📂 Fetching contents: ${owner}/${repo}/${path}`);

  try {
    const contents = await githubService.fetchRepoContents({ owner, repo, path });
    console.log(`✅ Contents fetched successfully`);
    return c.json(contents);
  } catch (error) {
    console.error("❌ Error fetching repo contents:", error);
    return c.json({
      error: "Failed to fetch repository contents",
      details: error instanceof Error ? error.message : "Unknown error"
    }, 500);
  }
});

/**
 * GET /api/repos/:owner/:repo
 * Get repository details by owner and repo name
 */
repositoryRouter.get("/:owner/:repo", async (c) => {
  const owner = c.req.param("owner");
  const repo = c.req.param("repo");
  const nameWithOwner = `${owner}/${repo}`;

  console.log(`🔍 [ROUTE HIT] GET /api/repos/:owner/:repo with owner="${owner}" repo="${repo}"`);

  try {
    console.log(`📦 Fetching repo: ${nameWithOwner}`);

    // Try to find by nameWithOwner in database
    let repoData = await db.repository.findFirst({
      where: { nameWithOwner },
    }).catch(() => null);

    // If not found in database, fetch from GitHub API
    if (!repoData) {
      console.log(`  Not in database, fetching from GitHub API`);

      const githubRepo = await githubService.fetchRepoDetails(owner, repo);

      if (!githubRepo) {
        console.log(`  ❌ Not found on GitHub either`);
        return c.json({ error: "Repository not found" }, 404);
      }

      // Transform GitHub data to response format (without saving to database)
      const responseData = {
        id: githubRepo.id,
        githubId: githubRepo.id,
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
        languages: Object.fromEntries(
          githubRepo.languages.edges.map((edge) => [edge.node.name, edge.size])
        ),
        topics: githubRepo.repositoryTopics.nodes.map((node) => node.topic.name),
        htmlUrl: githubRepo.url,
        apiUrl: `https://api.github.com/repos/${githubRepo.nameWithOwner}`,
        cloneUrl: `https://github.com/${githubRepo.nameWithOwner}.git`,
        homepageUrl: githubRepo.homepageUrl,
        createdAt: githubRepo.createdAt,
        updatedAt: githubRepo.updatedAt,
        pushedAt: githubRepo.pushedAt,
        trendingScore: 0,
        velocityScore: 0,
        qualityScore: 0,
      };

      console.log(`  ✅ Fetched from GitHub: ${githubRepo.nameWithOwner}`);
      return c.json(responseData);
    }

    // Transform database repo for response
    const responseData = {
      id: repoData.id,
      githubId: repoData.githubId,
      nameWithOwner: repoData.nameWithOwner,
      name: repoData.name,
      ownerLogin: repoData.ownerLogin,
      description: repoData.description,
      isPrivate: repoData.isPrivate,
      isFork: repoData.isFork,
      isArchived: repoData.isArchived,
      stargazerCount: repoData.stargazerCount,
      watcherCount: repoData.watcherCount,
      forkCount: repoData.forkCount,
      openIssuesCount: repoData.openIssuesCount,
      primaryLanguage: repoData.primaryLanguage,
      languages: repoData.languages ? JSON.parse(repoData.languages) : null,
      topics: repoData.topics ? JSON.parse(repoData.topics) : null,
      htmlUrl: repoData.htmlUrl,
      apiUrl: repoData.apiUrl,
      cloneUrl: repoData.cloneUrl,
      homepageUrl: repoData.homepageUrl,
      createdAt: repoData.createdAt.toISOString(),
      updatedAt: repoData.updatedAt.toISOString(),
      pushedAt: repoData.pushedAt?.toISOString() || null,
      trendingScore: repoData.trendingScore,
      velocityScore: repoData.velocityScore,
      qualityScore: repoData.qualityScore,
    };

    console.log(`  ✅ Found in database: ${repoData.nameWithOwner}`);
    return c.json(responseData);
  } catch (error) {
    console.error("Error fetching repository:", error);
    return c.json({ error: "Failed to fetch repository" }, 500);
  }
});

/**
 * GET /api/repos/:id
 * Get repository details by ID or owner/repo
 * Supports: database ID, GitHub numeric ID, or owner/repo format
 */
repositoryRouter.get("/:id", async (c) => {
  const id = c.req.param("id");
  console.log(`🔍 [ROUTE HIT] GET /api/repos/:id with id="${id}"`);

  try {
    console.log(`📦 Fetching repo with id: ${id}`);

    let repo = null;

    // Try to find by database ID first
    repo = await db.repository.findUnique({
      where: { id },
    }).catch(() => null);

    // If not found and ID looks like a GitHub numeric ID, try that
    if (!repo && /^\d+$/.test(id)) {
      console.log(`  Trying GitHub ID: ${id}`);
      repo = await db.repository.findFirst({
        where: { githubId: id },
      }).catch(() => null);
    }

    // If not found and ID looks like owner/repo format, try nameWithOwner
    if (!repo && id.includes("/")) {
      console.log(`  Trying nameWithOwner: ${id}`);
      repo = await db.repository.findFirst({
        where: { nameWithOwner: id },
      }).catch(() => null);
    }

    // If still not found, try to fetch from GitHub API
    if (!repo) {
      console.log(`  Not in database, fetching from GitHub API`);

      // If it's owner/repo format, use it directly
      if (id.includes("/")) {
        const parts = id.split("/");
        const owner = parts[0];
        const repoName = parts[1];

        if (!owner || !repoName) {
          console.log(`  ❌ Invalid owner/repo format`);
          return c.json({ error: "Repository not found" }, 404);
        }

        const githubRepo = await githubService.fetchRepoDetails(owner, repoName);

        if (!githubRepo) {
          console.log(`  ❌ Not found on GitHub either`);
          return c.json({ error: "Repository not found" }, 404);
        }

        // Transform GitHub data to response format (without saving to database)
        const responseData = {
          id: githubRepo.id,
          githubId: githubRepo.id,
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
          languages: Object.fromEntries(
            githubRepo.languages.edges.map((edge) => [edge.node.name, edge.size])
          ),
          topics: githubRepo.repositoryTopics.nodes.map((node) => node.topic.name),
          htmlUrl: githubRepo.url,
          apiUrl: `https://api.github.com/repos/${githubRepo.nameWithOwner}`,
          cloneUrl: `https://github.com/${githubRepo.nameWithOwner}.git`,
          homepageUrl: githubRepo.homepageUrl,
          createdAt: githubRepo.createdAt,
          updatedAt: githubRepo.updatedAt,
          pushedAt: githubRepo.pushedAt,
          trendingScore: 0,
          velocityScore: 0,
          qualityScore: 0,
        };

        console.log(`  ✅ Fetched from GitHub: ${githubRepo.nameWithOwner}`);
        return c.json(responseData);
      } else {
        // Can't fetch without owner/repo format
        console.log(`  ❌ Cannot fetch without owner/repo format`);
        return c.json({ error: "Repository not found" }, 404);
      }
    }

    // Transform database repo for response
    const responseData = {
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
      languages: repo.languages ? JSON.parse(repo.languages) : null,
      topics: repo.topics ? JSON.parse(repo.topics) : null,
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

    console.log(`  ✅ Found in database: ${repo.nameWithOwner}`);
    return c.json(responseData);
  } catch (error) {
    console.error("Error fetching repository:", error);
    return c.json({ error: "Failed to fetch repository" }, 500);
  }
});

/**
 * POST /api/repos/:owner/:repo/star
 * Star or unstar a repository (authenticated, on user's behalf)
 */
repositoryRouter.post("/:owner/:repo/star", async (c) => {
  const currentUser = c.get("user");

  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const owner = c.req.param("owner");
  const repo = c.req.param("repo");

  try {
    console.log(`⭐ Toggle star for ${owner}/${repo} (user: ${currentUser.id})`);

    // Get user's GitHub token
    const account = await db.account.findFirst({
      where: {
        userId: currentUser.id,
        providerId: "github",
      },
    });

    if (!account || !account.accessToken) {
      return c.json({ error: "GitHub account not connected" }, 400);
    }

    // Check if currently starred
    const isStarred = await githubService.hasStarred(owner, repo, account.accessToken);

    if (isStarred) {
      // Unstar on GitHub
      const success = await githubService.unstarRepository(owner, repo, account.accessToken);

      if (success) {
        // Remove from local database
        const repository = await db.repository.findFirst({
          where: {
            nameWithOwner: `${owner}/${repo}`,
          },
        });

        if (repository) {
          await db.starredRepo.deleteMany({
            where: {
              userId: currentUser.id,
              repositoryId: repository.id,
            },
          });
        }

        console.log(`✅ Unstarred ${owner}/${repo}`);
        return c.json({ success: true, isStarred: false });
      } else {
        return c.json({ error: "Failed to unstar repository on GitHub" }, 500);
      }
    } else {
      // Star on GitHub
      const success = await githubService.starRepository(owner, repo, account.accessToken);

      if (success) {
        // Fetch and save repo details if not in database
        let repository = await db.repository.findFirst({
          where: {
            nameWithOwner: `${owner}/${repo}`,
          },
        });

        if (!repository) {
          const repoDetails = await githubService.fetchRepoDetails(owner, repo);

          if (repoDetails) {
            repository = await db.repository.create({
              data: {
                id: `repo_${repoDetails.id}_${Date.now()}`,
                githubId: repoDetails.id,
                nodeId: repoDetails.nodeId,
                nameWithOwner: repoDetails.nameWithOwner,
                name: repoDetails.name,
                ownerLogin: repoDetails.owner.login,
                description: repoDetails.description,
                isPrivate: repoDetails.isPrivate,
                isFork: repoDetails.isFork,
                isArchived: repoDetails.isArchived,
                stargazerCount: repoDetails.stargazerCount,
                watcherCount: repoDetails.watcherCount,
                forkCount: repoDetails.forkCount,
                openIssuesCount: repoDetails.openIssuesCount,
                primaryLanguage: repoDetails.primaryLanguage?.name || null,
                languages: null,
                topics: JSON.stringify(repoDetails.repositoryTopics.nodes.map((n) => n.topic.name)),
                htmlUrl: repoDetails.url,
                apiUrl: `https://api.github.com/repos/${repoDetails.nameWithOwner}`,
                cloneUrl: `https://github.com/${repoDetails.nameWithOwner}.git`,
                homepageUrl: repoDetails.homepageUrl,
                createdAt: new Date(repoDetails.createdAt),
                updatedAt: new Date(repoDetails.updatedAt),
                pushedAt: repoDetails.pushedAt ? new Date(repoDetails.pushedAt) : null,
              },
            });
          }
        }

        // Add to starred repos
        if (repository) {
          await db.starredRepo.upsert({
            where: {
              userId_repositoryId: {
                userId: currentUser.id,
                repositoryId: repository.id,
              },
            },
            create: {
              id: `starred_${currentUser.id}_${repository.id}_${Date.now()}`,
              userId: currentUser.id,
              repositoryId: repository.id,
            },
            update: {},
          });
        }

        console.log(`✅ Starred ${owner}/${repo}`);
        return c.json({ success: true, isStarred: true });
      } else {
        return c.json({ error: "Failed to star repository on GitHub" }, 500);
      }
    }
  } catch (error) {
    console.error(`❌ Error toggling star for ${owner}/${repo}:`, error);
    return c.json(
      {
        error: "Failed to toggle star",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});
