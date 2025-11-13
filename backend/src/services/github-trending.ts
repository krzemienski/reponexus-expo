/**
 * GitHub Real-Time Trending Service
 * Calculates trending scores based on actual GitHub activity
 * Updates every hour with fresh data from GitHub
 */

import { Octokit } from "@octokit/rest";
import { env } from "../env";
import { db } from "../db";

interface TopicActivity {
  name: string;
  repoCount: number;
  totalStars: number;
  newReposLastHour: number;
  recentlyUpdatedRepos: number;
  averageStarsPerRepo: number;
  trendingScore: number;
}

interface GitHubRepo {
  name: string;
  full_name: string;
  stargazers_count: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
}

export class GitHubTrendingService {
  private octokit: Octokit;

  constructor() {
    this.octokit = new Octokit({
      auth: env.GITHUB_TOKEN,
    });
  }

  /**
   * Calculate trending score for a topic based on recent GitHub activity
   * Score factors:
   * 1. New repositories created in last hour (40% weight)
   * 2. Recently updated repositories (30% weight)
   * 3. Total stars across all repos (20% weight)
   * 4. Repository count (10% weight)
   */
  async calculateTopicTrendingScore(topicName: string): Promise<number> {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      console.log(`📊 Calculating trending score for topic: ${topicName}`);

      // Search for repositories with this topic, sorted by recently updated
      const searchQuery = `topic:${topicName} stars:>10`;

      // Get repos updated in the last day
      const recentRepos = await this.octokit.search.repos({
        q: `${searchQuery} pushed:>${oneDayAgo.toISOString()}`,
        sort: "updated",
        order: "desc",
        per_page: 100,
      });

      // Get total repo count for this topic
      const allRepos = await this.octokit.search.repos({
        q: searchQuery,
        per_page: 1,
      });

      const totalRepoCount = allRepos.data.total_count;
      const recentRepoCount = recentRepos.data.items.length;

      // Calculate metrics
      let newReposLastHour = 0;
      let recentlyUpdatedRepos = 0;
      let totalStars = 0;

      for (const repo of recentRepos.data.items) {
        const createdAt = new Date(repo.created_at);
        const updatedAt = new Date(repo.updated_at);

        // Count repos created in last hour
        if (createdAt >= oneHourAgo) {
          newReposLastHour++;
        }

        // Count repos updated in last hour
        if (updatedAt >= oneHourAgo) {
          recentlyUpdatedRepos++;
        }

        totalStars += repo.stargazers_count;
      }

      const averageStarsPerRepo = recentRepoCount > 0 ? totalStars / recentRepoCount : 0;

      // Calculate normalized scores (0-100 scale)
      const newReposScore = Math.min(100, (newReposLastHour / 5) * 100); // 5+ new repos = 100
      const updatedReposScore = Math.min(100, (recentlyUpdatedRepos / 20) * 100); // 20+ updated = 100
      const starsScore = Math.min(100, Math.log10(averageStarsPerRepo + 1) * 20); // Logarithmic scale
      const repoCountScore = Math.min(100, Math.log10(totalRepoCount + 1) * 15); // Logarithmic scale

      // Weighted combination
      const trendingScore =
        newReposScore * 0.4 +
        updatedReposScore * 0.3 +
        starsScore * 0.2 +
        repoCountScore * 0.1;

      console.log(`✅ Topic ${topicName} - Score: ${trendingScore.toFixed(1)} (New: ${newReposLastHour}, Updated: ${recentlyUpdatedRepos}, Repos: ${totalRepoCount})`);

      return Math.round(trendingScore * 10) / 10; // Round to 1 decimal
    } catch (error) {
      console.error(`❌ Error calculating trending score for ${topicName}:`, error);
      return 50; // Default score on error
    }
  }

  /**
   * Get trending topics from GitHub and calculate their scores
   * Uses batch processing to avoid long wait times
   */
  async fetchTrendingTopics(limit: number = 30): Promise<TopicActivity[]> {
    try {
      console.log('🔥 Fetching trending topics from GitHub...');

      // Get popular topics by searching for repos with many stars
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // Search for trending repos from last week
      const trendingRepos = await this.octokit.search.repos({
        q: `created:>${oneWeekAgo.toISOString()} stars:>100`,
        sort: "stars",
        order: "desc",
        per_page: 100,
      });

      console.log(`📊 Found ${trendingRepos.data.items.length} trending repos`);

      // Extract and aggregate topics
      const topicMap = new Map<string, {
        count: number;
        totalStars: number;
        newRepos: number;
        recentlyUpdated: number;
      }>();

      for (const repo of trendingRepos.data.items) {
        const topics = repo.topics || [];
        const createdAt = new Date(repo.created_at);
        const updatedAt = new Date(repo.updated_at);
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

        for (const topic of topics) {
          const existing = topicMap.get(topic) || {
            count: 0,
            totalStars: 0,
            newRepos: 0,
            recentlyUpdated: 0,
          };

          topicMap.set(topic, {
            count: existing.count + 1,
            totalStars: existing.totalStars + repo.stargazers_count,
            newRepos: existing.newRepos + (createdAt >= oneHourAgo ? 1 : 0),
            recentlyUpdated: existing.recentlyUpdated + (updatedAt >= oneHourAgo ? 1 : 0),
          });
        }
      }

      // Sort topics by count first to get the most popular ones
      const sortedTopics = Array.from(topicMap.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, limit); // Only process top N topics

      // Calculate trending scores for each topic
      const topicActivities: TopicActivity[] = [];

      // Process topics in batches to respect rate limits but return quickly
      // Only fetch actual repo counts for the first 10 topics, use trending count for others
      const BATCH_SIZE = 10;
      const DELAY_MS = 100; // Small delay to avoid immediate rate limit

      for (let i = 0; i < sortedTopics.length; i++) {
        const entry = sortedTopics[i];
        if (!entry) continue;

        const [name, data] = entry;
        const averageStarsPerRepo = data.totalStars / data.count;

        // Only fetch actual repo count for top topics
        let actualRepoCount = data.count;
        if (i < BATCH_SIZE) {
          try {
            const topicRepoSearch = await this.octokit.search.repos({
              q: `topic:${name}`,
              per_page: 1,
            });
            actualRepoCount = topicRepoSearch.data.total_count;

            // Small delay between requests
            if (i < BATCH_SIZE - 1) {
              await new Promise(resolve => setTimeout(resolve, DELAY_MS));
            }
          } catch (error: any) {
            if (error?.status === 403) {
              console.warn(`⚠️  Rate limit hit for topic ${name}, using trending count`);
            } else {
              console.warn(`⚠️  Could not fetch actual repo count for topic ${name}, using trending count`);
            }
          }
        }

        // Calculate trending score
        const newReposScore = Math.min(100, (data.newRepos / 3) * 100);
        const updatedReposScore = Math.min(100, (data.recentlyUpdated / 10) * 100);
        const starsScore = Math.min(100, Math.log10(averageStarsPerRepo + 1) * 20);
        const repoCountScore = Math.min(100, Math.log10(data.count + 1) * 25);

        const trendingScore =
          newReposScore * 0.4 +
          updatedReposScore * 0.3 +
          starsScore * 0.2 +
          repoCountScore * 0.1;

        topicActivities.push({
          name,
          repoCount: actualRepoCount,
          totalStars: data.totalStars,
          newReposLastHour: data.newRepos,
          recentlyUpdatedRepos: data.recentlyUpdated,
          averageStarsPerRepo,
          trendingScore: Math.round(trendingScore * 10) / 10,
        });
      }

      // Sort by trending score
      topicActivities.sort((a, b) => b.trendingScore - a.trendingScore);

      console.log(`✅ Calculated trending scores for ${topicActivities.length} topics in fast mode`);

      return topicActivities;
    } catch (error) {
      console.error('❌ Error fetching trending topics:', error);
      return [];
    }
  }

  /**
   * Update trending scores for all topics in the database
   * Should be called every hour via cron job
   */
  async updateAllTopicTrendingScores(): Promise<number> {
    try {
      console.log('🔄 Starting hourly trending score update...');

      const trendingTopics = await this.fetchTrendingTopics(50);
      let updated = 0;

      for (const topicData of trendingTopics) {
        // Find or create topic in database
        const existingTopic = await db.topic.findFirst({
          where: { name: topicData.name },
        });

        if (existingTopic) {
          // Update existing topic
          await db.topic.update({
            where: { id: existingTopic.id },
            data: {
              trendingScore: topicData.trendingScore,
              repoCount: topicData.repoCount,
              updatedAt: new Date(),
            },
          });
        } else {
          // Create new topic
          await db.topic.create({
            data: {
              id: `topic_${topicData.name}_${Date.now()}`,
              name: topicData.name,
              displayName: topicData.name
                .split('-')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' '),
              repoCount: topicData.repoCount,
              trendingScore: topicData.trendingScore,
            },
          });
        }

        updated++;
      }

      console.log(`✅ Updated trending scores for ${updated} topics`);

      // Store update timestamp in cache
      await db.trendingCache.upsert({
        where: { cacheKey: 'last_trending_update' },
        create: {
          id: `cache_${Date.now()}`,
          cacheKey: 'last_trending_update',
          cacheType: 'metadata',
          timeframe: 'hourly',
          data: JSON.stringify({ lastUpdate: new Date(), topicsUpdated: updated }),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        },
        update: {
          data: JSON.stringify({ lastUpdate: new Date(), topicsUpdated: updated }),
          calculatedAt: new Date(),
        },
      });

      return updated;
    } catch (error) {
      console.error('❌ Error updating trending scores:', error);
      throw error;
    }
  }

  /**
   * Get time since last update
   */
  async getLastUpdateInfo(): Promise<{ lastUpdate: Date | null; topicsUpdated: number } | null> {
    try {
      const cache = await db.trendingCache.findUnique({
        where: { cacheKey: 'last_trending_update' },
      });

      if (!cache) return null;

      const data = JSON.parse(cache.data);
      return {
        lastUpdate: new Date(data.lastUpdate),
        topicsUpdated: data.topicsUpdated,
      };
    } catch (error) {
      return null;
    }
  }
}

export const githubTrendingService = new GitHubTrendingService();
