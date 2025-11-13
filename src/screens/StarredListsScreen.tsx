import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Star, Folder, Code2, ChevronRight, GitFork, TrendingUp } from "lucide-react-native";
import { FlashList } from "@shopify/flash-list";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/types";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import * as Haptics from "expo-haptics";

type Props = NativeStackScreenProps<RootStackParamList, "StarredListsScreen">;

interface Repository {
  id: string;
  nameWithOwner: string;
  description: string | null;
  stars: number;
  language: string | null;
}

interface TopicGroup {
  topic: string;
  repoCount: number;
  repositories: Repository[];
}

export default function StarredListsScreen({ navigation }: Props) {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"topics" | "paginated">("topics");

  // Fetch starred repos organized by topic
  const {
    data: byTopicData,
    isLoading: isLoadingByTopic,
    refetch: refetchByTopic,
    isRefetching: isRefetchingByTopic,
  } = useQuery({
    queryKey: ["starred-by-topic"],
    queryFn: async (): Promise<{ topicGroups: TopicGroup[]; totalRepos: number }> => {
      return await api.get("/api/github-browse/starred/by-topic");
    },
    enabled: viewMode === "topics",
  });

  // Fetch paginated starred repos
  const {
    data: paginatedData,
    isLoading: isLoadingPaginated,
    refetch: refetchPaginated,
    isRefetching: isRefetchingPaginated,
  } = useQuery({
    queryKey: ["starred-paginated"],
    queryFn: async (): Promise<{
      repositories: {
        id: string;
        nameWithOwner: string;
        description: string | null;
        stargazerCount: number;
        forkCount: number;
        primaryLanguage: string | null;
      }[];
      pageInfo: {
        hasNextPage: boolean;
        endCursor: string | null;
      };
    }> => {
      return await api.get("/api/github-browse/starred/paginated?limit=50");
    },
    enabled: viewMode === "paginated",
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const handleRepoPress = (nameWithOwner: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("RepoDetailScreen", { id: nameWithOwner });
  };

  const handleRefresh = () => {
    if (viewMode === "topics") {
      refetchByTopic();
    } else {
      refetchPaginated();
    }
  };

  const isLoading = viewMode === "topics" ? isLoadingByTopic : isLoadingPaginated;
  const isRefreshing = viewMode === "topics" ? isRefetchingByTopic : isRefetchingPaginated;

  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f" }}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        {/* Header */}
        <View className="px-5 py-4 bg-card border-b border-border">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
            className="mb-3"
          >
            <Text className="text-primary text-sm font-semibold">← Back</Text>
          </Pressable>

          <View className="flex-row items-center mb-2">
            <Star size={28} color="#7c0051" fill="#7c0051" />
            <Text className="text-foreground text-3xl font-bold ml-2">Starred Repos</Text>
          </View>
          <Text className="text-muted-foreground text-sm">
            {viewMode === "topics"
              ? `Organized into ${byTopicData?.topicGroups.length || 0} topics`
              : `${paginatedData?.repositories.length || 0} repositories`}
          </Text>
        </View>

        {/* View Mode Toggle */}
        <View className="px-5 py-3 bg-background border-b border-border">
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setViewMode("topics");
                setSelectedTopic(null);
              }}
              className="flex-1"
            >
              <View
                className={`px-4 py-2 rounded-lg flex-row items-center justify-center ${
                  viewMode === "topics" ? "bg-primary" : "bg-secondary"
                } border border-border`}
              >
                <Folder size={16} color={viewMode === "topics" ? "#ffffff" : "#9ca3af"} />
                <Text
                  className={`text-sm font-semibold ml-2 ${
                    viewMode === "topics" ? "text-white" : "text-muted-foreground"
                  }`}
                >
                  By Topic
                </Text>
              </View>
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setViewMode("paginated");
              }}
              className="flex-1"
            >
              <View
                className={`px-4 py-2 rounded-lg flex-row items-center justify-center ${
                  viewMode === "paginated" ? "bg-primary" : "bg-secondary"
                } border border-border`}
              >
                <TrendingUp size={16} color={viewMode === "paginated" ? "#ffffff" : "#9ca3af"} />
                <Text
                  className={`text-sm font-semibold ml-2 ${
                    viewMode === "paginated" ? "text-white" : "text-muted-foreground"
                  }`}
                >
                  All Repos
                </Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* Content */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#7c0051" />
            <Text className="text-muted-foreground text-sm mt-3">Loading starred repos...</Text>
          </View>
        ) : viewMode === "topics" && !selectedTopic ? (
          // Topic Groups View
          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor="#7c0051"
              />
            }
          >
            <View className="p-5">
              {byTopicData?.topicGroups.map((group) => (
                <Pressable
                  key={group.topic}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setSelectedTopic(group.topic);
                  }}
                  className="mb-3"
                >
                  <View className="rounded-lg p-4 bg-card border border-border flex-row items-center justify-between">
                    <View className="flex-1">
                      <View className="flex-row items-center mb-1">
                        <Folder size={16} color="#7c0051" />
                        <Text className="text-foreground text-base font-bold ml-2">
                          {group.topic}
                        </Text>
                      </View>
                      <Text className="text-muted-foreground text-sm">
                        {group.repoCount} {group.repoCount === 1 ? "repository" : "repositories"}
                      </Text>
                    </View>
                    <ChevronRight size={20} color="#9ca3af" />
                  </View>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        ) : viewMode === "topics" && selectedTopic ? (
          // Single Topic Repos View
          <View className="flex-1">
            <View className="px-5 py-3 bg-card border-b border-border">
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedTopic(null);
                }}
              >
                <Text className="text-primary text-sm font-semibold">← Back to Topics</Text>
              </Pressable>
            </View>
            <FlashList
              data={
                byTopicData?.topicGroups.find((g) => g.topic === selectedTopic)?.repositories || []
              }
              estimatedItemSize={100}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleRepoPress(item.nameWithOwner)}
                  className="px-5 mb-3"
                >
                  <View className="rounded-lg p-4 bg-card border border-border">
                    <Text className="text-primary text-sm font-bold mb-1">
                      {item.nameWithOwner}
                    </Text>
                    {item.description && (
                      <Text className="text-muted-foreground text-sm mb-3" numberOfLines={2}>
                        {item.description}
                      </Text>
                    )}
                    <View className="flex-row items-center gap-4">
                      {item.language && (
                        <View className="flex-row items-center">
                          <Code2 size={14} color="#9ca3af" />
                          <Text className="text-muted-foreground text-xs ml-1">{item.language}</Text>
                        </View>
                      )}
                      <View className="flex-row items-center">
                        <Star size={14} color="#9ca3af" />
                        <Text className="text-muted-foreground text-xs ml-1">
                          {formatNumber(item.stars)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              )}
            />
          </View>
        ) : (
          // Paginated All Repos View
          <FlashList
            data={paginatedData?.repositories || []}
            estimatedItemSize={120}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor="#7c0051"
              />
            }
            renderItem={({ item }) => (
              <Pressable onPress={() => handleRepoPress(item.nameWithOwner)} className="px-5 mb-3">
                <View className="rounded-lg p-4 bg-card border border-border">
                  <Text className="text-primary text-sm font-bold mb-1">{item.nameWithOwner}</Text>
                  {item.description && (
                    <Text className="text-muted-foreground text-sm mb-3" numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}
                  <View className="flex-row items-center gap-4">
                    {item.primaryLanguage && (
                      <View className="flex-row items-center">
                        <Code2 size={14} color="#9ca3af" />
                        <Text className="text-muted-foreground text-xs ml-1">
                          {item.primaryLanguage}
                        </Text>
                      </View>
                    )}
                    <View className="flex-row items-center">
                      <Star size={14} color="#9ca3af" />
                      <Text className="text-muted-foreground text-xs ml-1">
                        {formatNumber(item.stargazerCount)}
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <GitFork size={14} color="#9ca3af" />
                      <Text className="text-muted-foreground text-xs ml-1">
                        {formatNumber(item.forkCount)}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            )}
          />
        )}
      </SafeAreaView>
    </View>
  );
}
