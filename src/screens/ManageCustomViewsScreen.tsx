import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, TextInput, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Eye, Plus, Sparkles, Trash2, Edit3, GripVertical } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { RootStackScreenProps } from "@/navigation/types";
import type { CustomView } from "@/shared/contracts";

type Props = RootStackScreenProps<"ManageCustomViewsScreen">;

const ManageCustomViewsScreen = ({ navigation }: Props) => {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["custom-views"],
    queryFn: async () => {
      return await api.get<{ views: CustomView[] }>("/api/custom-views");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (viewId: string) => {
      return await api.delete(`/api/custom-views/${viewId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-views"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const generateViewsMutation = useMutation({
    mutationFn: async () => {
      return await api.post<{ views: CustomView[]; reasoning: string }>("/api/custom-views/ai-generate", {
        limit: 3,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-views"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsGenerating(false);
    },
    onError: (error) => {
      setIsGenerating(false);
      Alert.alert("Error", "Failed to generate AI views. Please try again.");
    },
  });

  const handleDelete = (view: CustomView) => {
    Alert.alert(
      "Delete View",
      `Are you sure you want to delete "${view.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            deleteMutation.mutate(view.id);
          },
        },
      ]
    );
  };

  const handleGenerateAI = () => {
    setIsGenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    generateViewsMutation.mutate();
  };

  const views = data?.views ?? [];

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={["top"]} className="bg-card">
        <View className="px-5 pb-5 bg-card border-b border-border">
          <Text className="text-foreground text-3xl font-bold">Smart Filters</Text>
          <Text className="text-muted-foreground text-sm mt-2">
            Curated feeds for discovering code and AI projects
          </Text>
        </View>
      </SafeAreaView>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7c0051" />
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        >
          {/* AI Generate Button */}
          <Pressable
            onPress={handleGenerateAI}
            disabled={isGenerating}
            className="bg-primary rounded-xl p-5 mb-6"
            style={({ pressed }) => ({
              opacity: pressed || isGenerating ? 0.8 : 1,
            })}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <View className="flex-row items-center mb-2">
                  <Sparkles size={24} color="#fff" />
                  <Text className="text-white text-xl font-bold ml-2">
                    Generate AI Filters
                  </Text>
                </View>
                <Text className="text-white/80 text-sm">
                  Let AI analyze your starred repos and create personalized filters
                </Text>
              </View>
              {isGenerating && <ActivityIndicator size="small" color="#fff" />}
            </View>
          </Pressable>

          {/* Custom Views List */}
          <Text className="text-foreground text-lg font-bold mb-4">
            Your Smart Filters ({views.length})
          </Text>

          {views.length === 0 ? (
            <View className="bg-card rounded-xl p-8 items-center border border-border">
              <Eye size={48} color="#6b7280" />
              <Text className="text-foreground text-lg font-bold mt-4 text-center">
                No Smart Filters Yet
              </Text>
              <Text className="text-muted-foreground text-sm text-center mt-2">
                Create your first filter or generate AI-powered filters
              </Text>
            </View>
          ) : (
            views.map((view) => (
              <View
                key={view.id}
                className="bg-card rounded-xl p-4 mb-4 border border-border"
              >
                {/* View Header */}
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1">
                    <View className="flex-row items-center mb-1">
                      {view.icon && (
                        <Text className="text-2xl mr-2">{view.icon}</Text>
                      )}
                      <Text className="text-foreground text-lg font-bold flex-1">
                        {view.name}
                      </Text>
                    </View>
                    {view.description && (
                      <Text className="text-muted-foreground text-sm">
                        {view.description}
                      </Text>
                    )}
                  </View>
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        navigation.navigate("CustomViewDetailScreen", { viewId: view.id });
                      }}
                      className="bg-primary/20 rounded-lg p-2"
                    >
                      <Eye size={20} color="#7c0051" />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDelete(view)}
                      className="bg-destructive/20 rounded-lg p-2"
                    >
                      <Trash2 size={20} color="#ef4444" />
                    </Pressable>
                  </View>
                </View>

                {/* View Metadata */}
                <View className="flex-row flex-wrap gap-2 mb-2">
                  {view.aiGenerated && (
                    <View className="bg-primary/10 rounded-full px-3 py-1">
                      <Text className="text-primary text-xs font-semibold">
                        AI Generated
                      </Text>
                    </View>
                  )}
                  {view.isDefault && (
                    <View className="bg-secondary/70 rounded-full px-3 py-1">
                      <Text className="text-muted-foreground text-xs font-semibold">
                        Default
                      </Text>
                    </View>
                  )}
                  <View className="bg-secondary/70 rounded-full px-3 py-1">
                    <Text className="text-muted-foreground text-xs">
                      Used {view.usageCount} times
                    </Text>
                  </View>
                </View>

                {/* Filters Preview */}
                <View className="bg-background rounded-lg p-3 mt-2">
                  <Text className="text-muted-foreground text-xs font-semibold mb-2">
                    Filters:
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {view.filters.topics && view.filters.topics.length > 0 && (
                      <Text className="text-foreground text-xs">
                        Topics: {view.filters.topics.slice(0, 3).join(", ")}
                        {view.filters.topics.length > 3 && ` +${view.filters.topics.length - 3}`}
                      </Text>
                    )}
                    {view.filters.languages && view.filters.languages.length > 0 && (
                      <Text className="text-foreground text-xs">
                        • Languages: {view.filters.languages.join(", ")}
                      </Text>
                    )}
                    {view.filters.minStars && (
                      <Text className="text-foreground text-xs">
                        • Min Stars: {view.filters.minStars.toLocaleString()}
                      </Text>
                    )}
                  </View>
                </View>

                {/* AI Reasoning */}
                {view.aiReasoning && (
                  <View className="bg-primary/5 rounded-lg p-3 mt-2 border border-primary/20">
                    <Text className="text-primary text-xs font-bold mb-1">
                      WHY THIS VIEW?
                    </Text>
                    <Text className="text-foreground text-xs">{view.aiReasoning}</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default ManageCustomViewsScreen;
