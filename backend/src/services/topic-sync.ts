/**
 * Topic Sync Service
 * Syncs repository topics from JSON storage to TopicRepository join table
 */

import { db } from "../db";

export class TopicSyncService {
  /**
   * Sync all repository topics to TopicRepository table
   * This creates Topic records and links them to repositories
   */
  static async syncAllTopics(): Promise<{
    topicsCreated: number;
    relationsCreated: number;
  }> {
    console.log("🔄 Starting topic sync...");

    // Get all repositories with topics
    const repos = await db.repository.findMany({
      where: {
        topics: {
          not: null,
        },
      },
      select: {
        id: true,
        githubId: true,
        nameWithOwner: true,
        topics: true,
      },
    });

    console.log(`📦 Found ${repos.length} repositories with topics`);

    let topicsCreated = 0;
    let relationsCreated = 0;
    const topicMap = new Map<string, string>(); // name -> topicId

    for (const repo of repos) {
      if (!repo.topics) continue;

      let topicNames: string[] = [];
      try {
        topicNames = JSON.parse(repo.topics);
      } catch (error) {
        console.error(`⚠️  Failed to parse topics for ${repo.nameWithOwner}:`, error);
        continue;
      }

      for (const topicName of topicNames) {
        if (!topicName || typeof topicName !== "string") continue;

        // Get or create topic
        let topicId = topicMap.get(topicName);

        if (!topicId) {
          // Check if topic exists
          let topic = await db.topic.findUnique({
            where: { name: topicName },
          });

          if (!topic) {
            // Create new topic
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
            topicsCreated++;
            console.log(`✅ Created topic: ${topicName}`);
          }

          topicId = topic.id;
          topicMap.set(topicName, topicId);
        }

        // Create TopicRepository relation if it doesn't exist
        try {
          await db.topicRepository.create({
            data: {
              id: `tr_${topicId}_${repo.id}_${Date.now()}`,
              topicId,
              repositoryId: repo.id,
            },
          });
          relationsCreated++;
        } catch (error: any) {
          // Ignore unique constraint errors (relation already exists)
          if (!error?.message?.includes("Unique constraint")) {
            console.error(`⚠️  Failed to create relation for ${repo.nameWithOwner} -> ${topicName}:`, error);
          }
        }
      }
    }

    // Update topic repo counts
    console.log("📊 Updating topic repo counts...");
    const topics = await db.topic.findMany({
      include: {
        _count: {
          select: {
            repositories: true,
          },
        },
      },
    });

    for (const topic of topics) {
      await db.topic.update({
        where: { id: topic.id },
        data: {
          repoCount: topic._count.repositories,
        },
      });
    }

    console.log(`✅ Topic sync complete: ${topicsCreated} topics created, ${relationsCreated} relations created`);

    return {
      topicsCreated,
      relationsCreated,
    };
  }

  /**
   * Sync topics for a specific repository
   * Used when syncing or updating a single repository
   */
  static async syncRepositoryTopics(repositoryId: string, topicNames: string[]): Promise<void> {
    // Remove old relations
    await db.topicRepository.deleteMany({
      where: { repositoryId },
    });

    // Create new relations
    for (const topicName of topicNames) {
      if (!topicName || typeof topicName !== "string") continue;

      // Get or create topic
      let topic = await db.topic.findUnique({
        where: { name: topicName },
      });

      if (!topic) {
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

      // Create relation
      try {
        await db.topicRepository.create({
          data: {
            id: `tr_${topic.id}_${repositoryId}_${Date.now()}`,
            topicId: topic.id,
            repositoryId,
          },
        });
      } catch (error: any) {
        // Ignore unique constraint errors
        if (!error?.message?.includes("Unique constraint")) {
          console.error(`⚠️  Failed to create topic relation:`, error);
        }
      }
    }

    // Update topic repo counts
    const affectedTopics = await db.topic.findMany({
      where: {
        name: {
          in: topicNames,
        },
      },
      include: {
        _count: {
          select: {
            repositories: true,
          },
        },
      },
    });

    for (const topic of affectedTopics) {
      await db.topic.update({
        where: { id: topic.id },
        data: {
          repoCount: topic._count.repositories,
        },
      });
    }
  }
}
