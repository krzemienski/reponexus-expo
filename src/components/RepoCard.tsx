import React from "react";
import { View, Text, Pressable } from "react-native";
import { Star, GitFork, Eye, TrendingUp } from "lucide-react-native";
import type { Repository } from "@/shared/contracts";

interface RepoCardProps {
  repo: Repository;
  onPress: () => void;
}

export function RepoCard({ repo, onPress }: RepoCardProps) {
  console.log("[RepoCard] Rendering repo:", repo.name, "id:", repo.id, "nameWithOwner:", repo.nameWithOwner);

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toString();
  };

  const getLanguageColor = (language: string | null) => {
    const colors: Record<string, string> = {
      JavaScript: "#f1e05a",
      TypeScript: "#3178c6",
      Python: "#3572A5",
      Java: "#b07219",
      Go: "#00ADD8",
      Rust: "#dea584",
      Ruby: "#701516",
      PHP: "#4F5D95",
      Swift: "#F05138",
      Kotlin: "#A97BFF",
      default: "#8b949e",
    };
    return colors[language || ""] || colors.default;
  };

  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <View
          className={`mb-4 rounded-lg overflow-hidden bg-card border border-border ${pressed ? "opacity-90" : "opacity-100"}`}
        >
          <View className="p-5">
            {/* Trending Badge */}
            {repo.trendingScore > 50 && (
              <View className="absolute top-3 right-3 flex-row items-center bg-primary/20 px-3 py-1.5 rounded-full border border-primary">
                <TrendingUp size={14} color="#7c0051" />
                <Text className="text-primary text-xs font-semibold ml-1">Trending</Text>
              </View>
            )}

            {/* Repo Name */}
            <View className="mb-3">
              <Text className="text-muted-foreground text-xs mb-1">{repo.ownerLogin}</Text>
              <Text className="text-foreground text-xl font-bold">{repo.name}</Text>
            </View>

            {/* Description */}
            {repo.description && (
              <Text className="text-muted-foreground text-sm mb-4" numberOfLines={2}>
                {repo.description}
              </Text>
            )}

            {/* Language */}
            {repo.primaryLanguage && (
              <View className="flex-row items-center mb-4">
                <View
                  className="w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: getLanguageColor(repo.primaryLanguage) }}
                />
                <Text className="text-muted-foreground text-sm">{repo.primaryLanguage}</Text>
              </View>
            )}

            {/* Topics */}
            {repo.topics && repo.topics.length > 0 && (
              <View className="flex-row flex-wrap mb-4">
                {repo.topics.slice(0, 3).map((topic, index) => (
                  <View key={index} className="bg-primary/20 px-3 py-1 rounded-full mr-2 mb-2 border border-primary">
                    <Text className="text-primary text-xs">{topic}</Text>
                  </View>
                ))}
                {repo.topics.length > 3 && (
                  <View className="bg-secondary px-3 py-1 rounded-full mb-2 border border-border">
                    <Text className="text-muted-foreground text-xs">+{repo.topics.length - 3} more</Text>
                  </View>
                )}
              </View>
            )}

            {/* Stats */}
            <View className="flex-row items-center justify-between pt-4 border-t border-border">
              <View className="flex-row items-center">
                <Star size={16} color="#fbbf24" fill="#fbbf24" />
                <Text className="text-foreground text-sm ml-1 font-semibold">
                  {formatNumber(repo.stargazerCount)}
                </Text>
              </View>

              <View className="flex-row items-center">
                <GitFork size={16} color="#60a5fa" />
                <Text className="text-foreground text-sm ml-1">{formatNumber(repo.forkCount)}</Text>
              </View>

              <View className="flex-row items-center">
                <Eye size={16} color="#a78bfa" />
                <Text className="text-foreground text-sm ml-1">
                  {formatNumber(repo.watcherCount)}
                </Text>
              </View>

              {/* Trending Score */}
              <View className="bg-primary/20 px-3 py-1 rounded-full border border-primary">
                <Text className="text-primary text-xs font-bold">
                  {Math.round(repo.trendingScore)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}
