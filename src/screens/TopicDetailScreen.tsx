import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Hash, Star, Heart, TrendingUp, GitFork, Clock, Filter } from "lucide-react-native";
import type { RootStackScreenProps } from "@/navigation/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Repository } from "../../shared/contracts";
import { RepoCard } from "@/components/RepoCard";
import { api } from "@/lib/api";
import { useSession } from "@/lib/useSession";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import * as Haptics from 'expo-haptics';

type Props = RootStackScreenProps<"TopicDetailScreen">;

type SortOption = "stars" | "forks" | "updated";

interface TopicDetail {
  name: string;
  displayName: string;
  description: string | null;
  repoCount: number;
  trendingScore: number;
  isFollowing?: boolean;
}

const TopicDetailScreen = ({ route, navigation }: Props) => {
  const { topicName } = route.params;
  console.log("[TopicDetailScreen] Loaded with topicName:", topicName);
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { trackTopicView } = useActivityTracker();
  const [isFollowing, setIsFollowing] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("stars");

  // Track topic view when component mounts
  useEffect(() => {
    trackTopicView(topicName);
  }, [topicName, trackTopicView]);

  // Fetch topic details
  const { data: topicData, isLoading: topicLoading } = useQuery({
    queryKey: ["topic", topicName],
    queryFn: async (): Promise<TopicDetail> => {
      console.log("[TopicDetailScreen] Fetching topic details for:", topicName);
      const data = await api.get<TopicDetail>(`/api/topics/${topicName}`);
      console.log("[TopicDetailScreen] Topic data received:", data);
      setIsFollowing(data.isFollowing || false);
      return data;
    },
  });

  // Fetch repositories in this topic
  const { data: reposData, isLoading: reposLoading, error: reposError } = useQuery({
    queryKey: ["topic-repos", topicName, sortBy],
    queryFn: async (): Promise<{ repositories: Repository[] }> => {
      console.log("[TopicDetailScreen] Fetching repositories for:", topicName, "sort:", sortBy);
      try {
        const data = await api.get<{ repositories: Repository[] }>(`/api/topics/${topicName}/repositories?sort=${sortBy}`);
        console.log("[TopicDetailScreen] Repos data received, count:", data.repositories?.length);
        return data;
      } catch (error: any) {
        console.error("[TopicDetailScreen] Error fetching repositories:", error);
        if (error?.message?.includes('rate limit')) {
          throw new Error('GitHub API rate limit reached. Please try again in a few minutes.');
        }
        throw error;
      }
    },
  });

  // Follow/unfollow mutation
  const followMutation = useMutation({
    mutationFn: async () => {
      return await api.post<{ success: boolean; isFollowing: boolean }>(`/api/topics/${topicName}/follow`);
    },
    onSuccess: (data) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsFollowing(data.isFollowing);
      queryClient.invalidateQueries({ queryKey: ["followed-topics"] });
      queryClient.invalidateQueries({ queryKey: ["topic", topicName] });
      Alert.alert("Success", data.isFollowing ? "Topic followed!" : "Topic unfollowed");
    },
    onError: (error: any) => {
      console.error("Follow error:", error);
      Alert.alert("Error", error?.message || "Failed to follow topic. Make sure you're signed in.");
    },
  });

  const handleFollowToggle = () => {
    if (!session?.user) {
      Alert.alert("Sign In Required", "Please sign in to follow topics", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign In", onPress: () => navigation.navigate("LoginModalScreen") }
      ]);
      return;
    }
    followMutation.mutate();
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  if (topicLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#7c0051" />
        <Text className="text-muted-foreground mt-4">Loading topic...</Text>
      </View>
    );
  }

  if (!topicData) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-8">
        <Hash size={48} color="#374151" />
        <Text className="text-muted-foreground text-center mt-4">Topic not found</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f" }}>
      <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1 }}>
        {/* Header */}
        <View className="pt-4 pb-6 px-5 bg-card border-b border-border">
          {/* Topic Name */}
          <View className="flex-row items-center mb-3">
            <Hash size={28} color="#7c0051" />
            <Text className="text-foreground text-3xl font-bold ml-2">{topicData.displayName}</Text>
          </View>

          {/* Description */}
          {topicData.description && (
            <Text className="text-muted-foreground text-base leading-6 mb-4">
              {topicData.description}
            </Text>
          )}

          {/* Stats */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <TrendingUp size={18} color="#7c0051" />
              <Text className="text-primary font-bold text-lg ml-2">
                {topicData.trendingScore.toFixed(1)}
              </Text>
              <Text className="text-muted-foreground text-sm ml-2">trending score</Text>
            </View>
            <Text className="text-foreground text-base">
              {formatNumber(topicData.repoCount)} repositories
            </Text>
          </View>

          {/* Follow Button */}
          <Pressable onPress={handleFollowToggle} disabled={followMutation.isPending}>
            <View
              className={`flex-row items-center justify-center py-3 rounded-lg border ${
                isFollowing ? "bg-card border-primary" : "bg-primary border-primary"
              }`}
            >
              {followMutation.isPending ? (
                <ActivityIndicator size="small" color={isFollowing ? "#7c0051" : "#fff"} />
              ) : (
                <>
                  <Heart
                    size={20}
                    color={isFollowing ? "#7c0051" : "#fff"}
                    fill={isFollowing ? "#7c0051" : "transparent"}
                  />
                  <Text
                    className={`font-bold ml-2 ${isFollowing ? "text-primary" : "text-white"}`}
                  >
                    {isFollowing ? "Following" : "Follow Topic"}
                  </Text>
                </>
              )}
            </View>
          </Pressable>
        </View>

        {/* Sort Options */}
        <View className="px-5 py-4 bg-background">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-muted-foreground text-sm">Sort by</Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate("TopicBrowserScreen", { topicName });
              }}
            >
              <View className="flex-row items-center bg-secondary px-3 py-1.5 rounded-lg border border-border">
                <Filter size={14} color="#7c0051" />
                <Text className="text-primary text-xs font-semibold ml-1">Advanced Filters</Text>
              </View>
            </Pressable>
          </View>
          <View className="flex-row gap-3">{[
              { value: "stars" as const, label: "Most Stars", icon: Star },
              { value: "forks" as const, label: "Most Forks", icon: GitFork },
              { value: "updated" as const, label: "Recently Updated", icon: Clock },
            ].map((option) => {
              const Icon = option.icon;
              const isActive = sortBy === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setSortBy(option.value)}
                  className="flex-1"
                >
                  <View
                    className={`flex-row items-center justify-center py-2.5 px-3 rounded-lg border ${
                      isActive ? "bg-primary border-primary" : "bg-secondary border-border"
                    }`}
                  >
                    <Icon size={14} color={isActive ? "#fff" : "#b8b8b8"} />
                    <Text
                      className={`ml-1.5 text-xs font-semibold ${isActive ? "text-white" : "text-muted-foreground"}`}
                    >
                      {option.label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Repositories List */}
        <View className="flex-1 px-5">
          {reposLoading ? (
            <View className="flex-1 items-center justify-center py-20">
              <ActivityIndicator size="large" color="#7c0051" />
              <Text className="text-muted-foreground mt-4">Loading repositories...</Text>
            </View>
          ) : reposError ? (
            <View className="flex-1 items-center justify-center py-20 px-8">
              <GitFork size={48} color="#d32f2f" />
              <Text className="text-foreground text-center mt-4 font-bold">Unable to Load Repositories</Text>
              <Text className="text-muted-foreground text-center mt-2 text-sm">
                {reposError instanceof Error ? reposError.message : 'An error occurred'}
              </Text>
            </View>
          ) : reposData?.repositories && reposData.repositories.length > 0 ? (
            <View className="pb-20">
              {reposData.repositories.map((repo) => (
                <RepoCard
                  key={repo.id}
                  repo={repo}
                  onPress={() => {
                    navigation.navigate("RepoDetailScreen", { id: repo.nameWithOwner });
                  }}
                />
              ))}
            </View>
          ) : (
            <View className="flex-1 items-center justify-center py-20">
              <GitFork size={48} color="#374151" />
              <Text className="text-muted-foreground text-center mt-4">No repositories found</Text>
              <Text className="text-muted-foreground text-center mt-2 text-sm">
                This topic doesn&apos;t have any repositories yet
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default TopicDetailScreen;
