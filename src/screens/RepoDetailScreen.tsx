import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Linking, Share as RNShare, RefreshControl, Alert } from "react-native";
import {
  Star,
  GitFork,
  Eye,
  AlertCircle,
  ExternalLink,
  Code,
  Calendar,
  TrendingUp,
  Share2,
  FileText,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react-native";
import type { RootStackScreenProps } from "@/navigation/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Repository, AISummarizeRepoResponse } from "../../shared/contracts";
import { READMEPreview } from "@/components/repo/READMEPreview";
import { api } from "@/lib/api";
import { useGitHubClient } from "@/lib/githubClient";
import { useSession } from "@/lib/useSession";
import * as Haptics from 'expo-haptics';

type Props = RootStackScreenProps<"RepoDetailScreen">;

const RepoDetailScreen = ({ route, navigation }: Props) => {
  const { id } = route.params;
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [isStarred, setIsStarred] = useState(false);
  const [showAISummary, setShowAISummary] = useState(false);
  const githubClient = useGitHubClient();

  console.log('[RepoDetailScreen] Received id param:', id);

  // Parse owner and repo from id
  const [owner, repoName] = id.split("/");

  console.log('[RepoDetailScreen] Parsed owner:', owner, 'repo:', repoName);

  // Fetch repo details DIRECTLY from GitHub API
  const { data: repo, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["repo", id],
    queryFn: async (): Promise<Repository> => {
      const githubRepo = await githubClient.fetchRepo(owner, repoName);

      // Transform GitHub API response to match our Repository interface
      return {
        id: githubRepo.full_name,
        githubId: String(githubRepo.id),
        nameWithOwner: githubRepo.full_name,
        name: githubRepo.name,
        ownerLogin: githubRepo.owner?.login || githubRepo.full_name.split('/')[0],
        description: githubRepo.description,
        isPrivate: githubRepo.private || false,
        isFork: githubRepo.fork || false,
        isArchived: githubRepo.archived || false,
        stargazerCount: githubRepo.stargazers_count,
        forkCount: githubRepo.forks_count,
        watcherCount: githubRepo.watchers_count || githubRepo.subscribers_count || 0,
        openIssuesCount: githubRepo.open_issues_count,
        primaryLanguage: githubRepo.language,
        languages: null,
        topics: githubRepo.topics || null,
        htmlUrl: githubRepo.html_url,
        apiUrl: githubRepo.url,
        cloneUrl: githubRepo.clone_url,
        homepageUrl: githubRepo.homepage,
        createdAt: githubRepo.created_at,
        updatedAt: githubRepo.updated_at,
        pushedAt: githubRepo.pushed_at,
        trendingScore: 0,
        velocityScore: 0,
        qualityScore: 0,
      } as Repository;
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Check if user has starred this repo DIRECTLY from GitHub API
  const { data: starStatus } = useQuery({
    queryKey: ["star-status", id],
    queryFn: async () => {
      if (!session?.user || !owner || !repoName) return { isStarred: false };

      try {
        const starred = await githubClient.hasStarred(owner, repoName);
        setIsStarred(starred);
        return { isStarred: starred };
      } catch {
        return { isStarred: false };
      }
    },
    enabled: !!session?.user && !!owner && !!repoName,
    staleTime: 1000 * 60, // 1 minute
  });

  // Star/unstar mutation using direct GitHub API
  const starMutation = useMutation({
    mutationFn: async () => {
      if (!owner || !repoName) throw new Error("Invalid repository");

      if (isStarred) {
        await githubClient.unstarRepo(owner, repoName);
        return { success: true, isStarred: false };
      } else {
        await githubClient.starRepo(owner, repoName);
        return { success: true, isStarred: true };
      }
    },
    onSuccess: (data) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsStarred(data.isStarred);
      queryClient.invalidateQueries({ queryKey: ["star-status", id] });
      queryClient.invalidateQueries({ queryKey: ["starred-repos"] });

      // Also update backend to sync starred repos
      if (data.isStarred) {
        api.post(`/api/repos/${owner}/${repoName}/star`).catch(() => {
          // Silent fail - backend sync is secondary
        });
      }

      Alert.alert("Success", data.isStarred ? "Repository starred!" : "Repository unstarred");
    },
    onError: (error: any) => {
      console.error("Star error:", error);
      const errorMessage = error?.message || String(error);

      // Check if error is due to missing GitHub OAuth
      if (errorMessage.includes("GitHub account") || errorMessage.includes("OAuth") || errorMessage.includes("access token")) {
        Alert.alert(
          "GitHub Connection Required",
          "To star repositories, you need to sign in with your GitHub account.\n\nPlease sign out and sign back in using the 'Sign in with GitHub' option.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Go to Profile", onPress: () => navigation.navigate("Tabs", { screen: "ProfileTab" }) }
          ]
        );
      } else {
        Alert.alert("Error", "Failed to star repository. Please try again.");
      }
    },
  });

  // Fetch README DIRECTLY from GitHub API
  const { data: readme, isLoading: isLoadingReadme } = useQuery({
    queryKey: ["readme", id],
    queryFn: async (): Promise<string> => {
      if (!owner || !repoName) return '';

      try {
        const data = await githubClient.fetchRepoContents(owner, repoName, 'README.md');
        if (data.content) {
          return atob(data.content);
        }
      } catch (error) {
        // README not found, try lowercase
        try {
          const data = await githubClient.fetchRepoContents(owner, repoName, 'readme.md');
          if (data.content) {
            return atob(data.content);
          }
        } catch {
          // README not found
        }
      }
      return '';
    },
    enabled: !!owner && !!repoName,
    staleTime: 1000 * 60 * 10, // Cache for 10 minutes
  });

  const handleOpenGitHub = () => {
    if (repo?.htmlUrl) {
      Linking.openURL(repo.htmlUrl);
    }
  };

  const handleBrowseCode = () => {
    if (!repo) return;
    const [owner, repoName] = repo.nameWithOwner.split("/");
    navigation.navigate("CodeViewerScreen", { owner, repo: repoName });
  };

  const handleShare = async () => {
    if (!repo) return;
    try {
      await RNShare.share({
        message: `Check out ${repo.nameWithOwner} on GitHub!\n${repo.description || ''}\n\n⭐ ${repo.stargazerCount} stars\n${repo.htmlUrl}`,
        url: repo.htmlUrl,
        title: repo.nameWithOwner,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleStar = () => {
    if (!session?.user) {
      Alert.alert("Sign In Required", "Please sign in with GitHub to star repositories", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign In", onPress: () => navigation.navigate("LoginModalScreen") }
      ]);
      return;
    }
    starMutation.mutate();
  };

  // AI Summary mutation
  const aiSummaryMutation = useMutation({
    mutationFn: async () => {
      if (!repo) throw new Error("No repo data");
      const [owner, repoName] = repo.nameWithOwner.split("/");
      return await api.post<AISummarizeRepoResponse>(`/api/ai/summarize-repo`, { owner, repo: repoName });
    },
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setShowAISummary(true);
    },
    onError: (error: any) => {
      console.error("AI Summary error:", error);

      let errorMessage = "Failed to generate AI summary. Please try again.";

      // Extract error message from API response
      const errorString = error?.message || String(error);

      // Check for specific error messages
      if (errorString.includes("AI service not configured")) {
        errorMessage = "AI service is not configured yet. Please add your Anthropic API key in the Vibecode ENV tab.";
      } else if (errorString.includes("authentication") || errorString.includes("invalid API key")) {
        errorMessage = "API authentication failed. Please check your Anthropic API key in the ENV tab.";
      } else if (errorString.includes("rate limit")) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      } else if (errorString.includes("Repository not found")) {
        errorMessage = "Repository not found. Please try a different repository.";
      }

      Alert.alert("AI Summary Error", errorMessage);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleAISummary = () => {
    if (aiSummaryMutation.data && showAISummary) {
      setShowAISummary(false);
      return;
    }
    if (!aiSummaryMutation.data) {
      aiSummaryMutation.mutate();
    } else {
      setShowAISummary(true);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };


  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#7c0051" />
        <Text className="text-muted-foreground mt-4">Loading repository...</Text>
      </View>
    );
  }

  if (error || !repo) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-8">
        <AlertCircle size={48} color="#ef4444" />
        <Text className="text-muted-foreground text-center mt-4">
          Failed to load repository details
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor="#7c0051" />
        }
      >
        {/* Header */}
        <View className="pt-4 pb-6 px-5 bg-card border-b border-border">
          {/* Repo Name */}
          <Text className="text-foreground text-2xl font-bold mb-2">{repo.name}</Text>
          <Text className="text-muted-foreground text-sm mb-4">{repo.nameWithOwner}</Text>

          {/* Description */}
          {repo.description && (
            <Text className="text-muted-foreground text-base leading-6 mb-6">{repo.description}</Text>
          )}

          {/* Stats Row - Horizontal Cards */}
          <View className="flex-row gap-2 mb-4">
            <View className="flex-1 bg-card border border-border rounded-lg p-3">
              <View className="flex-row items-center mb-1">
                <Star size={16} color="#fb923c" fill="#fb923c" />
                <Text className="text-foreground text-lg font-bold ml-2">
                  {formatNumber(repo.stargazerCount)}
                </Text>
              </View>
              <Text className="text-muted-foreground text-xs">Stars</Text>
            </View>

            <View className="flex-1 bg-card border border-border rounded-lg p-3">
              <View className="flex-row items-center mb-1">
                <GitFork size={16} color="#8b5cf6" />
                <Text className="text-foreground text-lg font-bold ml-2">
                  {formatNumber(repo.forkCount)}
                </Text>
              </View>
              <Text className="text-muted-foreground text-xs">Forks</Text>
            </View>
          </View>

          <View className="flex-row gap-2 mb-4">
            <View className="flex-1 bg-card border border-border rounded-lg p-3">
              <View className="flex-row items-center mb-1">
                <Eye size={16} color="#10b981" />
                <Text className="text-foreground text-lg font-bold ml-2">
                  {formatNumber(repo.watcherCount || 0)}
                </Text>
              </View>
              <Text className="text-muted-foreground text-xs">Watchers</Text>
            </View>

            <View className="flex-1 bg-card border border-border rounded-lg p-3">
              <View className="flex-row items-center mb-1">
                <AlertCircle size={16} color="#ef4444" />
                <Text className="text-foreground text-lg font-bold ml-2">
                  {formatNumber(repo.openIssuesCount || 0)}
                </Text>
              </View>
              <Text className="text-muted-foreground text-xs">Issues</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View className="flex-row gap-2 mb-2">
            <Pressable onPress={handleBrowseCode} className="flex-1">
              <View className="bg-primary flex-row items-center justify-center py-3 rounded-lg">
                <Code size={18} color="#fff" />
                <Text className="text-white font-bold ml-2">Browse Code</Text>
              </View>
            </Pressable>

            <Pressable onPress={handleOpenGitHub} className="flex-1">
              <View className="bg-card border border-primary flex-row items-center justify-center py-3 rounded-lg">
                <ExternalLink size={18} color="#7c0051" />
                <Text className="text-primary font-bold ml-2">GitHub</Text>
              </View>
            </Pressable>
          </View>

          {/* AI Summary Button */}
          <View className="mb-2">
            <Pressable
              onPress={handleAISummary}
              disabled={aiSummaryMutation.isPending}
              className="w-full"
            >
              <View className="bg-card border-2 border-primary flex-row items-center justify-center py-3 rounded-lg">
                {aiSummaryMutation.isPending ? (
                  <ActivityIndicator size="small" color="#7c0051" />
                ) : (
                  <>
                    <Sparkles size={18} color="#7c0051" />
                    <Text className="text-primary font-bold ml-2">
                      {aiSummaryMutation.data ? (showAISummary ? 'Hide' : 'Show') + ' AI Summary' : 'Generate AI Summary'}
                    </Text>
                  </>
                )}
              </View>
            </Pressable>
          </View>

          {/* AI Summary Display */}
          {showAISummary && aiSummaryMutation.data && (
            <View className="bg-card border border-primary rounded-lg p-4 mb-2">
              <View className="flex-row items-center mb-3">
                <Sparkles size={20} color="#7c0051" />
                <Text className="text-foreground font-bold text-lg ml-2">AI Summary</Text>
              </View>
              <Text className="text-foreground text-base leading-6 mb-2">
                {aiSummaryMutation.data.summary}
              </Text>
              <Text className="text-muted-foreground text-xs italic mt-2">
                Powered by Claude AI
              </Text>
            </View>
          )}

          {/* Star and Share Buttons */}
          <View className="flex-row gap-2">
            <Pressable
              onPress={handleStar}
              disabled={starMutation.isPending}
              className="flex-1"
            >
              <View className={`${isStarred ? 'bg-primary' : 'bg-card border border-primary'} flex-row items-center justify-center py-3 rounded-lg`}>
                {starMutation.isPending ? (
                  <ActivityIndicator size="small" color={isStarred ? "#fff" : "#7c0051"} />
                ) : (
                  <>
                    <Star
                      size={18}
                      color={isStarred ? "#fff" : "#7c0051"}
                      fill={isStarred ? "#fff" : "transparent"}
                    />
                    <Text className={`${isStarred ? 'text-white' : 'text-primary'} font-bold ml-2`}>
                      {isStarred ? 'Starred' : 'Star'}
                    </Text>
                  </>
                )}
              </View>
            </Pressable>

            <Pressable onPress={handleShare} className="bg-card border border-border px-4 py-3 rounded-lg">
              <Share2 size={18} color="#7c0051" />
            </Pressable>
          </View>
        </View>

        {/* Details Section */}
        <View className="px-5 py-6">
          {/* Trending Score */}
          {repo.trendingScore !== undefined && (
            <View className="bg-card border border-border rounded-lg p-4 mb-4">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center">
                  <TrendingUp size={20} color="#7c0051" />
                  <Text className="text-foreground font-bold text-lg ml-2">Trending Score</Text>
                </View>
                <Text className="text-primary text-2xl font-bold">
                  {repo.trendingScore.toFixed(1)}
                </Text>
              </View>
              <View className="h-2 bg-background rounded-full overflow-hidden">
                <View
                  style={{ width: `${Math.min((repo.trendingScore / 100) * 100, 100)}%` }}
                  className="h-full bg-primary"
                />
              </View>
            </View>
          )}

          {/* Language */}
          {repo.primaryLanguage && (
            <View className="bg-card border border-border rounded-lg p-4 flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <Code size={20} color="#8b5cf6" />
                <Text className="text-foreground font-semibold ml-3">Primary Language</Text>
              </View>
              <Text className="text-muted-foreground">{repo.primaryLanguage}</Text>
            </View>
          )}

          {/* Created Date */}
          <View className="bg-card border border-border rounded-lg p-4 flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Calendar size={20} color="#fb923c" />
              <Text className="text-foreground font-semibold ml-3">Created</Text>
            </View>
            <Text className="text-muted-foreground">{formatDate(repo.createdAt)}</Text>
          </View>

          {/* Updated Date */}
          <View className="bg-card border border-border rounded-lg p-4 flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Calendar size={20} color="#fb923c" />
              <Text className="text-foreground font-semibold ml-3">Last Updated</Text>
            </View>
            <Text className="text-muted-foreground">{formatDate(repo.updatedAt)}</Text>
          </View>

          {/* Pushed Date */}
          {repo.pushedAt && (
            <View className="bg-card border border-border rounded-lg p-4 flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <Calendar size={20} color="#fb923c" />
                <Text className="text-foreground font-semibold ml-3">Last Push</Text>
              </View>
              <Text className="text-muted-foreground">{formatDate(repo.pushedAt)}</Text>
            </View>
          )}

          {/* README Preview */}
          {(readme || isLoadingReadme) && (
            <View className="mt-2">
              <READMEPreview content={readme || ''} isLoading={isLoadingReadme} />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default RepoDetailScreen;
