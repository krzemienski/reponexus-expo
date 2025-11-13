/**
 * Recommendations Routes
 * Endpoints for personalized recommendations and activity tracking
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { AppType } from "../types";
import { enhancedRecommendationService } from "../services/enhanced-recommendations";
import { activityService } from "../services/activity";

export const recommendationsRouter = new Hono<AppType>();

/**
 * GET /api/recommendations/topics
 * Get personalized topic recommendations for the current user
 */
recommendationsRouter.get(
  "/topics",
  zValidator(
    "query",
    z.object({
      limit: z.string().optional().default("20"),
      regenerate: z.enum(["true", "false"]).optional().default("false"),
    })
  ),
  async (c) => {
    const currentUser = c.get("user");
    if (!currentUser) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { limit, regenerate } = c.req.valid("query");
    const limitNum = parseInt(limit, 10);

    try {
      console.log(`🎯 Fetching topic recommendations for user ${currentUser.id}`);

      // Check if regeneration is requested
      if (regenerate === "true") {
        const recommendations = await enhancedRecommendationService.generateTopicRecommendations(
          currentUser.id,
          limitNum
        );
        return c.json({ recommendations, cached: false });
      }

      // Try to get cached recommendations
      const cached = await enhancedRecommendationService.getCachedRecommendations(
        currentUser.id,
        "topic"
      );

      if (cached.length > 0) {
        console.log(`✅ Returning ${cached.length} cached recommendations`);
        return c.json({ recommendations: cached, cached: true });
      }

      // Generate new recommendations
      const recommendations = await enhancedRecommendationService.generateTopicRecommendations(
        currentUser.id,
        limitNum
      );

      return c.json({ recommendations, cached: false });
    } catch (error) {
      console.error("❌ Error fetching recommendations:", error);
      return c.json(
        {
          error: "Failed to fetch recommendations",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);

/**
 * POST /api/recommendations/track-activity
 * Track user activity for recommendations
 */
recommendationsRouter.post(
  "/track-activity",
  zValidator(
    "json",
    z.object({
      activityType: z.enum([
        "view_topic",
        "follow_topic",
        "unfollow_topic",
        "view_repo",
        "star_repo",
        "unstar_repo",
        "browse_code",
        "search_topic",
        "search_repo",
      ]),
      entityType: z.enum(["topic", "repository"]),
      entityId: z.string(),
      entityName: z.string().optional(),
      metadata: z.record(z.string(), z.any()).optional(),
    })
  ),
  async (c) => {
    const currentUser = c.get("user");
    if (!currentUser) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const body = c.req.valid("json");

    try {
      await activityService.trackActivity({
        userId: currentUser.id,
        ...body,
      });

      return c.json({ success: true });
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
  }
);

/**
 * GET /api/recommendations/activity-stats
 * Get activity stats for the current user
 */
recommendationsRouter.get("/activity-stats", async (c) => {
  const currentUser = c.get("user");
  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const stats = await activityService.getUserActivityStats(currentUser.id);
    return c.json(stats);
  } catch (error) {
    console.error("❌ Error fetching activity stats:", error);
    return c.json(
      {
        error: "Failed to fetch activity stats",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    );
  }
});

/**
 * GET /api/recommendations/popular
 * Get popular entities based on user activity
 */
recommendationsRouter.get(
  "/popular",
  zValidator(
    "query",
    z.object({
      entityType: z.enum(["topic", "repository"]),
      timeframe: z.enum(["day", "week", "month"]).optional().default("week"),
      limit: z.string().optional().default("20"),
    })
  ),
  async (c) => {
    const { entityType, timeframe, limit } = c.req.valid("query");
    const limitNum = parseInt(limit, 10);

    try {
      const popular = await activityService.getPopularEntities({
        entityType,
        timeframe,
        limit: limitNum,
      });

      return c.json({ popular });
    } catch (error) {
      console.error("❌ Error fetching popular entities:", error);
      return c.json(
        {
          error: "Failed to fetch popular entities",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
);
