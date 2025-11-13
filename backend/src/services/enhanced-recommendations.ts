/**
 * Enhanced Recommendation Service
 * Generates personalized recommendations using collaborative filtering and content-based algorithms
 */

import { db } from "../db";
import { githubService } from "./github";

interface RecommendationResult {
  entityType: 'topic' | 'repository';
  entityId: string;
  entityName: string;
  score: number;
  reason: string;
  metadata?: Record<string, any>;
}

export class EnhancedRecommendationService {
  /**
   * Generate personalized recommendations (topics AND repos) for a user based on their GitHub starred repos
   * ENHANCED: Prioritizes recent activity and provides better explanations
   */
  async generateTopicRecommendations(userId: string, limit: number = 20): Promise<RecommendationResult[]> {
    try {
      console.log(`🎯 Generating recommendations for user ${userId}`);

      // Get user's GitHub access token
      const account = await db.account.findFirst({
        where: {
          userId,
          providerId: "github",
        },
      });

      if (!account || !account.accessToken) {
        console.log('⚠️  No GitHub account connected, returning fallback recommendations');
        return await this.getFallbackRecommendations(limit);
      }

      // Fetch user's starred repos from DATABASE (already synced)
      const userStarredRepos = await db.starredRepo.findMany({
        where: { userId },
        include: { repository: true },
        orderBy: { starredAt: 'desc' }, // Most recent first
      });

      if (userStarredRepos.length === 0) {
        console.log('⚠️  No starred repos found, returning trending recommendations');
        return await this.getFallbackRecommendations(limit);
      }

      // Separate recent activity (last 30 days) from all-time activity
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentStarredRepos = userStarredRepos.filter(s => s.starredAt >= thirtyDaysAgo);
      console.log(`📊 User has ${userStarredRepos.length} starred repos (${recentStarredRepos.length} in last 30 days)`);

      // Extract topics with recency weighting
      const topicCounts = new Map<string, { count: number; recentCount: number; repos: string[] }>();
      const starredRepoIds = new Set<string>();
      const starredRepoGitHubIds = new Set<string>();

      for (const starred of userStarredRepos) {
        starredRepoIds.add(starred.repositoryId);
        starredRepoGitHubIds.add(starred.repository.githubId);

        const topics = starred.repository.topics ? JSON.parse(starred.repository.topics) : [];
        const isRecent = starred.starredAt >= thirtyDaysAgo;

        for (const topicName of topics) {
          const existing = topicCounts.get(topicName) || { count: 0, recentCount: 0, repos: [] };
          existing.count++;
          if (isRecent) existing.recentCount++;
          existing.repos.push(starred.repository.nameWithOwner);
          topicCounts.set(topicName, existing);
        }
      }

      console.log(`📊 Found ${topicCounts.size} unique topics`);

      const recommendations: RecommendationResult[] = [];

      // 1. Content-based: Prioritize topics from RECENT activity
      const topTopics = Array.from(topicCounts.entries())
        .sort((a, b) => {
          // Weight recent activity 3x more than all-time
          const scoreA = (a[1].recentCount * 3) + a[1].count;
          const scoreB = (b[1].recentCount * 3) + b[1].count;
          return scoreB - scoreA;
        })
        .slice(0, 10)
        .map(([name]) => name);

      console.log(`🎯 Top topics (recent-weighted): ${topTopics.slice(0, 5).join(', ')}`);

      const similarTopics = await this.findSimilarTopics(topTopics, Math.floor(limit * 0.3));

      similarTopics.forEach(topic => {
        // Only recommend topics user doesn't already have in starred repos
        if (!topicCounts.has(topic.name)) {
          const basedOnTopic = topTopics[0]!;
          const topicData = topicCounts.get(basedOnTopic)!;
          const isRecentlyActive = topicData.recentCount > 0;

          recommendations.push({
            entityType: 'topic',
            entityId: topic.name,
            entityName: topic.displayName,
            score: topic.score * (isRecentlyActive ? 2.0 : 1.5), // Boost if based on recent activity
            reason: isRecentlyActive
              ? `You recently starred ${topicData.recentCount} ${basedOnTopic} repos`
              : `Based on your interest in ${basedOnTopic} (${topicData.count} repos)`,
            metadata: {
              method: 'content-based',
              basedOn: [basedOnTopic],
              isRecent: isRecentlyActive,
            },
          });
        }
      });

      // 2. Repository recommendations: Prioritize topics from recent activity
      const repoRecommendations = await this.getRepositoryRecommendations(
        topTopics,
        starredRepoGitHubIds,
        topicCounts,
        Math.floor(limit * 0.5) // Increase repo recommendations to 50%
      );

      repoRecommendations.forEach(repo => {
        recommendations.push(repo);
      });

      // 3. Minimal trending topics (only 20%)
      const trendingTopics = await this.getTrendingUnfollowedTopics(
        Array.from(topicCounts.keys()),
        Math.floor(limit * 0.2)
      );

      trendingTopics.forEach(topic => {
        const exists = recommendations.find(r => r.entityId === topic.entityId);
        if (!exists && !topicCounts.has(topic.entityId)) {
          recommendations.push(topic);
        }
      });

      // Sort by score and limit
      const finalRecommendations = recommendations
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      // Save recommendations to database
      await this.saveRecommendations(userId, finalRecommendations);

      console.log(`✅ Generated ${finalRecommendations.length} recommendations (${finalRecommendations.filter(r => r.entityType === 'repository').length} repos, ${finalRecommendations.filter(r => r.entityType === 'topic').length} topics)`);
      return finalRecommendations;
    } catch (error) {
      console.error('❌ Error generating recommendations:', error);
      return await this.getFallbackRecommendations(limit);
    }
  }

