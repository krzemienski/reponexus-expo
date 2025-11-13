/**
 * Activity Tracking Service
 * Tracks user interactions for recommendation algorithms
 */

import { db } from "../db";

interface TrackActivityParams {
  userId: string;
  activityType: 'view_topic' | 'follow_topic' | 'unfollow_topic' | 'view_repo' | 'star_repo' | 'unstar_repo' | 'browse_code' | 'search_topic' | 'search_repo';
  entityType: 'topic' | 'repository';
  entityId: string;
  entityName?: string;
  metadata?: Record<string, any>;
}

export class ActivityService {
  /**
   * Track a user activity
   */
  async trackActivity(params: TrackActivityParams): Promise<void> {
    try {
      await db.userActivity.create({
        data: {
          userId: params.userId,
          activityType: params.activityType,
          entityType: params.entityType,
          entityId: params.entityId,
          entityName: params.entityName,
          metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        },
      });

      // Update topic preferences for topic-related activities
      if (params.entityType === 'topic') {
        await this.updateTopicPreference({
          userId: params.userId,
          topicId: params.entityId,
          activityType: params.activityType,
        });
      }

      console.log(`✅ Tracked activity: ${params.activityType} for ${params.entityType} ${params.entityId}`);
    } catch (error) {
      console.error('❌ Error tracking activity:', error);
    }
  }

  /**
   * Update topic preference weight based on activity
   */
  private async updateTopicPreference(params: {
    userId: string;
    topicId: string;
    activityType: string;
  }): Promise<void> {
    try {
      // Ensure topic exists in database
      let topic = await db.topic.findUnique({
        where: { name: params.topicId },
      });

      if (!topic) {
        // Create topic if it doesn't exist
        topic = await db.topic.create({
          data: {
            name: params.topicId,
            displayName: params.topicId
              .split('-')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
              .join(' '),
          },
        });
      }

      // Weight factors for different activities
      const weightChanges: Record<string, number> = {
        view_topic: 0.1,
        follow_topic: 2.0,
        unfollow_topic: -2.0,
        search_topic: 0.3,
      };

      const weightChange = weightChanges[params.activityType] || 0;

      if (weightChange === 0) return;

      // Update or create preference
      const existing = await db.topicPreference.findUnique({
        where: {
          userId_topicId: {
            userId: params.userId,
            topicId: topic.id,
          },
        },
      });

      if (existing) {
        await db.topicPreference.update({
          where: { id: existing.id },
          data: {
            weight: Math.max(0, existing.weight + weightChange), // Don't go below 0
          },
        });
      } else if (weightChange > 0) {
        await db.topicPreference.create({
          data: {
            userId: params.userId,
            topicId: topic.id,
            weight: weightChange,
          },
        });
      }
    } catch (error) {
      console.error('❌ Error updating topic preference:', error);
    }
  }

  /**
   * Get recent activities for a user
   */
  async getUserActivities(userId: string, limit: number = 50): Promise<any[]> {
    try {
      return await db.userActivity.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });
    } catch (error) {
      console.error('❌ Error fetching user activities:', error);
      return [];
    }
  }

  /**
   * Get activity stats for a user
   */
  async getUserActivityStats(userId: string): Promise<{
    totalActivities: number;
    topicViews: number;
    topicsFollowed: number;
    reposViewed: number;
    reposStarred: number;
  }> {
    try {
      const activities = await db.userActivity.findMany({
        where: { userId },
      });

      return {
        totalActivities: activities.length,
        topicViews: activities.filter(a => a.activityType === 'view_topic').length,
        topicsFollowed: activities.filter(a => a.activityType === 'follow_topic').length,
        reposViewed: activities.filter(a => a.activityType === 'view_repo').length,
        reposStarred: activities.filter(a => a.activityType === 'star_repo').length,
      };
    } catch (error) {
      console.error('❌ Error fetching activity stats:', error);
      return {
        totalActivities: 0,
        topicViews: 0,
        topicsFollowed: 0,
        reposViewed: 0,
        reposStarred: 0,
      };
    }
  }

  /**
   * Get popular entities based on activity
   */
  async getPopularEntities(params: {
    entityType: 'topic' | 'repository';
    limit?: number;
    timeframe?: 'day' | 'week' | 'month';
  }): Promise<Array<{ entityId: string; entityName: string; count: number }>> {
    try {
      const { entityType, limit = 20, timeframe = 'week' } = params;

      const since = new Date();
      if (timeframe === 'day') since.setDate(since.getDate() - 1);
      else if (timeframe === 'week') since.setDate(since.getDate() - 7);
      else since.setMonth(since.getMonth() - 1);

      const activities = await db.userActivity.findMany({
        where: {
          entityType,
          createdAt: { gte: since },
        },
        select: {
          entityId: true,
          entityName: true,
        },
      });

      // Count occurrences
      const counts = new Map<string, { entityName: string; count: number }>();
      activities.forEach(activity => {
        const current = counts.get(activity.entityId) || { entityName: activity.entityName || activity.entityId, count: 0 };
        current.count++;
        counts.set(activity.entityId, current);
      });

      // Sort by count and return
      return Array.from(counts.entries())
        .map(([entityId, data]) => ({ entityId, ...data }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
    } catch (error) {
      console.error('❌ Error fetching popular entities:', error);
      return [];
    }
  }
}

export const activityService = new ActivityService();
