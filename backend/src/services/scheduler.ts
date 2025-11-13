/**
 * Scheduler Service
 * Runs periodic tasks like updating trending scores every hour
 */

import { githubTrendingService } from './github-trending';

export class SchedulerService {
  private intervals: NodeJS.Timeout[] = [];

  /**
   * Start all scheduled tasks
   */
  start() {
    console.log('⏰ Starting scheduler service...');

    // Update trending scores every hour
    this.scheduleHourlyTrendingUpdate();

    // Skip initial update to avoid hitting rate limits on startup
    // The first update will run at the next hour mark
    console.log('📊 Initial trending update skipped - will run at next hour mark');

    console.log('✅ Scheduler service started');
  }

  /**
   * Stop all scheduled tasks
   */
  stop() {
    console.log('⏹️  Stopping scheduler service...');
    this.intervals.forEach(interval => clearInterval(interval));
    this.intervals = [];
    console.log('✅ Scheduler service stopped');
  }

  /**
   * Schedule trending score updates every hour
   */
  private scheduleHourlyTrendingUpdate() {
    // Run every hour (3600000 milliseconds)
    const interval = setInterval(() => {
      console.log('⏰ Hourly trending update triggered');
      this.updateTrendingScores();
    }, 60 * 60 * 1000); // 1 hour

    this.intervals.push(interval);
    console.log('📅 Scheduled hourly trending score updates');
  }

  /**
   * Update all trending scores
   */
  private async updateTrendingScores() {
    try {
      console.log('🔄 Starting trending score update...');
      const startTime = Date.now();

      const updated = await githubTrendingService.updateAllTopicTrendingScores();

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`✅ Trending score update complete: ${updated} topics updated in ${duration}s`);

      // Get last update info
      const info = await githubTrendingService.getLastUpdateInfo();
      if (info && info.lastUpdate) {
        console.log(`📊 Last update: ${info.lastUpdate.toISOString()}, Topics: ${info.topicsUpdated}`);
      }
    } catch (error) {
      console.error('❌ Error updating trending scores:', error);
    }
  }

  /**
   * Manually trigger trending update (for testing)
   */
  async triggerManualUpdate() {
    console.log('🔧 Manual trending update triggered');
    await this.updateTrendingScores();
  }
}

export const scheduler = new SchedulerService();
