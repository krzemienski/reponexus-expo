/**
 * API hooks for repository data using direct GitHub API
 */

import { useQuery } from "@tanstack/react-query";
import type { Repository } from "../../shared/contracts";
import { useGitHubClient } from "@/lib/githubClient";

interface TrendingResponse {
  repositories: Repository[];
  cached: boolean;
  calculatedAt: string;
}

export function useTrendingRepos(timeframe: "daily" | "weekly" | "monthly" = "daily") {
  const githubClient = useGitHubClient();

  return useQuery({
    queryKey: ["trending", timeframe],
    queryFn: async (): Promise<TrendingResponse> => {
      // Fetch trending repos directly from GitHub API
      const githubRepos = await githubClient.fetchTrendingRepos({
        since: timeframe,
        perPage: 30,
      });

      // Transform GitHub API response to match our Repository interface
      const repositories: Repository[] = githubRepos.map((item: any) => ({
        id: item.full_name,
        githubId: String(item.id),
        nameWithOwner: item.full_name,
        name: item.name,
        ownerLogin: item.owner?.login || item.full_name.split('/')[0],
        description: item.description,
        isPrivate: item.private || false,
        isFork: item.fork || false,
        isArchived: item.archived || false,
        stargazerCount: item.stargazers_count,
        forkCount: item.forks_count,
        watcherCount: item.watchers_count || item.subscribers_count || 0,
        openIssuesCount: item.open_issues_count,
        primaryLanguage: item.language,
        languages: null,
        topics: item.topics || null,
        htmlUrl: item.html_url,
        apiUrl: item.url,
        cloneUrl: item.clone_url,
        homepageUrl: item.homepage,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        pushedAt: item.pushed_at,
        trendingScore: 0,
        velocityScore: 0,
        qualityScore: 0,
      }));

      return {
        repositories,
        cached: false,
        calculatedAt: new Date().toISOString(),
      };
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSearchRepos(
  query: string,
  language?: string,
  sort?: "stars" | "forks" | "updated"
) {
  const githubClient = useGitHubClient();

  return useQuery({
    queryKey: ["search", query, language, sort],
    queryFn: async (): Promise<{ repositories: Repository[]; total: number; hasMore: boolean }> => {
      // Build search query
      let searchQuery = query;
      if (language) {
        searchQuery += ` language:${language}`;
      }

      // Search directly from GitHub API
      const result = await githubClient.searchRepos(searchQuery, {
        sort: sort || 'stars',
        order: 'desc',
        perPage: 30,
      });

      // Transform GitHub API response to match our Repository interface
      const repositories: Repository[] = result.items.map((item: any) => ({
        id: item.full_name,
        githubId: String(item.id),
        nameWithOwner: item.full_name,
        name: item.name,
        ownerLogin: item.owner?.login || item.full_name.split('/')[0],
        description: item.description,
        isPrivate: item.private || false,
        isFork: item.fork || false,
        isArchived: item.archived || false,
        stargazerCount: item.stargazers_count,
        forkCount: item.forks_count,
        watcherCount: item.watchers_count || item.subscribers_count || 0,
        openIssuesCount: item.open_issues_count,
        primaryLanguage: item.language,
        languages: null,
        topics: item.topics || null,
        htmlUrl: item.html_url,
        apiUrl: item.url,
        cloneUrl: item.clone_url,
        homepageUrl: item.homepage,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        pushedAt: item.pushed_at,
        trendingScore: 0,
        velocityScore: 0,
        qualityScore: 0,
      }));

      return {
        repositories,
        total: result.total_count,
        hasMore: result.total_count > repositories.length,
      };
    },
    enabled: query.length > 0,
    staleTime: 1000 * 60 * 5,
  });
}
