import React, { useState } from "react";
import { View, Text, TextInput, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { Search, Hash, TrendingUp, Heart, RefreshCw } from "lucide-react-native";
import { FlashList } from "@shopify/flash-list";
import type { BottomTabScreenProps } from "@/navigation/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import * as Haptics from 'expo-haptics';
import { TopicCardSkeleton } from "@/components/SkeletonLoader";

type Props = BottomTabScreenProps<"SecondTab">;

interface Topic {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  repoCount: number;
  trendingScore: number;
  isFollowing?: boolean;
}

const popularTopics = [
  "javascript", "typescript", "react", "python", "machine-learning",
  "nodejs", "docker", "kubernetes", "golang", "rust",
  "artificial-intelligence", "blockchain", "web-development", "mobile", "cloud"
];

const SecondScreen = ({ navigation }: Props) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [followingStates, setFollowingStates] = useState<Record<string, boolean>>({});
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["search-topics", searchQuery],
    queryFn: async (): Promise<{ topics: Topic[] }> => {
      const query = searchQuery || "react"; // Default to react if empty
      return await api.get<{ topics: Topic[] }>(`/api/topics/search?q=${encodeURIComponent(query)}`);
    },
    staleTime: 1000 * 60 * 5,
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const handleFollowToggle = async (topicName: string, event: any) => {
    // Stop event propagation to prevent navigation
    event?.stopPropagation?.();

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const response = await api.post<{ success: boolean; isFollowing: boolean }>(`/api/topics/${topicName}/follow`);
      setFollowingStates(prev => ({ ...prev, [topicName]: response.isFollowing }));

      // Invalidate followed topics query to update the Following tab
      queryClient.invalidateQueries({ queryKey: ["followed-topics"] });
    } catch (error) {
      console.error("Failed to toggle follow:", error);
    }
  };

  return (
    <View className="flex-1 bg-background">
      {/* Header with Search */}
      <View className="pt-16 pb-4 px-5 bg-card border-b border-border">
        <Text className="text-foreground text-3xl font-bold mb-2">Explore Topics</Text>
        <Text className="text-muted-foreground text-base mb-6">
          Search and discover GitHub topics
        </Text>

        {/* Search Bar */}
        <View className="flex-row items-center bg-secondary rounded-lg px-4 py-3 mb-4 border border-border">
          <Search size={20} color="#6b7280" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search topics..."
            placeholderTextColor="#6b7280"
            className="flex-1 ml-3 text-foreground text-base"
          />
        </View>

        {/* Popular Topics */}
        <View>
          <Text className="text-muted-foreground text-sm mb-3">Popular Topics</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
            {popularTopics.map((topic) => (
              <Pressable
                key={topic}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  navigation.navigate("TopicDetailScreen", { topicName: topic });
                }}
              >
                <View className="px-4 py-2 rounded-lg flex-row items-center bg-secondary border border-border">
                  <Hash size={14} color="#7c0051" />
                  <Text className="text-foreground text-sm font-semibold ml-1">{topic}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Results */}
      {isLoading ? (
        <View className="flex-1">
          <View className="pt-5">
            {[...Array(4)].map((_, i) => (
              <TopicCardSkeleton key={i} />
            ))}
          </View>
        </View>
      ) : data?.topics && data.topics.length > 0 ? (
        <FlashList
          data={data.topics}
          renderItem={({ item, index }) => {
            const isFollowing = followingStates[item.name] ?? item.isFollowing ?? false;
            return (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  navigation.navigate("TopicDetailScreen", { topicName: item.name });
                }}
                className="px-5 mb-3"
              >
                <View className="rounded-lg p-4 bg-card border border-border">
                  {/* Follow Button - Top Right */}
                  <Pressable
                    onPress={(e) => handleFollowToggle(item.name, e)}
                    className="absolute top-3 right-3 z-10"
                  >
                    <View
                      className={`rounded-full px-3 py-1.5 flex-row items-center ${
                        isFollowing ? "bg-primary/30" : "bg-secondary"
                      }`}
                      style={isFollowing ? { borderWidth: 1, borderColor: "#7c0051" } : {}}
                    >
                      <Heart
                        size={12}
                        color={isFollowing ? "#7c0051" : "#9ca3af"}
                        fill={isFollowing ? "#7c0051" : "transparent"}
                      />
                      <Text
                        className={`text-xs font-bold ml-1 ${
                          isFollowing ? "text-primary" : "text-muted-foreground"
                        }`}
                      >
                        {isFollowing ? "Following" : "Follow"}
                      </Text>
                    </View>
                  </Pressable>

                  {/* Topic Name */}
                  <View className="flex-row items-center mb-2 pr-24">
                    <Hash size={18} color="#7c0051" />
                    <Text className="text-foreground text-lg font-bold ml-2">{item.displayName}</Text>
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
                      <TrendingUp size={14} color="#7c0051" />
                      <Text className="text-primary font-semibold ml-1 text-sm">
                        {item.trendingScore.toFixed(1)}
                      </Text>
                    </View>
                    <Text className="text-muted-foreground text-sm">
                      {formatNumber(item.repoCount)} repos
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
          estimatedItemSize={120}
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 100 }}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-8">
          <Search size={64} color="#374151" />
          <Text className="text-foreground text-xl font-bold mt-4 text-center">
            {error ? "Search Failed" : "No Topics Found"}
          </Text>
          <Text className="text-muted-foreground text-center mt-2 mb-6">
            {error ? "Unable to search topics" : `No results for "${searchQuery}"`}
          </Text>
          {error && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                refetch();
              }}
              className="bg-primary px-6 py-3 rounded-lg"
            >
              <View className="flex-row items-center">
                <RefreshCw size={18} color="#fff" />
                <Text className="text-white font-bold ml-2">Try Again</Text>
              </View>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

export default SecondScreen;
