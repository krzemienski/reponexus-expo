/**
 * GitHub Client for Direct API Access
 *
 * This client makes direct calls to GitHub's REST API from the frontend,
 * bypassing our backend for read-only operations. This improves performance
 * and reduces unnecessary backend proxying.
 *
 * Use this for:
 * - Fetching repository details
 * - Searching repositories
 * - Fetching user's starred repos
 * - Getting topic information
 * - Browsing trending repos
 *
 * The user's GitHub token is stored in the auth session and used for
 * authenticated requests, providing higher rate limits.
 */

import { useState, useEffect } from 'react';
import { useSession } from './useSession';

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * GitHub API Client
 * Provides typed methods for interacting with GitHub's REST API
 */
export class GitHubClient {
  private token: string | null = null;

  constructor(token?: string | null) {
    this.token = token || null;
  }

  /**
   * Get request headers with authentication
   */
  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'RepoNexus-App',
    };

    if (this.token) {
      headers['Authorization'] = `token ${this.token}`;
    }

    return headers;
  }

  /**
   * Make a GET request to GitHub API
   */
  private async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    let url = `${GITHUB_API_BASE}${endpoint}`;

    if (params) {
      const queryString = Object.entries(params)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&');
      url += `?${queryString}`;
    }

    const response = await fetch(url, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`GitHub API Error: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  /**
   * Fetch user's starred repositories
   */
  async fetchStarredRepos(options?: {
    page?: number;
    perPage?: number;
  }): Promise<any[]> {
    const params: Record<string, string> = {
      per_page: String(options?.perPage || 100),
      page: String(options?.page || 1),
      sort: 'created',
      direction: 'desc',
    };

    return this.get('/user/starred', params);
  }

  /**
   * Fetch all user's starred repositories (with pagination)
   */
  async fetchAllStarredRepos(): Promise<any[]> {
    const allRepos: any[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const repos = await this.fetchStarredRepos({ page, perPage });

      if (repos.length === 0) {
        break;
      }

      allRepos.push(...repos);

      if (repos.length < perPage) {
        break;
      }

      page++;
    }

    return allRepos;
  }

  /**
   * Fetch user profile
   */
  async fetchUserProfile(): Promise<any> {
    return this.get('/user');
  }

  /**
   * Search repositories
   */
  async searchRepos(query: string, options?: {
    sort?: 'stars' | 'forks' | 'updated';
    order?: 'asc' | 'desc';
    perPage?: number;
    page?: number;
  }): Promise<{ items: any[]; total_count: number }> {
    const params: Record<string, string> = {
      q: query,
      sort: options?.sort || 'stars',
      order: options?.order || 'desc',
      per_page: String(options?.perPage || 30),
      page: String(options?.page || 1),
    };

    return this.get('/search/repositories', params);
  }

  /**
   * Fetch repository details
   */
  async fetchRepo(owner: string, repo: string): Promise<any> {
    return this.get(`/repos/${owner}/${repo}`);
  }

  /**
   * Fetch repository contents
   */
  async fetchRepoContents(owner: string, repo: string, path: string = ''): Promise<any> {
    const endpoint = path
      ? `/repos/${owner}/${repo}/contents/${path}`
      : `/repos/${owner}/${repo}/contents`;
    return this.get(endpoint);
  }

  /**
   * Check if user has starred a repository
   */
  async hasStarred(owner: string, repo: string): Promise<boolean> {
    try {
      const url = `${GITHUB_API_BASE}/user/starred/${owner}/${repo}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      return response.status === 204;
    } catch (error) {
      return false;
    }
  }

  /**
   * Star a repository
   */
  async starRepo(owner: string, repo: string): Promise<boolean> {
    try {
      const url = `${GITHUB_API_BASE}/user/starred/${owner}/${repo}`;
      const response = await fetch(url, {
        method: 'PUT',
        headers: this.getHeaders(),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Unstar a repository
   */
  async unstarRepo(owner: string, repo: string): Promise<boolean> {
    try {
      const url = `${GITHUB_API_BASE}/user/starred/${owner}/${repo}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Search topics
   */
  async searchTopics(query: string, options?: {
    perPage?: number;
  }): Promise<{ items: any[]; total_count: number }> {
    const params: Record<string, string> = {
      q: query,
      per_page: String(options?.perPage || 20),
    };

    return this.get('/search/topics', params);
  }

  /**
   * Fetch trending repositories (using search with date filters)
   */
  async fetchTrendingRepos(options?: {
    language?: string;
    since?: 'daily' | 'weekly' | 'monthly';
    perPage?: number;
  }): Promise<any[]> {
    const since = options?.since || 'daily';
    const days = since === 'daily' ? 1 : since === 'weekly' ? 7 : 30;
    const date = new Date();
    date.setDate(date.getDate() - days);
    const dateStr = date.toISOString().split('T')[0];

    let query = `created:>${dateStr}`;
    if (options?.language) {
      query += ` language:${options.language}`;
    }

    const result = await this.searchRepos(query, {
      sort: 'stars',
      order: 'desc',
      perPage: options?.perPage || 30,
    });

    return result.items;
  }

  /**
   * Fetch repositories for a topic
   */
  async fetchTopicRepos(topic: string, options?: {
    sort?: 'stars' | 'forks' | 'updated';
    language?: string;
    minStars?: number;
    perPage?: number;
    page?: number;
  }): Promise<{ items: any[]; total_count: number }> {
    let query = `topic:${topic}`;

    if (options?.language) {
      query += ` language:${options.language}`;
    }

    if (options?.minStars) {
      query += ` stars:>=${options.minStars}`;
    }

    return this.searchRepos(query, {
      sort: options?.sort || 'stars',
      order: 'desc',
      perPage: options?.perPage || 30,
      page: options?.page || 1,
    });
  }
}

/**
 * Hook to get an authenticated GitHub client
 * Fetches the user's GitHub token from the backend and creates a client
 *
 * Usage:
 * ```tsx
 * const githubClient = useGitHubClient();
 * const starred = await githubClient?.fetchStarredRepos();
 * ```
 */
export function useGitHubClient(): GitHubClient {
  const { data: session } = useSession();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user) {
      setToken(null);
      return;
    }

    // Fetch GitHub token from backend
    fetch(`${process.env.EXPO_PUBLIC_VIBECODE_BACKEND_URL}/api/user/github-token`, {
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.token) {
          setToken(data.token);
        }
      })
      .catch((error) => {
        console.log('Failed to fetch GitHub token:', error);
      });
  }, [session?.user]);

  return new GitHubClient(token);
}

/**
 * Create a GitHub client instance (for use outside of React components)
 */
export function createGitHubClient(token?: string | null): GitHubClient {
  return new GitHubClient(token);
}
