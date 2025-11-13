/**
 * Trending Algorithm Service
 * Calculates trending scores for repositories based on multiple factors
 */

import { db } from "../db";

export interface TrendingScore {
  repositoryId: string;
  trendingScore: number;
  velocityScore: number;
  qualityScore: number;
}

export class TrendingService {
  /**
   * Calculate trending score for a repository
   * Combines velocity (growth rate) and quality (stars, forks, etc.)
   */
  calculateTrendingScore(repo: {
    stargazerCount: number;
    forkCount: number;
    watcherCount: number;
    openIssuesCount: number;
    createdAt: Date;
    pushedAt: Date | null;
  }): TrendingScore {
    const velocityScore = this.calculateVelocityScore(repo);
    const qualityScore = this.calculateQualityScore(repo);

    // Weighted combination
    const trendingScore = velocityScore * 0.6 + qualityScore * 0.4;

    return {
      repositoryId: "",
      trendingScore: Math.round(trendingScore * 100) / 100,
      velocityScore: Math.round(velocityScore * 100) / 100,
      qualityScore: Math.round(qualityScore * 100) / 100,
    };
  }

  /**
   * Calculate velocity score (how fast the repo is growing)
   */
  private calculateVelocityScore(repo: {
    stargazerCount: number;
    forkCount: number;
    createdAt: Date;
    pushedAt: Date | null;
  }): number {
    const now = new Date();
    const createdAt = new Date(repo.createdAt);
    const daysSinceCreation = Math.max(1, (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

    // Stars per day
    const starsPerDay = repo.stargazerCount / daysSinceCreation;

    // Recency boost (recently pushed repos get higher scores)
    let recencyMultiplier = 1.0;
    if (repo.pushedAt) {
      const daysSincePush = (now.getTime() - new Date(repo.pushedAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSincePush < 7) {
        recencyMultiplier = 1.5;
      } else if (daysSincePush < 30) {
        recencyMultiplier = 1.2;
      }
    }

    // Logarithmic scaling to prevent outliers
    const velocityScore = Math.log10(starsPerDay * 10 + 1) * recencyMultiplier * 10;

    return Math.min(100, velocityScore);
  }

  /**
   * Calculate quality score (overall project health)
   */
  private calculateQualityScore(repo: {
    stargazerCount: number;
    forkCount: number;
    watcherCount: number;
    openIssuesCount: number;
  }): number {
    // Normalize metrics (logarithmic scaling)
    const starScore = Math.log10(repo.stargazerCount + 1) * 10;
    const forkScore = Math.log10(repo.forkCount + 1) * 8;
    const watcherScore = Math.log10(repo.watcherCount + 1) * 6;

    // Issue ratio (fewer issues relative to stars is better)
    const issueRatio = repo.stargazerCount > 0 ? repo.openIssuesCount / repo.stargazerCount : 1;
    const issueScore = Math.max(0, 10 - issueRatio * 20);

    // Weighted combination
    const qualityScore = starScore * 0.4 + forkScore * 0.3 + watcherScore * 0.2 + issueScore * 0.1;

    return Math.min(100, qualityScore);
  }

  /**
   * Calculate trending topics based on repository data
   */
  async calculateTrendingTopics(timeframe: "daily" | "weekly" | "monthly" = "weekly"): Promise<
    Array<{
      name: string;
      count: number;
      trendingScore: number;
    }>
  > {
    const days = timeframe === "daily" ? 1 : timeframe === "weekly" ? 7 : 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get repositories updated since timeframe
    const repos = await db.repository.findMany({
      where: {
        updatedAt: {
          gte: since,
        },
      },
      select: {
        topics: true,
        trendingScore: true,
      },
    });

    // Aggregate topics
    const topicMap = new Map<string, { count: number; totalScore: number }>();

    repos.forEach((repo) => {
      if (!repo.topics) return;

      const topics = JSON.parse(repo.topics) as string[];
      topics.forEach((topic) => {
        const existing = topicMap.get(topic) || { count: 0, totalScore: 0 };
        topicMap.set(topic, {
          count: existing.count + 1,
          totalScore: existing.totalScore + repo.trendingScore,
        });
      });
    });

    // Calculate trending score for each topic
    const trendingTopics = Array.from(topicMap.entries())
      .map(([name, data]) => ({
        name,
        count: data.count,
        trendingScore: data.totalScore / data.count,
      }))
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, 50);

    return trendingTopics;
  }

  /**
   * Update trending scores for all repositories
   * This should be run periodically (e.g., via cron job)
   */
  async updateAllTrendingScores(): Promise<number> {
    let updated = 0;

    const repos = await db.repository.findMany({
      select: {
        id: true,
        stargazerCount: true,
        forkCount: true,
        watcherCount: true,
        openIssuesCount: true,
        createdAt: true,
        pushedAt: true,
      },
    });

    for (const repo of repos) {
      const scores = this.calculateTrendingScore({
        ...repo,
        pushedAt: repo.pushedAt || null,
      });

      await db.repository.update({
        where: { id: repo.id },
        data: {
          trendingScore: scores.trendingScore,
          velocityScore: scores.velocityScore,
          qualityScore: scores.qualityScore,
        },
      });

      updated++;
    }

    console.log(`Updated trending scores for ${updated} repositories`);
    return updated;
  }

  /**
   * Get cached trending results
   */
  async getCachedTrending(options: {
    cacheType: string;
    timeframe: string;
    language?: string;
  }): Promise<any | null> {
    const cacheKey = `${options.cacheType}:${options.timeframe}${options.language ? `:${options.language}` : ""}`;

    const cached = await db.trendingCache.findUnique({
      where: { cacheKey },
    });

    if (!cached) return null;

    // Check if cache is expired
    if (new Date(cached.expiresAt) < new Date()) {
      await db.trendingCache.delete({ where: { cacheKey } });
      return null;
    }

    return JSON.parse(cached.data);
  }

  /**
   * Set cached trending results
   */
  async setCachedTrending(options: {
    cacheType: string;
    timeframe: string;
    language?: string;
    data: any;
    ttlMinutes?: number;
  }): Promise<void> {
    const cacheKey = `${options.cacheType}:${options.timeframe}${options.language ? `:${options.language}` : ""}`;
    const ttl = options.ttlMinutes || 60; // Default 1 hour
    const expiresAt = new Date(Date.now() + ttl * 60 * 1000);

    await db.trendingCache.upsert({
      where: { cacheKey },
      create: {
        id: `cache_${Date.now()}`,
        cacheKey,
        cacheType: options.cacheType,
        timeframe: options.timeframe,
        language: options.language || null,
        data: JSON.stringify(options.data),
        expiresAt,
      },
      update: {
        data: JSON.stringify(options.data),
        calculatedAt: new Date(),
        expiresAt,
      },
    });
  }
}

export const trendingService = new TrendingService();
