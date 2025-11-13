/**
 * Topic Recommendation Service
 * Provides intelligent topic recommendations based on user's followed topics
 */

import { githubService } from "./github";
import { sanitizeTopicName } from "../utils/sanitize";

interface TopicRecommendation {
  name: string;
  displayName: string;
  description: string | null;
  repoCount: number;
  score: number;
  reason: string;
  relatedTo: string[]; // Topics this is related to
}

interface TopicStats {
  name: string;
  coOccurringTopics: Map<string, number>; // Topic -> co-occurrence count
  repositories: string[]; // Repo names with this topic
}

export class RecommendationService {
  /**
   * Get recommended topics for a user based on their followed topics
   */
  async getRecommendedTopics(options: {
    followedTopicNames: string[];
    limit?: number;
    timeWeighting?: boolean; // Weight recent follows higher
  }): Promise<TopicRecommendation[]> {
    const { followedTopicNames, limit = 10, timeWeighting = true } = options;

    if (followedTopicNames.length === 0) {
      // Return popular general topics if user hasn't followed anything yet
      return this.getPopularTopics();
    }

    console.log(`🎯 Generating recommendations for ${followedTopicNames.length} followed topics`);

    // Step 1: Gather data about followed topics
    const topicStats = await this.analyzeFollowedTopics(followedTopicNames);

    // Step 2: Build candidate recommendations from multiple sources
    const candidates = new Map<string, TopicRecommendation>();

    // Source 1: Co-occurring topics (topics that appear in the same repositories)
    await this.addCoOccurringTopics(candidates, topicStats, followedTopicNames);

    // Source 2: Related topics from GitHub's topic API
    await this.addRelatedTopicsFromGitHub(candidates, followedTopicNames);

    // Source 3: Trending topics in similar categories
    await this.addTrendingRelatedTopics(candidates, followedTopicNames);

    // Step 3: Score and rank recommendations
    const recommendations = await this.scoreAndRankRecommendations(
      Array.from(candidates.values()),
      followedTopicNames,
      timeWeighting
    );

    // Step 4: Filter out already followed topics and return top N
    const filtered = recommendations.filter(
      (rec) => !followedTopicNames.includes(rec.name)
    );

    console.log(`✅ Generated ${filtered.length} recommendations (returning top ${limit})`);
    return filtered.slice(0, limit);
  }

  /**
   * Analyze followed topics to understand co-occurrence patterns
   */
  private async analyzeFollowedTopics(
    topicNames: string[]
  ): Promise<Map<string, TopicStats>> {
    const statsMap = new Map<string, TopicStats>();

    // Analyze repositories for each followed topic
    for (const topicName of topicNames) {
      try {
        const searchResults = await githubService.searchRepos(`topic:${topicName}`, {
          sort: "stars",
          limit: 20, // Analyze top 20 repos per topic
        });

        const stats: TopicStats = {
          name: topicName,
          coOccurringTopics: new Map(),
          repositories: [],
        };

        // Extract all topics from these repositories
        for (const repo of searchResults.items) {
          stats.repositories.push(repo.nameWithOwner);

          // Count co-occurring topics
          const repoTopics = repo.repositoryTopics.nodes.map((n) => n.topic.name);
          for (const coTopic of repoTopics) {
            if (coTopic !== topicName) {
              const currentCount = stats.coOccurringTopics.get(coTopic) || 0;
              stats.coOccurringTopics.set(coTopic, currentCount + 1);
            }
          }
        }

        statsMap.set(topicName, stats);
      } catch (error) {
        console.error(`Error analyzing topic ${topicName}:`, error);
      }
    }

    return statsMap;
  }

