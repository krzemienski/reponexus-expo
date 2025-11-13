import React, { useState, useEffect } from "react";
import { View, Text, RefreshControl, ActivityIndicator, Pressable, ScrollView } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Eye, Settings, Sparkles, Plus, LogIn, ChevronRight } from "lucide-react-native";
import type { BottomTabScreenProps } from "@/navigation/types";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import * as Haptics from 'expo-haptics';
import { RepoCard } from "@/components/RepoCard";
import { useSession } from "@/lib/useSession";
import type { CustomView, Repository } from "@/shared/contracts";

type Props = BottomTabScreenProps<"HomeTab">;

const HomeScreen = ({ navigation }: Props) => {
  const { data: session, isPending: isSessionLoading } = useSession();
  const [selectedViewId, setSelectedViewId] = useState<string | null>(null);

  // Get user's smart filters
  const { data: viewsData, isLoading: isLoadingViews } = useQuery({
    queryKey: ["custom-views"],
    queryFn: async () => {
      return await api.get<{ views: CustomView[] }>("/api/custom-views");
    },
    enabled: !!session,
  });

  const views = viewsData?.views ?? [];
  const currentView = views.find(v => v.id === selectedViewId) ?? views[0];

  // Auto-select first view when views load
  useEffect(() => {
    if (views.length > 0 && !selectedViewId) {
      setSelectedViewId(views[0].id);
    }
  }, [views, selectedViewId]);

  // Get repositories for selected view
  const { data: reposData, isLoading: isLoadingRepos, refetch, isRefetching } = useQuery({
    queryKey: ["custom-view-repos", currentView?.id],
    queryFn: async () => {
      if (!currentView) return { repositories: [], total: 0, hasMore: false };

      // Track usage
      await api.post(`/api/custom-views/${currentView.id}/track-usage`, {});

      return await api.get<{ repositories: Repository[]; total: number; hasMore: boolean }>(
        `/api/custom-views/${currentView.id}/repositories?limit=30`
      );
    },
    enabled: !!currentView,
  });

  const repositories = reposData?.repositories ?? [];

  // Show sign-in prompt if not authenticated
  if (!session && !isSessionLoading) {
    return (
      <View className="flex-1 bg-background">
        <View style={{ paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: 'rgba(10, 10, 15, 0.98)', borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.05)' }}>
          <Text className="text-foreground text-3xl font-bold mb-1.5">Smart Filters</Text>
          <Text className="text-muted-foreground text-sm" style={{ letterSpacing: 0.2 }}>
            Curated feeds for code and AI projects
          </Text>
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <LogIn size={64} color="#7c0051" />
          <Text className="text-foreground text-2xl font-bold mt-6 text-center">
            Sign In to Unlock Smart Filters
          </Text>
          <Text className="text-muted-foreground text-base text-center mt-3 leading-6">
            Connect your GitHub account to access curated filters and get AI-powered recommendations based on your starred repositories.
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
        </View>
      </View>
    );
  }

  // Show loading state
  if (isLoadingViews || isSessionLoading) {
    return (
      <View className="flex-1 bg-background">
        <View style={{ paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: 'rgba(10, 10, 15, 0.98)', borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.05)' }}>
          <Text className="text-foreground text-3xl font-bold mb-1.5">Smart Filters</Text>
        </View>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7c0051" />
        </View>
      </View>
    );
  }

  // Show empty state if no views
  if (views.length === 0) {
    return (
      <View className="flex-1 bg-background">
        <View style={{ paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: 'rgba(10, 10, 15, 0.98)', borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.05)' }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-foreground text-3xl font-bold mb-1.5">Smart Filters</Text>
              <Text className="text-muted-foreground text-sm" style={{ letterSpacing: 0.2 }}>
                Curated feeds for code and AI projects
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate("ManageCustomViewsScreen");
              }}
              className="bg-primary/20 rounded-lg p-2"
            >
              <Settings size={24} color="#7c0051" />
            </Pressable>
          </View>
        </View>

        <View className="flex-1 items-center justify-center px-8">
          <Eye size={64} color="#7c0051" />
          <Text className="text-foreground text-2xl font-bold mt-6 text-center">
            No Smart Filters Yet
          </Text>
          <Text className="text-muted-foreground text-base text-center mt-3 leading-6">
            Create smart filters to discover repositories by topics, languages, stars, and more. Or let AI generate filters based on your starred repos!
          </Text>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate("ManageCustomViewsScreen");
            }}
            className="mt-8 bg-primary py-4 px-8 rounded-lg flex-row items-center"
          >
            <Sparkles size={20} color="#fff" />
            <Text className="text-white font-bold text-base ml-2">Generate AI Filters</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("ManageCustomViewsScreen");
            }}
            className="mt-4 flex-row items-center"
          >
            <Plus size={20} color="#7c0051" />
            <Text className="text-primary text-base font-semibold ml-1">Create Manual Filter</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0f' }}>
      {/* Header with View Selector */}
      <View style={{ paddingTop: 60, paddingBottom: 12, paddingHorizontal: 20, backgroundColor: 'rgba(10, 10, 15, 0.98)', borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.05)' }}>
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-foreground text-3xl font-bold">Smart Filters</Text>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("ManageCustomViewsScreen");
            }}
            className="bg-primary/20 rounded-lg p-2"
          >
            <Settings size={24} color="#7c0051" />
          </Pressable>
        </View>

        {/* Horizontal View Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 8 }}
        >
          {views.map((view) => {
            const isActive = view.id === currentView?.id;
            return (
              <Pressable
                key={view.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedViewId(view.id);
                }}
                className="mr-2"
                style={({ pressed }) => ({
                  opacity: pressed ? 0.7 : 1
                })}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 8,
                    paddingHorizontal: 14,
                    borderRadius: 10,
                    backgroundColor: isActive ? '#7c0051' : 'rgba(255, 255, 255, 0.05)',
                    borderWidth: isActive ? 0 : 1,
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {view.icon && (
                    <Text style={{ fontSize: 16, marginRight: 6 }}>{view.icon}</Text>
                  )}
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: isActive ? '#fff' : '#9ca3af',
                      letterSpacing: 0.3
                    }}
                  >
                    {view.name}
                  </Text>
                  {view.aiGenerated && (
                    <Sparkles size={12} color={isActive ? "#fff" : "#7c0051"} style={{ marginLeft: 4 }} />
                  )}
                </View>
              </Pressable>
            );
          })}

          {/* Add New View Button */}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate("ManageCustomViewsScreen");
            }}
            style={({ pressed }) => ({
              opacity: pressed ? 0.7 : 1,
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 10,
              backgroundColor: 'rgba(124, 0, 81, 0.1)',
              borderWidth: 1,
              borderColor: '#7c0051',
            })}
          >
            <Plus size={16} color="#7c0051" />
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#7c0051', marginLeft: 4 }}>
              New
            </Text>
          </Pressable>
        </ScrollView>

        {/* Current View Info */}
        {currentView && (
          <View className="mt-2">
            {currentView.description && (
              <Text className="text-muted-foreground text-xs mb-2">
                {currentView.description}
              </Text>
            )}
            {reposData && (
              <Text className="text-muted-foreground text-xs">
                {reposData.total} repositories • {currentView.usageCount} views
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Repositories List */}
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
            Try adjusting the filters for this view
          </Text>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate("ManageCustomViewsScreen");
            }}
            className="mt-6 bg-primary py-3 px-6 rounded-lg"
          >
            <Text className="text-white font-bold">Edit Views</Text>
          </Pressable>
        </View>
      ) : (
        <FlashList
          data={repositories}
          renderItem={({ item }) => (
            <View className="px-4 mb-4">
              <RepoCard
                repo={item}
                onPress={() => {
                  console.log('[HomeScreen] Navigating to repo:', item.nameWithOwner, 'from id:', item.id);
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

export default HomeScreen;
