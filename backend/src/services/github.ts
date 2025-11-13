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
}

export const githubService = new GitHubService();