  /**
   * Find topics similar to the ones the user follows
   */
  private async findSimilarTopics(followedTopics: string[], limit: number): Promise<Array<{ name: string; displayName: string; score: number }>> {
    try {
      const similar: Array<{ name: string; displayName: string; score: number }> = [];

      // For each followed topic, find repos with that topic and extract other topics
      for (const topicName of followedTopics.slice(0, 3)) { // Limit to top 3 to avoid too many API calls
        try {
          const searchResult = await githubService.searchRepos(`topic:${topicName}`, { limit: 10, sort: 'stars' });

          // Extract topics from these repos
          const topicCounts = new Map<string, number>();
          searchResult.items.forEach(repo => {
            repo.repositoryTopics?.nodes?.forEach(node => {
              const topic = node.topic.name;
              if (!followedTopics.includes(topic)) {
                topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
              }
            });
          });

          // Add to similar topics
          topicCounts.forEach((count, topic) => {
            const existing = similar.find(t => t.name === topic);
            if (existing) {
              existing.score += count;
            } else {
              similar.push({
                name: topic,
                displayName: topic.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
                score: count,
              });
            }
          });
        } catch (error) {
          console.error(`Error finding similar topics for ${topicName}:`, error);
        }
      }

      return similar.sort((a, b) => b.score - a.score).slice(0, limit);
    } catch (error) {
      console.error('Error in findSimilarTopics:', error);
      return [];
    }
  }

  /**
   * Collaborative filtering: Find topics liked by users with similar preferences
   */
  private async getCollaborativeTopics(userId: string, followedTopics: string[], limit: number): Promise<RecommendationResult[]> {
    try {
      // Find users who follow similar topics
      const similarUsers = await db.topicPreference.groupBy({
        by: ['userId'],
        where: {
          userId: { not: userId },
          topic: { name: { in: followedTopics } },
        },
        _count: { userId: true },
        orderBy: { _count: { userId: 'desc' } },
        take: 20,
      });

      if (similarUsers.length === 0) return [];

      const similarUserIds = similarUsers.map(u => u.userId);

      // Find topics these similar users follow that the current user doesn't
      const theirPreferences = await db.topicPreference.findMany({
        where: {
          userId: { in: similarUserIds },
          topic: { name: { notIn: followedTopics } },
        },
        include: { topic: true },
      });

      // Calculate scores
      const topicScores = new Map<string, { topic: any; score: number }>();
      theirPreferences.forEach(pref => {
        const current = topicScores.get(pref.topic.name) || { topic: pref.topic, score: 0 };
        current.score += pref.weight;
        topicScores.set(pref.topic.name, current);
      });

      return Array.from(topicScores.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => ({
          entityType: 'topic' as const,
          entityId: item.topic.name,
          entityName: item.topic.displayName,
          score: item.score,
          reason: 'Users with similar interests follow this',
          metadata: { method: 'collaborative-filtering' },
        }));
    } catch (error) {
      console.error('Error in getCollaborativeTopics:', error);
      return [];
    }
  }

