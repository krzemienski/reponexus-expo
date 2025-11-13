import React, { useState, useMemo } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { Heart, Hash, TrendingUp, Sparkles, Calendar, Star, GitFork, Eye, LogIn, ArrowDownAZ, Clock } from "lucide-react-native";
import type { BottomTabScreenProps } from "@/navigation/types";
import { useQuery } from "@tanstack/react-query";
import { FlashList } from "@shopify/flash-list";
import { api } from "@/lib/api";
import * as Haptics from 'expo-haptics';
import { TopicCardSkeleton } from "@/components/SkeletonLoader";

type Props = BottomTabScreenProps<"CollectionsTab">;

type TopicSortOption = "alphabetical" | "repos" | "trending" | "recent";

interface Topic {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  repoCount: number;
  trendingScore: number;
  followedAt?: string;
}

interface Repository {
  id: string;
  nameWithOwner: string;
  name: string;
  ownerLogin: string;
  description: string | null;
  stargazerCount: number;
  forkCount: number;
  primaryLanguage: string | null;
  updatedAt: string;
}

interface Highlight {
  type: "new_repo" | "trending_repo" | "topic_activity";
  repository: Repository;
  topic?: Topic;
  reason: string;
  score: number;
  createdAt: string;
}

const CollectionsScreen = ({ navigation }: Props) => {
  const [timeframe, setTimeframe] = useState<"today" | "week" | "month">("week");
  const [sortBy, setSortBy] = useState<TopicSortOption>("recent");

  // Fetch followed topics
  const { data: followedData, isLoading: followedLoading, error: followedError } = useQuery({
    queryKey: ["followed-topics"],
    queryFn: async (): Promise<{ topics: Topic[] }> => {
      try {
        console.log("[CollectionsScreen] Fetching followed topics...");
        const result = await api.get<{ topics: Topic[] }>("/api/user/followed-topics");
        console.log(`[CollectionsScreen] Received ${result.topics?.length || 0} followed topics`);
        return result;
      } catch (error) {
        console.error("[CollectionsScreen] Error fetching followed topics:", error);
        // Return empty array if not authenticated or no data
        return { topics: [] };
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10, // Cache for 10 minutes
    retry: 1, // Only retry once on failure
  });

  // Sort topics based on selected option
  const sortedTopics = useMemo(() => {
    if (!followedData?.topics) return [];

    const topics = [...followedData.topics];

    switch (sortBy) {
      case "alphabetical":
        return topics.sort((a, b) => a.displayName.localeCompare(b.displayName));
      case "repos":
        return topics.sort((a, b) => b.repoCount - a.repoCount);
      case "trending":
        return topics.sort((a, b) => b.trendingScore - a.trendingScore);
      case "recent":
        return topics; // GitHub API returns topics sorted by most starred repos count
      default:
        return topics;
    }
  }, [followedData?.topics, sortBy]);

  // Fetch highlights
  const { data: highlightsData, isLoading: highlightsLoading } = useQuery({
    queryKey: ["highlights", timeframe],
    queryFn: async (): Promise<{ highlights: Highlight[] }> => {
      try {
        return await api.get<{ highlights: Highlight[] }>(`/api/user/highlights?timeframe=${timeframe}&limit=10`);
      } catch (error) {
        return { highlights: [] };
      }
    },
    staleTime: 1000 * 60 * 10,
    enabled: (followedData?.topics?.length ?? 0) > 0,
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <View className="flex-1 bg-background">
      {/* Header */}
      <View className="pt-16 pb-6 px-5 bg-card border-b border-border">
        <Text className="text-foreground text-3xl font-bold mb-2">Following</Text>
        <Text className="text-muted-foreground text-base">
          Topics you&apos;re following
        </Text>
      </View>

      {/* Sort Options - Only show if user has followed topics */}
      {followedData?.topics && followedData.topics.length > 0 && (
        <View className="px-5 py-4 bg-background border-b border-border">
          <Text className="text-muted-foreground text-sm mb-3">Sort by</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-3">
              {[
                { value: "recent" as const, label: "Recently Followed", icon: Clock },
                { value: "alphabetical" as const, label: "A-Z", icon: ArrowDownAZ },
                { value: "repos" as const, label: "Most Repos", icon: GitFork },
                { value: "trending" as const, label: "Trending", icon: TrendingUp },
              ].map((option) => {
                const Icon = option.icon;
                const isActive = sortBy === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSortBy(option.value);
                    }}
                  >
                    <View
                      className={`flex-row items-center justify-center py-2.5 px-4 rounded-lg border ${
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
          </ScrollView>
        </View>
      )}

      {/* Content */}
      {followedLoading ? (
        <View className="flex-1 justify-center items-center px-8">
          <ActivityIndicator size="large" color="#7c0051" />
          <Text className="text-foreground text-lg font-bold mt-4 text-center">
            Loading Your Topics
          </Text>
          <Text className="text-muted-foreground text-center mt-2">
            Analyzing your starred repositories...{'\n'}This may take up to a minute for large collections
          </Text>
        </View>
      ) : followedData?.topics && followedData.topics.length > 0 ? (
        <FlashList
          data={sortedTopics}
          renderItem={({ item }) => (
            <View className="px-5 mb-3">
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  navigation.navigate("TopicDetailScreen", { topicName: item.name });
                }}
              >
                <View className="rounded-lg p-4 bg-card border border-border">
                  {/* Following Badge */}
                  <View className="absolute top-3 right-3">
                    <View className="bg-primary rounded-full px-3 py-1 flex-row items-center">
                      <Heart size={12} color="#fff" fill="#fff" />
                      <Text className="text-white text-xs font-bold ml-1">Following</Text>
                    </View>
                  </View>

                  {/* Topic Name */}
                  <View className="flex-row items-center mb-2 pr-24">
                    <Hash size={20} color="#7c0051" />
                    <Text className="text-foreground text-xl font-bold ml-2">{item.displayName}</Text>
                  </View>

                  {/* Description */}
                  {item.description && (
                    <Text className="text-muted-foreground text-sm mb-3" numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}

                  {/* Stats */}
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <TrendingUp size={16} color="#7c0051" />
                      <Text className="text-primary font-bold ml-2">
                        {item.trendingScore.toFixed(1)}
                      </Text>
                      <Text className="text-muted-foreground text-xs ml-1">trending score</Text>
                    </View>
                    <Text className="text-muted-foreground text-sm">
                      {formatNumber(item.repoCount)} repos
                    </Text>
                  </View>
                </View>
              </Pressable>
            </View>
          )}
          ListHeaderComponent={
            highlightsData?.highlights && highlightsData.highlights.length > 0 ? (
              <View className="px-5 pt-6 pb-4">
                <View className="flex-row items-center justify-between mb-4">
                  <View className="flex-row items-center">
                    <Sparkles size={20} color="#7c0051" />
                    <Text className="text-foreground text-xl font-bold ml-2">Highlights</Text>
                  </View>

                  {/* Timeframe Selector */}
                  <View className="flex-row border border-border rounded-lg overflow-hidden">
                    {(["today", "week", "month"] as const).map((t) => (
                      <Pressable
                        key={t}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setTimeframe(t);
                        }}
                        className={`px-3 py-1.5 ${timeframe === t ? "bg-primary" : "bg-card"}`}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            timeframe === t ? "text-white" : "text-muted-foreground"
                          }`}
                        >
                          {t === "today" ? "Today" : t === "week" ? "Week" : "Month"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {highlightsLoading ? (
                  <View className="py-8 items-center">
                    <ActivityIndicator size="small" color="#7c0051" />
                  </View>
                ) : (
                  <View>
                    {highlightsData.highlights.slice(0, 5).map((highlight, index) => (
                      <Pressable
                        key={`${highlight.repository.id}-${highlight.type}-${index}`}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                          navigation.navigate("RepoDetailScreen", {
                            id: highlight.repository.nameWithOwner,
                          });
                        }}
                        className="mb-3"
                      >
                        <View className="rounded-lg p-4 bg-card border border-border">
                          {/* Type Badge */}
                          <View className="flex-row items-center mb-2">
                            {highlight.type === "new_repo" && (
                              <View className="bg-green-600 rounded-full px-2 py-1">
                                <Text className="text-white text-xs font-bold">NEW</Text>
                              </View>
                            )}
                            {highlight.type === "trending_repo" && (
                              <View className="bg-orange-600 rounded-full px-2 py-1">
                                <Text className="text-white text-xs font-bold">TRENDING</Text>
                              </View>
                            )}
                            {highlight.type === "topic_activity" && (
                              <View className="bg-blue-600 rounded-full px-2 py-1">
                                <Text className="text-white text-xs font-bold">ACTIVE</Text>
                              </View>
                            )}
                            {highlight.topic && (
                              <Text className="text-muted-foreground text-xs ml-2">
                                in {highlight.topic.displayName}
                              </Text>
                            )}
                          </View>

                          {/* Repository Name */}
                          <Text className="text-foreground text-lg font-bold mb-1">
                            {highlight.repository.nameWithOwner}
                          </Text>

                          {/* Description */}
                          {highlight.repository.description && (
                            <Text className="text-muted-foreground text-sm mb-3" numberOfLines={2}>
                              {highlight.repository.description}
                            </Text>
                          )}

                          {/* Reason */}
                          <Text className="text-primary text-sm font-semibold mb-2">
                            {highlight.reason}
                          </Text>

                          {/* Stats */}
                          <View className="flex-row items-center">
                            <Star size={14} color="#7c0051" />
                            <Text className="text-muted-foreground text-xs ml-1 mr-3">
                              {formatNumber(highlight.repository.stargazerCount)}
                            </Text>
                            {highlight.repository.primaryLanguage && (
                              <>
                                <View className="w-2 h-2 rounded-full bg-primary mr-1.5" />
                                <Text className="text-muted-foreground text-xs">
                                  {highlight.repository.primaryLanguage}
                                </Text>
                              </>
                            )}
                          </View>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}

                {/* Your Topics Section Header */}
                <View className="flex-row items-center mt-6 mb-4">
                  <Heart size={20} color="#7c0051" fill="#7c0051" />
                  <Text className="text-foreground text-xl font-bold ml-2">
                    Your Topics ({sortedTopics.length})
                  </Text>
                </View>
              </View>
            ) : (
              <View className="px-5 pt-4 pb-4">
                <View className="flex-row items-center mb-4">
                  <Heart size={20} color="#7c0051" fill="#7c0051" />
                  <Text className="text-foreground text-xl font-bold ml-2">
                    Your Topics ({sortedTopics.length})
                  </Text>
                </View>
              </View>
            )
          }
          estimatedItemSize={140}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-8">
          <Heart size={64} color="#374151" />
          <Text className="text-foreground text-xl font-bold mt-4 text-center">
            No Followed Topics Yet
          </Text>
          <Text className="text-muted-foreground text-center mt-2 mb-6">
            Start following topics to see them here and get personalized highlights
          </Text>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate("SecondTab");
            }}
            className="bg-primary px-6 py-3 rounded-lg mb-3"
          >
            <View className="flex-row items-center">
              <Hash size={18} color="#fff" />
              <Text className="text-white font-bold ml-2">Explore Topics</Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("LoginModalScreen");
            }}
            className="px-6 py-3 rounded-lg border border-border"
          >
            <View className="flex-row items-center">
              <LogIn size={18} color="#7c0051" />
              <Text className="text-primary font-semibold ml-2">Sign In</Text>
            </View>
          </Pressable>
        </View>
      )}
    </View>
  );
};

export default CollectionsScreen;