  /**
   * Add co-occurring topics as candidates
   */
  private async addCoOccurringTopics(
    candidates: Map<string, TopicRecommendation>,
    topicStats: Map<string, TopicStats>,
    followedTopics: string[]
  ): Promise<void> {
    // Aggregate all co-occurring topics across followed topics
    const coOccurrenceScores = new Map<string, { count: number; relatedTo: Set<string> }>();

    for (const [topicName, stats] of topicStats.entries()) {
      for (const [coTopic, count] of stats.coOccurringTopics.entries()) {
        const existing = coOccurrenceScores.get(coTopic) || {
          count: 0,
          relatedTo: new Set<string>(),
        };
        existing.count += count;
        existing.relatedTo.add(topicName);
        coOccurrenceScores.set(coTopic, existing);
      }
    }

    // Convert to recommendations
    for (const [topicName, data] of coOccurrenceScores.entries()) {
      // Skip if already in candidates or followed
      if (candidates.has(topicName) || followedTopics.includes(topicName)) {
        continue;
      }

      // Only include if co-occurs with multiple followed topics (higher confidence)
      if (data.relatedTo.size >= 2 || data.count >= 5) {
        const relatedTopicsStr = Array.from(data.relatedTo)
          .slice(0, 3)
          .map((t) => this.formatTopicName(t))
          .join(", ");

        candidates.set(topicName, {
          name: topicName,
          displayName: this.formatTopicName(topicName),
          description: null,
          repoCount: 0,
          score: data.count * data.relatedTo.size, // Initial score
          reason: `Often used with ${relatedTopicsStr}`,
          relatedTo: Array.from(data.relatedTo),
        });
      }
    }
  }

  /**
   * Add related topics from GitHub's topic search
   */
  private async addRelatedTopicsFromGitHub(
    candidates: Map<string, TopicRecommendation>,
    followedTopics: string[]
  ): Promise<void> {
    // For each followed topic, search for repos with that topic and extract other topics
    for (const topicName of followedTopics.slice(0, 5)) {
      // Limit to avoid rate limits
      try {
        const searchResults = await githubService.searchRepos(`topic:${topicName}`, {
          sort: "stars",
          limit: 10,
        });

        // Extract all unique topics from top repos
        const topicsFound = new Set<string>();
        for (const repo of searchResults.items) {
          repo.repositoryTopics.nodes.forEach((n) => topicsFound.add(n.topic.name));
        }

        // Add as candidates if not already present
        for (const foundTopic of topicsFound) {
          if (
            !candidates.has(foundTopic) &&
            !followedTopics.includes(foundTopic) &&
            foundTopic !== topicName
          ) {
            candidates.set(foundTopic, {
              name: foundTopic,
              displayName: this.formatTopicName(foundTopic),
              description: null,
              repoCount: 0,
              score: 5, // Base score for GitHub-related topics
              reason: `Related to ${this.formatTopicName(topicName)}`,
              relatedTo: [topicName],
            });
          }
        }
      } catch (error) {
        console.error(`Error fetching related topics for ${topicName}:`, error);
      }
    }
  }

  /**
   * Add trending topics in related categories
   */
  private async addTrendingRelatedTopics(
    candidates: Map<string, TopicRecommendation>,
    followedTopics: string[]
  ): Promise<void> {
    // Extract keywords from followed topics to identify categories
    const keywords = this.extractKeywords(followedTopics);

    // Search for trending repos with these keywords
    for (const keyword of keywords.slice(0, 3)) {
      try {
        const searchResults = await githubService.searchRepos(keyword, {
          sort: "stars",
          limit: 10,
        });

        for (const repo of searchResults.items) {
          for (const topicNode of repo.repositoryTopics.nodes) {
            const topicName = topicNode.topic.name;

            if (!candidates.has(topicName) && !followedTopics.includes(topicName)) {
              candidates.set(topicName, {
                name: topicName,
                displayName: this.formatTopicName(topicName),
                description: null,
                repoCount: 0,
                score: 3, // Lower base score for trending topics
                reason: `Trending in ${keyword}`,
                relatedTo: [],
              });
            }
          }
        }
      } catch (error) {
        console.error(`Error fetching trending topics for keyword ${keyword}:`, error);
      }
    }
  }