  /**
   * Get repository recommendations from topics user likes but hasn't starred
   * ENHANCED: Uses recency data to provide better explanations
   */
  private async getRepositoryRecommendations(
    topTopics: string[],
    starredRepoGitHubIds: Set<string>,
    topicCounts: Map<string, { count: number; recentCount: number; repos: string[] }>,
    limit: number
  ): Promise<RecommendationResult[]> {
    try {
      const recommendations: RecommendationResult[] = [];

      // Find repos in user's favorite topics that they haven't starred
      for (const topicName of topTopics.slice(0, 5)) { // Check more topics
        try {
          const topicData = topicCounts.get(topicName);
          const isRecentlyActive = topicData && topicData.recentCount > 0;

          // If the starred set is large, fetch more and filter in memory
          const repos = await db.repository.findMany({
            where: {
              topics: {
                contains: topicName,
              },
              stargazerCount: { gte: 100 }, // Minimum quality threshold
            },
            orderBy: [
              { trendingScore: 'desc' },
              { stargazerCount: 'desc' },
            ],
            take: starredRepoGitHubIds.size > 500 ? 20 : 5,
          });

          // Filter out already starred repos in memory
          const filteredRepos = repos
            .filter(repo => !starredRepoGitHubIds.has(repo.githubId))
            .slice(0, 3);

          filteredRepos.forEach(repo => {
            // Boost score if topic is recently active
            const baseScore = (repo.trendingScore * 2) + (repo.stargazerCount / 1000);
            const finalScore = isRecentlyActive ? baseScore * 1.5 : baseScore;

            recommendations.push({
              entityType: 'repository',
              entityId: repo.nameWithOwner,
              entityName: repo.nameWithOwner,
              score: finalScore,
              reason: isRecentlyActive
                ? `Matches your recent ${topicName} interest • ${repo.stargazerCount.toLocaleString()} ⭐`
                : `Popular in ${topicName} • ${repo.stargazerCount.toLocaleString()} ⭐`,
              metadata: {
                method: 'content-based',
                basedOn: [topicName],
                stars: repo.stargazerCount,
                topics: repo.topics ? JSON.parse(repo.topics) : [],
                description: repo.description,
                language: repo.primaryLanguage,
                isRecentMatch: isRecentlyActive,
              },
            });
          });
        } catch (error) {
          console.log(`Error finding repos for topic ${topicName}:`, error);
        }
      }

      return recommendations.slice(0, limit);
    } catch (error) {
      console.error('Error in getRepositoryRecommendations:', error);
      return [];
    }
  }

  /**
   * Get trending topics that the user hasn't followed
   */
  private async getTrendingUnfollowedTopics(followedTopics: string[], limit: number): Promise<RecommendationResult[]> {
    try {
      // Fetch more trending topics than needed, then filter in memory
      // This avoids SQLite's parameter limit issue with large notIn arrays
      // Cap the fetch at a reasonable amount (e.g., 200 max)
      const fetchLimit = Math.min(limit * 10, 200);

      const trending = await db.topic.findMany({
        where: {
          trendingScore: { gt: 0 },
        },
        orderBy: { trendingScore: 'desc' },
        take: fetchLimit,
      });

      // Filter out topics user already follows in memory
      const followedSet = new Set(followedTopics);
      const filtered = trending
        .filter(topic => !followedSet.has(topic.name))
        .slice(0, limit);

      return filtered.map(topic => ({
        entityType: 'topic' as const,
        entityId: topic.name,
        entityName: topic.displayName,
        score: topic.trendingScore * 0.5, // Lower weight for trending
        reason: `Trending in the community - ${topic.repoCount.toLocaleString()} repositories`,
        metadata: { method: 'trending', repoCount: topic.repoCount },
      }));
    } catch (error) {
      console.error('Error in getTrendingUnfollowedTopics:', error);
      return [];
    }
  }

