/**
 * Script to sync all repository topics to TopicRepository table
 * Run this once to populate the join table from existing data
 */

import { TopicSyncService } from "../services/topic-sync";

async function main() {
  console.log("🚀 Starting topic sync script...");

  try {
    const result = await TopicSyncService.syncAllTopics();

    console.log("\n✅ Sync complete!");
    console.log(`   Topics created: ${result.topicsCreated}`);
    console.log(`   Relations created: ${result.relationsCreated}`);

    process.exit(0);
  } catch (error) {
    console.error("❌ Sync failed:", error);
    process.exit(1);
  }
}

main();