  /**
   * Score and rank recommendations using multiple factors
   */
  private async scoreAndRankRecommendations(
    candidates: TopicRecommendation[],
    followedTopics: string[],
    timeWeighting: boolean
  ): Promise<TopicRecommendation[]> {
    const scored: TopicRecommendation[] = [];

    for (const candidate of candidates) {
      let finalScore = candidate.score;

      // Factor 1: Number of related followed topics (higher = better)
      const relatedCount = candidate.relatedTo.length;
      finalScore += relatedCount * 10;

      // Factor 2: Semantic similarity (simple keyword matching)
      const similarity = this.calculateSemanticSimilarity(candidate.name, followedTopics);
      finalScore += similarity * 5;

      // Factor 3: Recency boost (if timeWeighting enabled)
      if (timeWeighting && candidate.relatedTo.length > 0) {
        // Assume last followed topics are more important
        const hasRecentRelation = candidate.relatedTo.some((rt) =>
          followedTopics.slice(-3).includes(rt)
        );
        if (hasRecentRelation) {
          finalScore *= 1.5; // 50% boost for recent relations
        }
      }

      // Factor 4: Popularity boost (fetch repo count from GitHub)
      try {
        const searchResults = await githubService.searchRepos(`topic:${candidate.name}`, {
          limit: 1,
        });
        candidate.repoCount = searchResults.totalCount;

        // Logarithmic scaling for popularity
        if (candidate.repoCount > 0) {
          finalScore += Math.log10(candidate.repoCount) * 2;
        }
      } catch (error) {
        // Ignore errors, keep base score
      }

      candidate.score = Math.round(finalScore * 100) / 100;
      scored.push(candidate);
    }

    // Sort by score (highest first)
    return scored.sort((a, b) => b.score - a.score);
  }

  /**
   * Calculate semantic similarity between a candidate topic and followed topics
   */
  private calculateSemanticSimilarity(candidateTopic: string, followedTopics: string[]): number {
    let similarity = 0;

    // Extract words from candidate topic
    const candidateWords = candidateTopic.split("-").filter((w) => w.length > 2);

    for (const followedTopic of followedTopics) {
      const followedWords = followedTopic.split("-").filter((w) => w.length > 2);

      // Check for word overlap
      for (const word of candidateWords) {
        if (followedWords.includes(word)) {
          similarity += 1;
        }
        // Check for partial matches (e.g., "react" in "react-native")
        for (const followedWord of followedWords) {
          if (word.includes(followedWord) || followedWord.includes(word)) {
            similarity += 0.5;
          }
        }
      }
    }

    return similarity;
  }

  /**
   * Extract keywords from followed topics for category detection
   */
  private extractKeywords(topics: string[]): string[] {
    const keywords = new Set<string>();

    for (const topic of topics) {
      // Split by dash and add meaningful words (length > 2)
      const words = topic.split("-").filter((w) => w.length > 2);
      words.forEach((w) => keywords.add(w));
    }

    // Return most common keywords
    return Array.from(keywords).slice(0, 5);
  }

  /**
   * Get popular topics when user has no followed topics yet
   */
  private async getPopularTopics(): Promise<TopicRecommendation[]> {
    const popularTopics = [
      "javascript",
      "typescript",
      "react",
      "python",
      "machine-learning",
      "nodejs",
      "docker",
      "kubernetes",
      "artificial-intelligence",
      "deep-learning",
    ];

    return popularTopics.map((name) => ({
      name,
      displayName: this.formatTopicName(name),
      description: null,
      repoCount: 0,
      score: 10,
      reason: "Popular topic to explore",
      relatedTo: [],
    }));
  }

  /**
   * Format topic name for display
   */
  private formatTopicName(name: string): string {
    return name
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }
}

export const recommendationService = new RecommendationService();