  /**
   * Fallback recommendations when user has no preferences (mix of topics and repos)
   */
  private async getFallbackRecommendations(limit: number): Promise<RecommendationResult[]> {
    try {
      const recommendations: RecommendationResult[] = [];

      // Get trending topics
      const trendingTopics = await db.topic.findMany({
        orderBy: { trendingScore: 'desc' },
        take: Math.floor(limit * 0.6),
      });

      trendingTopics.forEach(topic => {
        recommendations.push({
          entityType: 'topic' as const,
          entityId: topic.name,
          entityName: topic.displayName,
          score: topic.trendingScore,
          reason: `Trending topic - ${topic.repoCount.toLocaleString()} repositories`,
          metadata: { method: 'fallback', repoCount: topic.repoCount },
        });
      });

      // Get trending repos
      const trendingRepos = await db.repository.findMany({
        where: {
          stargazerCount: { gte: 1000 },
        },
        orderBy: [
          { trendingScore: 'desc' },
          { stargazerCount: 'desc' },
        ],
        take: Math.floor(limit * 0.4),
      });

      trendingRepos.forEach(repo => {
        recommendations.push({
          entityType: 'repository' as const,
          entityId: repo.nameWithOwner,
          entityName: repo.nameWithOwner,
          score: repo.trendingScore,
          reason: `Trending repository - ${repo.stargazerCount.toLocaleString()} stars`,
          metadata: {
            method: 'fallback',
            stars: repo.stargazerCount,
            description: repo.description,
            language: repo.primaryLanguage,
          },
        });
      });

      return recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
    } catch (error) {
      console.error('Error in getFallbackRecommendations:', error);
      return [];
    }
  }

  /**
   * Save recommendations to database
   */
  private async saveRecommendations(userId: string, recommendations: RecommendationResult[]): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 6); // Expire in 6 hours

      // Delete old recommendations
      await db.userRecommendation.deleteMany({
        where: { userId },
      });

      // Create new recommendations
      await db.userRecommendation.createMany({
        data: recommendations.map(rec => ({
          userId,
          entityType: rec.entityType,
          entityId: rec.entityId,
          entityName: rec.entityName,
          score: rec.score,
          reason: rec.reason,
          metadata: rec.metadata ? JSON.stringify(rec.metadata) : null,
          expiresAt,
        })),
      });

      console.log(`✅ Saved ${recommendations.length} recommendations for user ${userId}`);
    } catch (error) {
      console.error('❌ Error saving recommendations:', error);
    }
  }

  /**
   * Get cached recommendations for a user
   */
  async getCachedRecommendations(userId: string, entityType?: 'topic' | 'repository'): Promise<RecommendationResult[]> {
    try {
      const where: any = {
        userId,
        expiresAt: { gt: new Date() },
      };

      if (entityType) {
        where.entityType = entityType;
      }

      const cached = await db.userRecommendation.findMany({
        where,
        orderBy: { score: 'desc' },
      });

      return cached.map(rec => ({
        entityType: rec.entityType as 'topic' | 'repository',
        entityId: rec.entityId,
        entityName: rec.entityName,
        score: rec.score,
        reason: rec.reason || 'Recommended for you',
        metadata: rec.metadata ? JSON.parse(rec.metadata) : undefined,
      }));
    } catch (error) {
      console.error('❌ Error fetching cached recommendations:', error);
      return [];
    }
  }
}

export const enhancedRecommendationService = new EnhancedRecommendationService();
