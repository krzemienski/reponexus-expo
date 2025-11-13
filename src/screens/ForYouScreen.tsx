import React, { useEffect } from "react";
import { View, Text, ActivityIndicator, RefreshControl, Pressable } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Sparkles, TrendingUp, Hash, RefreshCw, LogIn, Star, GitBranch, Code2 } from "lucide-react-native";
import type { BottomTabScreenProps } from "@/navigation/types";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import * as Haptics from 'expo-haptics';
import { TopicCardSkeleton } from "@/components/SkeletonLoader";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/lib/useSession";

type Props = BottomTabScreenProps<"ForYouTab">;

interface Recommendation {
  entityType: 'topic' | 'repository';
  entityId: string;
  entityName: string;
  score: number;
  reason: string;
  metadata?: Record<string, any>;
}

const ForYouScreen = ({ navigation }: Props) => {
  const { data: session, isPending: isSessionLoading } = useSession();

  const { data, isLoading, refetch, isRefetching, error } = useQuery({
    queryKey: ["recommendations", "topics"],
    queryFn: async (): Promise<{ recommendations: Recommendation[]; cached: boolean }> => {
      return await api.get<{ recommendations: Recommendation[]; cached: boolean }>("/api/recommendations/topics?limit=30");
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
    enabled: !!session, // Only fetch if user is authenticated
  });

  const handleRegenerate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await api.get("/api/recommendations/topics?regenerate=true&limit=30");
      refetch();
    } catch (error) {
      console.error("Failed to regenerate recommendations:", error);
    }
  };

  const getIconForMethod = (metadata?: Record<string, any>) => {
    const method = metadata?.method;
    if (method === 'collaborative-filtering') return '👥';
    if (method === 'content-based') return '🎯';
    if (method === 'trending') return '🔥';
    return '✨';
  };

  const handleItemPress = (item: Recommendation) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (item.entityType === 'topic') {
      console.log("[ForYouScreen] Navigating to topic:", item.entityId);
      navigation.navigate("TopicDetailScreen", { topicName: item.entityId });
    } else if (item.entityType === 'repository') {
      console.log("[ForYouScreen] Navigating to repo:", item.entityId);
      navigation.navigate("RepoDetailScreen", { id: item.entityId });
    }
  };

  // Show sign-in prompt if not authenticated
  if (!session && !isSessionLoading) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top']} className="bg-card">
          {/* Header */}
          <View className="pb-6 px-5 bg-card border-b border-border">
            <View className="flex-row items-center">
              <Sparkles size={28} color="#7c0051" />
              <Text className="text-foreground text-3xl font-bold ml-2">For You</Text>
            </View>
          </View>
        </SafeAreaView>
        <View className="flex-1 items-center justify-center px-8">
          <LogIn size={64} color="#7c0051" />
          <Text className="text-foreground text-2xl font-bold mt-6 text-center">
            Sign In for Personalized Recommendations
          </Text>
          <Text className="text-muted-foreground text-base text-center mt-3 leading-6">
            Connect your GitHub account to get AI-powered topic recommendations based on your starred repositories and interests.
          </Text>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate("LoginModalScreen");
            }}
            className="mt-8 bg-primary py-4 px-8 rounded-lg"
          >
            <Text className="text-white font-bold text-base">Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("HomeTab");
            }}
            className="mt-4"
          >
            <Text className="text-primary text-sm font-semibold">Browse Trending Topics</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (isLoading || isSessionLoading) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top']} className="bg-card">
          {/* Header */}
          <View className="pb-6 px-5 bg-card border-b border-border">
            <View className="flex-row items-center">
              <Sparkles size={28} color="#7c0051" />
              <Text className="text-foreground text-3xl font-bold ml-2">For You</Text>
            </View>
          </View>
        </SafeAreaView>
        <View className="flex-1">
          <View className="pt-5">
            {[...Array(5)].map((_, i) => (
              <TopicCardSkeleton key={i} />
            ))}
          </View>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top']} className="bg-card">
          {/* Header */}
          <View className="pb-6 px-5 bg-card border-b border-border">
            <View className="flex-row items-center">
              <Sparkles size={28} color="#7c0051" />
              <Text className="text-foreground text-3xl font-bold ml-2">For You</Text>
            </View>
          </View>
        </SafeAreaView>
        <View className="flex-1 items-center justify-center px-8">
          <Sparkles size={48} color="#374151" />
          <Text className="text-muted-foreground text-center mt-4">
            Failed to load recommendations
          </Text>
          <Text className="text-muted-foreground text-sm text-center mt-2">
            {error instanceof Error ? error.message : "Unknown error"}
          </Text>
          <Pressable
            onPress={() => refetch()}
            className="mt-6 bg-primary py-3 px-6 rounded-lg"
          >
            <Text className="text-white font-bold">Try Again</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const recommendations = data?.recommendations || [];

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} className="bg-card">
        {/* Header */}
        <View className="pb-6 px-5 bg-card border-b border-border">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Sparkles size={28} color="#7c0051" />
              <Text className="text-foreground text-3xl font-bold ml-2">For You</Text>
            </View>
            <Pressable onPress={handleRegenerate}>
              <RefreshCw size={24} color="#7c0051" />
            </Pressable>
          </View>
          <Text className="text-muted-foreground text-base mb-2">
            {data?.cached
              ? "Personalized recommendations based on your GitHub activity"
              : "Fresh recommendations just for you"}
          </Text>
          {recommendations.length > 0 && (
            <Text className="text-muted-foreground text-sm">
              {recommendations.filter(r => r.entityType === 'topic').length} topics • {recommendations.filter(r => r.entityType === 'repository').length} repositories
            </Text>
          )}
        </View>
      </SafeAreaView>

        {/* Recommendations List */}
        {recommendations.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <Sparkles size={64} color="#374151" />
            <Text className="text-foreground text-xl font-bold mt-4 text-center">
              Star some repos on GitHub to get personalized recommendations
            </Text>
            <Text className="text-muted-foreground text-center mt-2">
              We&apos;ll analyze your starred repos to suggest topics you might like
            </Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate("HomeTab");
              }}
              className="mt-6 bg-primary py-3 px-6 rounded-lg"
            >
              <Text className="text-white font-bold">Explore Topics</Text>
            </Pressable>
          </View>
        ) : (
          <FlashList
            data={recommendations}
            renderItem={({ item, index }) => (
              <Pressable
                onPress={() => handleItemPress(item)}
                className="px-5 mb-4"
              >
                <View className="rounded-xl p-5 bg-card border-2 border-border">
                  {/* Recommendation Method Badge */}
                  <View className="absolute top-4 right-4 flex-row items-center bg-primary/10 rounded-full px-3 py-1.5">
                    <Text className="text-sm">{getIconForMethod(item.metadata)}</Text>
                    <Text className="text-primary text-xs font-bold ml-1">
                      {item.metadata?.method === 'collaborative-filtering' && 'Similar Users'}
                      {item.metadata?.method === 'content-based' && (item.entityType === 'repository' ? 'For You' : 'Related')}
                      {item.metadata?.method === 'trending' && 'Trending'}
                      {item.metadata?.method === 'fallback' && 'Popular'}
                      {!item.metadata?.method && 'Recommended'}
                    </Text>
                  </View>

                  {/* Entity Type & Name */}
                  <View className="mb-3 pr-24">
                    {item.entityType === 'topic' ? (
                      <>
                        <View className="flex-row items-center mb-1">
                          <Hash size={18} color="#7c0051" />
                          <Text className="text-muted-foreground text-xs font-semibold ml-1 uppercase">Topic</Text>
                        </View>
                        <Text className="text-foreground text-2xl font-bold">
                          {item.entityName}
                        </Text>
                      </>
                    ) : (
                      <>
                        <View className="flex-row items-center mb-1">
                          <GitBranch size={18} color="#7c0051" />
                          <Text className="text-muted-foreground text-xs font-semibold ml-1 uppercase">Repository</Text>
                        </View>
                        <Text className="text-foreground text-xl font-bold leading-6">
                          {item.entityName}
                        </Text>
                      </>
                    )}
                  </View>

                  {/* Repository Description */}
                  {item.entityType === 'repository' && item.metadata?.description && (
                    <Text className="text-muted-foreground text-sm mb-3 leading-5" numberOfLines={3}>
                      {item.metadata.description}
                    </Text>
                  )}

                  {/* Repository Metadata */}
                  {item.entityType === 'repository' && (
                    <View className="flex-row items-center gap-2 mb-3 flex-wrap">
                      {item.metadata?.language && (
                        <View className="bg-primary/10 rounded-full px-3 py-1.5 flex-row items-center">
                          <Code2 size={14} color="#7c0051" />
                          <Text className="text-sm text-foreground font-semibold ml-1">
                            {item.metadata.language}
                          </Text>
                        </View>
                      )}
                      {item.metadata?.stars && (
                        <View className="bg-primary/10 rounded-full px-3 py-1.5 flex-row items-center">
                          <Star size={14} color="#7c0051" />
                          <Text className="text-sm text-foreground font-semibold ml-1">
                            {item.metadata.stars.toLocaleString()}
                          </Text>
                        </View>
                      )}
                      {item.metadata?.topics && Array.isArray(item.metadata.topics) && item.metadata.topics.length > 0 && (
                        <View className="bg-secondary/70 rounded-full px-3 py-1.5 flex-row items-center">
                          <Hash size={14} color="#7c0051" />
                          <Text className="text-sm text-muted-foreground ml-1">
                            {item.metadata.topics.slice(0, 2).join(', ')}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Why This Recommendation - Prominent Display */}
                  <View className="bg-primary/5 rounded-lg px-4 py-3 mb-3 border border-primary/20">
                    <Text className="text-primary text-xs font-bold mb-1 uppercase tracking-wide">Why This?</Text>
                    <Text selectable className="text-foreground text-sm leading-5">{item.reason}</Text>
                  </View>

                  {/* Score Display */}
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <TrendingUp size={18} color="#7c0051" />
                      <Text className="text-primary font-bold text-lg ml-2">
                        {item.score.toFixed(1)}
                      </Text>
                      <Text className="text-muted-foreground text-xs ml-2">match score</Text>
                    </View>

                    {/* Score Bar */}
                    <View className="flex-1 ml-4 h-2 bg-secondary rounded-full overflow-hidden">
                      <View
                        className="bg-primary"
                        style={{
                          width: `${Math.min((item.score / 10) * 100, 100)}%`,
                          height: "100%",
                        }}
                      />
                    </View>
                  </View>
                </View>
              </Pressable>
            )}
            estimatedItemSize={220}
            contentContainerStyle={{ paddingTop: 20, paddingBottom: 20 }}
            refreshControl={
              <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor="#7c0051" />
            }
          />
        )}
    </View>
  );
};

export default ForYouScreen;
