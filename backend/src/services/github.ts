/**
 * GitHub API Service
 * Handles all GitHub API interactions using the GraphQL API
 */

import { sanitizeRepository, sanitizeString, sanitizeUrl } from "../utils/sanitize";

interface GitHubRepo {
  id: string;
  nodeId: string;
  nameWithOwner: string;
  name: string;
  owner: {
    login: string;
  };
  description: string | null;
  isPrivate: boolean;
  isFork: boolean;
  isArchived: boolean;
  stargazerCount: number;
  watcherCount: number;
  forkCount: number;
  openIssuesCount: number;
  primaryLanguage: {
    name: string;
  } | null;
  languages: {
    edges: Array<{
      size: number;
      node: {
        name: string;
      };
    }>;
  };
  repositoryTopics: {
    nodes: Array<{
      topic: {
        name: string;
      };
    }>;
  };
  url: string;
  homepageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  pushedAt: string | null;
}

interface GitHubUserProfile {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
}

export class GitHubService {
  private baseUrl = "https://api.github.com";

  /**
   * Get default GitHub token from environment
   */
  private getDefaultToken(): string | undefined {
    return process.env.GITHUB_TOKEN || process.env.EXPO_PUBLIC_GITHUB_TOKEN;
  }

  /**
   * Get authenticated request headers
   */
  private getHeaders(token?: string): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "RepoNexus",
    };

    // Use provided token or fall back to environment token
    const authToken = token || this.getDefaultToken();
    if (authToken) {
      // GitHub Personal Access Tokens use "token" not "Bearer"
      headers.Authorization = `token ${authToken}`;
      console.log(`🔑 Using GitHub token: ${authToken.substring(0, 10)}...`);
    } else {
      console.warn(`⚠️  No GitHub token available!`);
    }

    return headers;
  }

  /**
   * Fetch trending repositories from GitHub
   */
  async fetchTrendingRepos(options: {
    timeframe?: "daily" | "weekly" | "monthly";
    language?: string;
    limit?: number;
    token?: string;
  }): Promise<GitHubRepo[]> {
    const { timeframe = "daily", language, limit = 30, token } = options;

    // Calculate date range
    const since = this.getSinceDate(timeframe);
    const query = this.buildTrendingQuery(since, language);

    try {
      const response = await fetch(`${this.baseUrl}/search/repositories?${query}&sort=stars&order=desc&per_page=${limit}`, {
        headers: {
          ...this.getHeaders(token),
          Accept: "application/vnd.github.mercy-preview+json", // Include topics in response
        },
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      return this.transformRestToGraphQL((data as any).items || []);
    } catch (error) {
      console.error("Error fetching trending repos:", error);
      return [];
    }
  }

  /**
   * Search repositories
   */
  async searchRepos(query: string, options: {
    language?: string;
    sort?: "stars" | "forks" | "updated";
    limit?: number;
    page?: number;
    token?: string;
  }): Promise<{ items: GitHubRepo[]; totalCount: number }> {
    const { language, sort = "stars", limit = 20, page = 1, token } = options;

    let searchQuery = query;
    if (language) {
      searchQuery += ` language:${language}`;
    }

    try {
      const headers = this.getHeaders(token);
      const hasAuth = !!headers.Authorization;
      console.log(`🔍 Searching repos: "${searchQuery}" (authenticated: ${hasAuth})`);

      const response = await fetch(
        `${this.baseUrl}/search/repositories?q=${encodeURIComponent(searchQuery)}&sort=${sort}&order=desc&per_page=${limit}&page=${page}`,
        {
          headers,
        }
      );

      if (!response.ok) {
        const rateLimitRemaining = response.headers.get('x-ratelimit-remaining');
        const rateLimitReset = response.headers.get('x-ratelimit-reset');
        const rateLimitResetDate = rateLimitReset ? new Date(parseInt(rateLimitReset) * 1000).toISOString() : 'unknown';
        console.error(`❌ GitHub API error: ${response.status} (Rate limit: ${rateLimitRemaining} remaining, resets at ${rateLimitResetDate})`);
        throw new Error(`GitHub API error: ${response.status} - Rate limit: ${rateLimitRemaining} remaining`);
      }

      const data = await response.json();
      return {
        items: this.transformRestToGraphQL((data as any).items || []),
        totalCount: (data as any).total_count || 0,
      };
    } catch (error) {
      console.error("Error searching repos:", error);
      return { items: [], totalCount: 0 };
    }
  }

  /**
   * Fetch repository details
   */
  async fetchRepoDetails(owner: string, repo: string): Promise<GitHubRepo | null> {
    try {
      const response = await fetch(`${this.baseUrl}/repos/${owner}/${repo}`, {
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      const repos = this.transformRestToGraphQL([data]);
      return repos[0] || null;
    } catch (error) {
      console.error("Error fetching repo details:", error);
      return null;
    }
  }

  /**
   * Fetch user's starred repositories (requires auth)
   * Fetches ALL starred repos using pagination
   */
  async fetchUserStarredRepos(token: string): Promise<GitHubRepo[]> {
    try {
      const allRepos: any[] = [];
      let page = 1;
      const perPage = 100; // GitHub's max per page

      console.log(`📦 [GitHub] Starting to fetch all starred repositories...`);

      while (true) {
        const response = await fetch(
          `${this.baseUrl}/user/starred?per_page=${perPage}&page=${page}`,
          {
            headers: {
              Accept: "application/vnd.github.v3+json",
              Authorization: `token ${token}`,
              "User-Agent": "RepoNexus",
            },
          }
        );

        if (!response.ok) {
          throw new Error(`GitHub API error: ${response.status}`);
        }

        const data = await response.json() as any[];

        if (data.length === 0) {
          // No more repos to fetch
          break;
        }

        allRepos.push(...data);
        console.log(`📦 [GitHub] Fetched page ${page}: ${data.length} repos (total so far: ${allRepos.length})`);

        // If we got fewer than perPage results, we're done
        if (data.length < perPage) {
          break;
        }

        page++;

        // Add a small delay to avoid rate limiting (optional but good practice)
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      console.log(`✅ [GitHub] Finished fetching all ${allRepos.length} starred repositories`);
      return this.transformRestToGraphQL(allRepos);
    } catch (error) {
      console.error("Error fetching starred repos:", error);
      return [];
    }
  }

  /**
   * Fetch user profile
   */
  async fetchUserProfile(token: string): Promise<GitHubUserProfile | null> {
    try {
      const response = await fetch(`${this.baseUrl}/user`, {
        headers: {
          Accept: "application/vnd.github.v3+json",
          Authorization: `token ${token}`,
          "User-Agent": "RepoNexus",
        },
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      return (await response.json()) as GitHubUserProfile;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return null;
    }
  }

  /**
   * Fetch repository contents (file or directory)
   */
  async fetchRepoContents(options: { owner: string; repo: string; path: string }) {
    const { owner, repo, path } = options;

    try {
      const url = path
        ? `${this.baseUrl}/repos/${owner}/${repo}/contents/${path}`
        : `${this.baseUrl}/repos/${owner}/${repo}/contents`;

      const response = await fetch(url, {
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data: any = await response.json();

      // If it's a file, decode the content
      if (data.type === "file" && data.content) {
        const decodedContent = Buffer.from(data.content, "base64").toString("utf-8");
        return {
          type: "file" as const,
          name: data.name,
          path: data.path,
          size: data.size,
          content: decodedContent,
          sha: data.sha,
          downloadUrl: data.download_url,
        };
      }

      // If it's a directory, return the list of files/folders
      if (Array.isArray(data)) {
        return {
          type: "dir" as const,
          items: data.map((item: any) => ({
            name: item.name,
            path: item.path,
            type: item.type,
            size: item.size,
            sha: item.sha,
          })),
        };
      }

      return data;
    } catch (error) {
      console.error("Error fetching repo contents:", error);
      throw error;
    }
  }

  /**
   * Transform REST API response to GraphQL-like format
   */
  private transformRestToGraphQL(items: any[]): GitHubRepo[] {
    return items.map((item) => {
      const transformed = {
        id: item.id.toString(),
        nodeId: item.node_id,
        nameWithOwner: item.full_name,
        name: item.name,
        owner: {
          login: item.owner.login,
        },
        description: item.description,
        isPrivate: item.private,
        isFork: item.fork,
        isArchived: item.archived,
        stargazerCount: item.stargazers_count,
        watcherCount: item.watchers_count,
        forkCount: item.forks_count,
        openIssuesCount: item.open_issues_count,
        primaryLanguage: item.language ? { name: item.language } : null,
        languages: {
          edges: item.language ? [{ size: 100, node: { name: item.language } }] : [],
        },
        repositoryTopics: {
          nodes: (item.topics || []).map((topic: string) => ({
            topic: { name: topic },
          })),
        },
        url: item.html_url,
        homepageUrl: item.homepage,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        pushedAt: item.pushed_at,
      };

      // Sanitize the data
      return {
        ...transformed,
        description: sanitizeString(transformed.description) || null,
        url: sanitizeUrl(transformed.url) || transformed.url,
        homepageUrl: sanitizeUrl(transformed.homepageUrl) || null,
      } as GitHubRepo;
    });
  }

  /**
   * Get since date for trending query
   */
  private getSinceDate(timeframe: "daily" | "weekly" | "monthly"): string {
    const now = new Date();
    const days = timeframe === "daily" ? 1 : timeframe === "weekly" ? 7 : 30;
    const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const dateStr = since.toISOString().split("T")[0];
    return dateStr || "";
  }

  /**
   * Build trending query
   */
  private buildTrendingQuery(since: string, language?: string): string {
    let query = `created:>${since}`;
    if (language) {
      query += ` language:${language}`;
    }
    return `q=${encodeURIComponent(query)}`;
  }

  /**
   * Star a repository (authenticated)
   */
  async starRepository(owner: string, repo: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/user/starred/${owner}/${repo}`, {
        method: "PUT",
        headers: this.getHeaders(token),
      });

      return response.ok;
    } catch (error) {
      console.error(`Error starring repository ${owner}/${repo}:`, error);
      return false;
    }
  }

  /**
   * Unstar a repository (authenticated)
   */
  async unstarRepository(owner: string, repo: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/user/starred/${owner}/${repo}`, {
        method: "DELETE",
        headers: this.getHeaders(token),
      });

      return response.ok;
    } catch (error) {
      console.error(`Error unstarring repository ${owner}/${repo}:`, error);
      return false;
    }
  }

  /**
   * Check if user has starred a repository (authenticated)
   */
  async hasStarred(owner: string, repo: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/user/starred/${owner}/${repo}`, {
        method: "GET",
        headers: this.getHeaders(token),
      });

      return response.status === 204; // 204 = starred, 404 = not starred
    } catch (error) {
      console.error(`Error checking if starred ${owner}/${repo}:`, error);
      return false;
    }
  }

  /**
   * Watch a repository (authenticated)
   */
  async watchRepository(owner: string, repo: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/user/subscriptions/${owner}/${repo}`, {
        method: "PUT",
        headers: this.getHeaders(token),
      });

      return response.ok;
    } catch (error) {
      console.error(`Error watching repository ${owner}/${repo}:`, error);
      return false;
    }
  }

  /**
   * Unwatch a repository (authenticated)
   */
  async unwatchRepository(owner: string, repo: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/user/subscriptions/${owner}/${repo}`, {
        method: "DELETE",
        headers: this.getHeaders(token),
      });

      return response.ok;
    } catch (error) {
      console.error(`Error unwatching repository ${owner}/${repo}:`, error);
      return false;
    }
  }

  /**
   * Sync user's starred repositories from GitHub (authenticated)
   */
  async syncUserStarredRepos(token: string, page: number = 1, perPage: number = 100): Promise<GitHubRepo[]> {
    try {
      const response = await fetch(`${this.baseUrl}/user/starred?per_page=${perPage}&page=${page}&sort=created`, {
        headers: this.getHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      return this.transformRestToGraphQL(data as any[]);
    } catch (error) {
      console.error("Error syncing starred repos:", error);
      return [];
    }
  }

  /**
   * Fetch repositories for a specific GitHub topic with advanced filtering
   * Supports sorting by stars, forks, updated date
   */
  async fetchTopicRepositories(options: {
    topic: string;
    sort?: "stars" | "forks" | "updated";
    language?: string;
    minStars?: number;
    limit?: number;
    page?: number;
    token?: string;
  }): Promise<{ items: GitHubRepo[]; totalCount: number }> {
    const { topic, sort = "stars", language, minStars, limit = 30, page = 1, token } = options;

    // Build GraphQL-style search query
    let query = `topic:${topic}`;

    if (language) {
      query += ` language:${language}`;
    }

    if (minStars) {
      query += ` stars:>=${minStars}`;
    }

    try {
      const sortParam = sort === "updated" ? "updated" : sort;
      const response = await fetch(
        `${this.baseUrl}/search/repositories?q=${encodeURIComponent(query)}&sort=${sortParam}&order=desc&per_page=${limit}&page=${page}`,
        {
          headers: this.getHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      return {
        items: this.transformRestToGraphQL((data as any).items || []),
        totalCount: (data as any).total_count || 0,
      };
    } catch (error) {
      console.error(`Error fetching topic repositories for ${topic}:`, error);
      return { items: [], totalCount: 0 };
    }
  }

  /**
   * Fetch topic details from GitHub
   * Returns metadata about a topic including description and related topics
   */
  async fetchTopicMetadata(topicName: string, token?: string): Promise<{
    name: string;
    displayName: string;
    description: string | null;
    featured: boolean;
    relatedTopics: string[];
    repositoryCount: number;
  } | null> {
    try {
      // GitHub's Topics API endpoint
      const response = await fetch(`${this.baseUrl}/search/topics?q=${encodeURIComponent(topicName)}`, {
        headers: {
          ...this.getHeaders(token),
          Accept: "application/vnd.github.mercy-preview+json", // Topics API preview header
        },
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data: any = await response.json();
      const topic = data.items?.[0];

      if (!topic) {
        return null;
      }

      return {
        name: topic.name,
        displayName: topic.display_name || topic.name,
        description: topic.short_description || topic.description || null,
        featured: topic.featured || false,
        relatedTopics: topic.related || [],
        repositoryCount: topic.repository_count || 0,
      };
    } catch (error) {
      console.error(`Error fetching topic metadata for ${topicName}:`, error);
      return null;
    }
  }

  /**
   * Fetch user's starred repositories with cursor-based pagination (GraphQL style)
   * This provides more efficient pagination than REST API
   */
  async fetchStarredRepositoriesCursor(options: {
    token: string;
    limit?: number;
    cursor?: string;
  }): Promise<{
    repositories: GitHubRepo[];
    pageInfo: {
      hasNextPage: boolean;
      endCursor: string | null;
    };
  }> {
    const { token, limit = 30, cursor } = options;

    try {
      // Build URL with pagination
      let url = `${this.baseUrl}/user/starred?per_page=${limit}&sort=created&direction=desc`;

      // Note: GitHub REST API uses page-based pagination, not cursor-based
      // We'll simulate cursor-based by using page numbers
      if (cursor) {
        const page = parseInt(cursor, 10) || 1;
        url += `&page=${page}`;
      }

      const response = await fetch(url, {
        headers: this.getHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      const repos = this.transformRestToGraphQL(data as any[]);

      // Check Link header for pagination info
      const linkHeader = response.headers.get("Link");
      const hasNextPage = linkHeader ? linkHeader.includes('rel="next"') : false;

      // Generate next cursor (page number)
      const currentPage = cursor ? parseInt(cursor, 10) : 1;
      const endCursor = hasNextPage ? String(currentPage + 1) : null;

      return {
        repositories: repos,
        pageInfo: {
          hasNextPage,
          endCursor,
        },
      };
    } catch (error) {
      console.error("Error fetching starred repositories with cursor:", error);
      return {
        repositories: [],
        pageInfo: {
          hasNextPage: false,
          endCursor: null,
        },
      };
    }
  }

  /**
   * Fetch popular topics from GitHub
   * Returns trending/featured topics
   */
  async fetchPopularTopics(options: {
    limit?: number;
    token?: string;
  }): Promise<Array<{
    name: string;
    displayName: string;
    description: string | null;
    featured: boolean;
    repositoryCount: number;
  }>> {
    const { limit = 20, token } = options;

    try {
      // Search for popular topics (featured topics)
      const response = await fetch(
        `${this.baseUrl}/search/topics?q=is:featured&per_page=${limit}`,
        {
          headers: {
            ...this.getHeaders(token),
            Accept: "application/vnd.github.mercy-preview+json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data: any = await response.json();

      return (data.items || []).map((topic: any) => ({
        name: topic.name,
        displayName: topic.display_name || topic.name,
        description: topic.short_description || topic.description || null,
        featured: topic.featured || false,
        repositoryCount: topic.repository_count || 0,
      }));
    } catch (error) {
      console.error("Error fetching popular topics:", error);
      return [];
    }
  }

  /**
   * Search topics by keyword
   */
  async searchTopics(options: {
    query: string;
    limit?: number;
    token?: string;
  }): Promise<Array<{
    name: string;
    displayName: string;
    description: string | null;
    featured: boolean;
    repositoryCount: number;
  }>> {
    const { query, limit = 20, token } = options;

    try {
      const response = await fetch(
        `${this.baseUrl}/search/topics?q=${encodeURIComponent(query)}&per_page=${limit}`,
        {
          headers: {
            ...this.getHeaders(token),
            Accept: "application/vnd.github.mercy-preview+json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data: any = await response.json();

      return (data.items || []).map((topic: any) => ({
        name: topic.name,
        displayName: topic.display_name || topic.name,
        description: topic.short_description || topic.description || null,
        featured: topic.featured || false,
        repositoryCount: topic.repository_count || 0,
      }));
    } catch (error) {
      console.error("Error searching topics:", error);
      return [];
    }
  }

  /**
   * Fetch user's starred topics from GitHub using GraphQL API
   * This queries all starred repositories and extracts topics that the user has starred
   */
  async fetchUserStarredTopics(token: string): Promise<Array<{
    id: string;
    name: string;
    displayName: string;
    description: string | null;
    repoCount: number;
    trendingScore: number;
  }>> {
    try {
      console.log("🌟 Fetching user's starred topics from GitHub GraphQL API");

      const graphqlUrl = "https://api.github.com/graphql";

      // GraphQL query to fetch starred repositories with their topics and viewerHasStarred status
      const query = `
        query($cursor: String) {
          viewer {
            starredRepositories(first: 100, after: $cursor) {
              pageInfo {
                hasNextPage
                endCursor
              }
              nodes {
                repositoryTopics(first: 20) {
                  nodes {
                    topic {
                      id
                      name
                      stargazerCount
                      viewerHasStarred
                    }
                  }
                }
              }
            }
          }
        }
      `;

      const allTopics = new Map<string, {
        id: string;
        name: string;
        stargazerCount: number;
        viewerHasStarred: boolean;
        repoCount: number;
      }>();

      let hasNextPage = true;
      let cursor: string | null = null;
      let pageCount = 0;

      // Paginate through starred repositories (limit to 5 pages / 500 repos for performance)
      // This is sufficient to identify the user's main topics of interest
      while (hasNextPage && pageCount < 5) {
        const response = await fetch(graphqlUrl, {
          method: "POST",
          headers: {
            Authorization: `bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query,
            variables: { cursor },
          }),
        });

        if (!response.ok) {
          throw new Error(`GitHub GraphQL API error: ${response.status}`);
        }

        const result: any = await response.json();

        if (result.errors) {
          console.error("GraphQL errors:", result.errors);
          throw new Error(`GraphQL error: ${result.errors[0].message}`);
        }

        const starredRepos = result.data?.viewer?.starredRepositories;

        if (!starredRepos) {
          break;
        }

        // Extract topics from each repository
        for (const repo of starredRepos.nodes) {
          const repoTopics = repo.repositoryTopics?.nodes || [];

          for (const topicNode of repoTopics) {
            const topic = topicNode.topic;
            if (!topic) continue;

            // Track unique topics
            if (allTopics.has(topic.name)) {
              const existing = allTopics.get(topic.name)!;
              existing.repoCount += 1;
              // Update viewerHasStarred if true (in case we see it starred in any iteration)
              if (topic.viewerHasStarred) {
                existing.viewerHasStarred = true;
              }
            } else {
              allTopics.set(topic.name, {
                id: topic.id,
                name: topic.name,
                stargazerCount: topic.stargazerCount || 0,
                viewerHasStarred: topic.viewerHasStarred || false,
                repoCount: 1,
              });
            }
          }
        }

        hasNextPage = starredRepos.pageInfo.hasNextPage;
        cursor = starredRepos.pageInfo.endCursor;
        pageCount++;

        console.log(`📄 [fetchUserStarredTopics] Processed page ${pageCount}, found ${allTopics.size} unique topics so far`);
      }

      // Return all topics from starred repositories (user has "followed" these topics by starring repos with them)
      // We include all topics, not just explicitly starred ones, because the app uses
      // repository stars as implicit topic follows
      const starredTopics = Array.from(allTopics.values())
        // Only include topics that appear in at least 2 starred repos to avoid noise
        .filter(topic => topic.repoCount >= 2)
        .map(topic => ({
          id: topic.id,
          name: topic.name,
          displayName: topic.name
            .split("-")
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" "),
          description: `${topic.repoCount} of your starred repos use this topic`,
          repoCount: topic.repoCount,
          trendingScore: topic.stargazerCount / 1000, // Normalize to a reasonable scale
        }))
        .sort((a, b) => b.repoCount - a.repoCount); // Sort by number of starred repos using this topic

      console.log(`✅ [fetchUserStarredTopics] Found ${starredTopics.length} topics from ${allTopics.size} total topics (filtered to 2+ repos, scanned ${pageCount * 100} starred repos)`);
      return starredTopics;
    } catch (error) {
      console.error("❌ Error fetching user's starred topics:", error);
      return [];
    }
  }

  /**
   * Star a topic on GitHub using GraphQL API
   */
  async starTopic(topicId: string, token: string): Promise<boolean> {
    try {
      const graphqlUrl = "https://api.github.com/graphql";

      const mutation = `
        mutation($input: AddStarInput!) {
          addStar(input: $input) {
            starrable {
              id
            }
          }
        }
      `;

      const response = await fetch(graphqlUrl, {
        method: "POST",
        headers: {
          Authorization: `bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: mutation,
          variables: {
            input: {
              starrableId: topicId,
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`GitHub GraphQL API error: ${response.status}`);
      }

      const result: any = await response.json();

      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return false;
      }

      console.log(`✅ Successfully starred topic ${topicId}`);
      return true;
    } catch (error) {
      console.error(`❌ Error starring topic ${topicId}:`, error);
      return false;
    }
  }

  /**
   * Unstar a topic on GitHub using GraphQL API
   */
  async unstarTopic(topicId: string, token: string): Promise<boolean> {
    try {
      const graphqlUrl = "https://api.github.com/graphql";

      const mutation = `
        mutation($input: RemoveStarInput!) {
          removeStar(input: $input) {
            starrable {
              id
            }
          }
        }
      `;

      const response = await fetch(graphqlUrl, {
        method: "POST",
        headers: {
          Authorization: `bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: mutation,
          variables: {
            input: {
              starrableId: topicId,
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`GitHub GraphQL API error: ${response.status}`);
      }

      const result: any = await response.json();

      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return false;
      }

      console.log(`✅ Successfully unstarred topic ${topicId}`);
      return true;
    } catch (error) {
      console.error(`❌ Error unstarring topic ${topicId}:`, error);
      return false;
    }
  }

  /**
   * Get topic details with viewer starred status using GraphQL API
   */
  async getTopicWithStarredStatus(topicName: string, token: string): Promise<{
    id: string;
    name: string;
    displayName: string;
    description: string | null;
    stargazerCount: number;
    viewerHasStarred: boolean;
  } | null> {
    try {
      const graphqlUrl = "https://api.github.com/graphql";

      const query = `
        query($name: String!) {
          topic(name: $name) {
            id
            name
            stargazerCount
            viewerHasStarred
          }
        }
      `;

      const response = await fetch(graphqlUrl, {
        method: "POST",
        headers: {
          Authorization: `bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          variables: { name: topicName },
        }),
      });

      if (!response.ok) {
        throw new Error(`GitHub GraphQL API error: ${response.status}`);
      }

      const result: any = await response.json();

      if (result.errors || !result.data?.topic) {
        return null;
      }

      const topic = result.data.topic;

      return {
        id: topic.id,
        name: topic.name,
        displayName: topic.name
          .split("-")
          .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" "),
        description: null,
        stargazerCount: topic.stargazerCount || 0,
        viewerHasStarred: topic.viewerHasStarred || false,
      };
    } catch (error) {
      console.error(`❌ Error fetching topic ${topicName} with starred status:`, error);
      return null;
    }
  }
}

export const githubService = new GitHubService();
