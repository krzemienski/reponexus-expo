import React from "react";
import { View, Text, Pressable, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { Eye, ArrowLeft } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { RootStackScreenProps } from "@/navigation/types";
import type { CustomView, Repository } from "@/shared/contracts";
import { RepoCard } from "@/components/RepoCard";

type Props = RootStackScreenProps<"CustomViewDetailScreen">;

const CustomViewDetailScreen = ({ navigation, route }: Props) => {
  const { viewId } = route.params;

  // Get the view details
  const { data: viewData, isLoading: isLoadingView } = useQuery({
    queryKey: ["custom-view", viewId],
    queryFn: async () => {
      return await api.get<{ view: CustomView }>(`/api/custom-views/${viewId}`);
    },
  });

  // Get repositories for this view
  const { data: reposData, isLoading: isLoadingRepos, refetch, isRefetching } = useQuery({
    queryKey: ["custom-view-repos", viewId],
    queryFn: async () => {
      // Track usage
      await api.post(`/api/custom-views/${viewId}/track-usage`, {});

      return await api.get<{ repositories: Repository[]; total: number; hasMore: boolean }>(
        `/api/custom-views/${viewId}/repositories?limit=30`
      );
    },
    enabled: !!viewData?.view,
  });

  const view = viewData?.view;
  const repositories = reposData?.repositories ?? [];

  if (isLoadingView) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#7c0051" />
      </View>
    );
  }

  if (!view) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <Text className="text-foreground text-lg">View not found</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top"]} className="bg-card">
        <View className="px-5 pb-5 bg-card border-b border-border">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
            className="flex-row items-center mb-4"
          >
            <ArrowLeft size={24} color="#7c0051" />
            <Text className="text-primary text-base font-semibold ml-2">Back</Text>
          </Pressable>

          <View className="flex-row items-center mb-2">
            {view.icon && <Text className="text-3xl mr-3">{view.icon}</Text>}
            <Text className="text-foreground text-2xl font-bold flex-1">
              {view.name}
            </Text>
          </View>

          {view.description && (
            <Text className="text-muted-foreground text-sm mb-3">
              {view.description}
            </Text>
          )}

          {/* Filters Display */}
          <View className="bg-background rounded-lg p-3 mt-2">
            <Text className="text-muted-foreground text-xs font-semibold mb-2">
              Active Filters:
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {view.filters.topics && view.filters.topics.length > 0 && (
                <View className="bg-primary/10 rounded-full px-3 py-1">
                  <Text className="text-primary text-xs">
                    {view.filters.topics.slice(0, 3).join(", ")}
                    {view.filters.topics.length > 3 && ` +${view.filters.topics.length - 3}`}
                  </Text>
                </View>
              )}
              {view.filters.languages && view.filters.languages.length > 0 && (
                <View className="bg-secondary/70 rounded-full px-3 py-1">
                  <Text className="text-muted-foreground text-xs">
                    {view.filters.languages.join(", ")}
                  </Text>
                </View>
              )}
              {view.filters.minStars && (
                <View className="bg-secondary/70 rounded-full px-3 py-1">
                  <Text className="text-muted-foreground text-xs">
                    ⭐ {view.filters.minStars.toLocaleString()}+
                  </Text>
                </View>
              )}
              {view.filters.sortOrder && (
                <View className="bg-secondary/70 rounded-full px-3 py-1">
                  <Text className="text-muted-foreground text-xs">
                    Sort: {view.filters.sortOrder}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {reposData && (
            <Text className="text-muted-foreground text-sm mt-3">
              {reposData.total} repositories found
            </Text>
          )}
        </View>
      </SafeAreaView>

      {isLoadingRepos ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7c0051" />
        </View>
      ) : repositories.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Eye size={64} color="#6b7280" />
          <Text className="text-foreground text-xl font-bold mt-4 text-center">
            No Repositories Found
          </Text>
          <Text className="text-muted-foreground text-sm text-center mt-2">
            Try adjusting your filters to see more results
          </Text>
        </View>
      ) : (
        <FlashList
          data={repositories}
          renderItem={({ item }) => (
            <View className="px-4 mb-4">
              <RepoCard
                repo={item}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  navigation.navigate("RepoDetailScreen", { id: item.nameWithOwner });
                }}
              />
            </View>
          )}
          estimatedItemSize={200}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor="#7c0051"
            />
          }
        />
      )}
    </View>
  );
};

export default CustomViewDetailScreen;
