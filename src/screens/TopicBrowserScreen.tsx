import React, { useState } from "react";
import { View, Text, TextInput, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Search, Filter, Star, GitFork, Clock, Code2, X } from "lucide-react-native";
import { FlashList } from "@shopify/flash-list";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/types";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useGitHubClient } from "@/lib/githubClient";
import * as Haptics from "expo-haptics";
import { TopicCardSkeleton } from "@/components/SkeletonLoader";

type Props = NativeStackScreenProps<RootStackParamList, "TopicBrowserScreen">;

interface TopicMetadata {
  name: string;
  displayName: string;
  description: string | null;
  featured: boolean;
  repositoryCount: number;
}

interface Repository {
  id: string;
  nameWithOwner: string;
  description: string | null;
  stargazerCount: number;
  forkCount: number;
  primaryLanguage: string | null;
  updatedAt: string;
}

const LANGUAGES = [
  "All",
  "JavaScript",
  "TypeScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "Ruby",
  "Swift",
  "Kotlin",
];

const SORT_OPTIONS = [
  { value: "stars", label: "Most Stars", icon: Star },
  { value: "forks", label: "Most Forks", icon: GitFork },
  { value: "updated", label: "Recently Updated", icon: Clock },
];

const MIN_STARS_OPTIONS = [
  { value: null, label: "Any" },
  { value: 100, label: "100+" },
  { value: 1000, label: "1K+" },
  { value: 10000, label: "10K+" },
];

export default function TopicBrowserScreen({ route, navigation }: Props) {
  const { topicName } = route.params;
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const [selectedSort, setSelectedSort] = useState("stars");
  const [selectedMinStars, setSelectedMinStars] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const githubClient = useGitHubClient();

  // Fetch topic metadata from backend (still needed for our database)
  const { data: topicData } = useQuery({
    queryKey: ["topic-metadata", topicName],
    queryFn: async (): Promise<TopicMetadata> => {
      return await api.get(`/api/github-browse/topics/${topicName}/metadata`);
    },
  });

  // Fetch filtered repositories DIRECTLY from GitHub API
  const { data: reposData, isLoading } = useQuery({
    queryKey: ["topic-repos-enhanced", topicName, selectedLanguage, selectedSort, selectedMinStars],
    queryFn: async (): Promise<{ repositories: Repository[]; total: number }> => {
      const result = await githubClient.fetchTopicRepos(topicName, {
        sort: selectedSort as 'stars' | 'forks' | 'updated',
        language: selectedLanguage !== "All" ? selectedLanguage : undefined,
        minStars: selectedMinStars || undefined,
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
      };
    },
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const handleRepoPress = (repo: Repository) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const [owner, name] = repo.nameWithOwner.split("/");
    navigation.navigate("RepoDetailScreen", { id: repo.nameWithOwner });
  };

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

          <Text className="text-foreground text-3xl font-bold mb-1">
            {topicData?.displayName || topicName}
          </Text>
          {topicData?.description && (
            <Text className="text-muted-foreground text-sm mb-2">{topicData.description}</Text>
          )}
          <Text className="text-muted-foreground text-sm">
            {formatNumber(topicData?.repositoryCount || 0)} repositories
          </Text>
        </View>

        {/* Filter Toggle Button */}
        <View className="px-5 py-3 bg-background border-b border-border">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowFilters(!showFilters);
            }}
            className="flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <Filter size={16} color="#7c0051" />
              <Text className="text-foreground text-sm font-semibold ml-2">Filters</Text>
            </View>
            <Text className="text-muted-foreground text-xs">
              {selectedLanguage !== "All" && `${selectedLanguage} • `}
              {SORT_OPTIONS.find((s) => s.value === selectedSort)?.label}
              {selectedMinStars && ` • ${selectedMinStars}+ stars`}
            </Text>
          </Pressable>
        </View>

        {/* Filters Panel */}
        {showFilters && (
          <View className="bg-card border-b border-border px-5 py-4">
            {/* Sort Options */}
            <Text className="text-foreground text-sm font-semibold mb-2">Sort By</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
              <View className="flex-row gap-2">
                {SORT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedSort(option.value);
                      }}
                    >
                      <View
                        className={`px-4 py-2 rounded-lg flex-row items-center ${
                          selectedSort === option.value ? "bg-primary" : "bg-secondary"
                        } border border-border`}
                      >
                        <Icon
                          size={14}
                          color={selectedSort === option.value ? "#ffffff" : "#9ca3af"}
                        />
                        <Text
                          className={`text-sm font-semibold ml-2 ${
                            selectedSort === option.value ? "text-white" : "text-muted-foreground"
                          }`}
                        >
                          {option.label}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            {/* Language Filter */}
            <Text className="text-foreground text-sm font-semibold mb-2">Language</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
              <View className="flex-row gap-2">
                {LANGUAGES.map((lang) => (
                  <Pressable
                    key={lang}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedLanguage(lang);
                    }}
                  >
                    <View
                      className={`px-4 py-2 rounded-lg ${
                        selectedLanguage === lang ? "bg-primary" : "bg-secondary"
                      } border border-border`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          selectedLanguage === lang ? "text-white" : "text-muted-foreground"
                        }`}
                      >
                        {lang}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {/* Minimum Stars */}
            <Text className="text-foreground text-sm font-semibold mb-2">Minimum Stars</Text>
            <View className="flex-row gap-2">
              {MIN_STARS_OPTIONS.map((option) => (
                <Pressable
                  key={option.label}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedMinStars(option.value);
                  }}
                >
                  <View
                    className={`px-4 py-2 rounded-lg ${
                      selectedMinStars === option.value ? "bg-primary" : "bg-secondary"
                    } border border-border`}
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        selectedMinStars === option.value ? "text-white" : "text-muted-foreground"
                      }`}
                    >
                      {option.label}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Repository List */}
        {isLoading ? (
          <View className="flex-1 pt-5">
            {[...Array(5)].map((_, i) => (
              <TopicCardSkeleton key={i} />
            ))}
          </View>
        ) : reposData?.repositories && reposData.repositories.length > 0 ? (
          <FlashList
            data={reposData.repositories}
            estimatedItemSize={120}
            renderItem={({ item }) => (
              <Pressable onPress={() => handleRepoPress(item)} className="px-5 mb-3">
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
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <Search size={48} color="#6b7280" />
            <Text className="text-foreground text-xl font-bold mt-4 mb-2 text-center">
              No Repositories Found
            </Text>
            <Text className="text-muted-foreground text-sm text-center">
              Try adjusting your filters to see more results
            </Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
