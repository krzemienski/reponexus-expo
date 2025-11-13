/**
 * Hook for tracking user activities
 * Tracks when users view topics, repositories, etc.
 */

import { useCallback } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/useSession";

type ActivityType = "view_topic" | "view_repo" | "follow_topic" | "star_repo" | "browse_code";
type EntityType = "topic" | "repository";

interface TrackActivityParams {
  activityType: ActivityType;
  entityType: EntityType;
  entityId: string;
  entityName?: string;
  metadata?: Record<string, any>;
}

export function useActivityTracker() {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;

  const trackActivity = useCallback(
    async (params: TrackActivityParams) => {
      // Only track if user is authenticated
      if (!isAuthenticated) {
        console.log("[ActivityTracker] Skipping tracking - user not authenticated");
        return;
      }

      try {
        await api.post("/api/user/track-activity", params);
        console.log(`[ActivityTracker] Tracked: ${params.activityType} ${params.entityType} ${params.entityId}`);
      } catch (error) {
        console.error("[ActivityTracker] Failed to track activity:", error);
        // Silently fail - don't disrupt user experience
      }
    },
    [isAuthenticated]
  );

  const trackTopicView = useCallback(
    (topicName: string) => {
      trackActivity({
        activityType: "view_topic",
        entityType: "topic",
        entityId: topicName,
        entityName: topicName,
      });
    },
    [trackActivity]
  );

  const trackRepoView = useCallback(
    (repoId: string, repoName: string) => {
      trackActivity({
        activityType: "view_repo",
        entityType: "repository",
        entityId: repoId,
        entityName: repoName,
      });
    },
    [trackActivity]
  );

  return {
    trackActivity,
    trackTopicView,
    trackRepoView,
  };
}
