import React, { useState, useEffect, useRef } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Image, Alert } from "react-native";
import { User, Star, Settings, LogOut, RefreshCw, Github, Info } from "lucide-react-native";
import type { BottomTabScreenProps } from "@/navigation/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { authClient } from "@/lib/authClient";
import { useSession } from "@/lib/useSession";

type Props = BottomTabScreenProps<"ProfileTab">;

interface UserStats {
  starredCount: number;
  collectionsCount: number;
  totalViews: number;
}

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  githubLogin: string | null;
  bio: string | null;
  company: string | null;
  location: string | null;
  publicRepos: number;
  followers: number;
  following: number;
}

const ProfileScreen = ({ navigation }: Props) => {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);
  const { data: session } = useSession();
  const previousSessionRef = useRef(session);

  const { data, isLoading, error } = useQuery({
    queryKey: ["profile"],
    queryFn: async (): Promise<{ profile: UserProfile; stats: UserStats } | null> => {
      try {
        return await api.get<{ profile: UserProfile; stats: UserStats }>("/api/user/profile");
      } catch (error) {
        // User not logged in
        return null;
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  // Watch for session changes and refetch profile accordingly
  useEffect(() => {
    const wasLoggedIn = !!previousSessionRef.current;
    const isNowLoggedIn = !!session;
    const wasLoggedOut = !wasLoggedIn;
    const isNowLoggedOut = !isNowLoggedIn;

    // If login status changed, refetch profile
    if ((wasLoggedOut && isNowLoggedIn) || (wasLoggedIn && isNowLoggedOut)) {
      console.log("[ProfileScreen] Session state changed, refetching profile");
      queryClient.refetchQueries({ queryKey: ["profile"] });
    }

    previousSessionRef.current = session;
  }, [session, queryClient]);

  const syncMutation = useMutation({
    mutationFn: async () => {
      return await api.post("/api/user/sync-github");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      Alert.alert("Success", "GitHub profile synced successfully!");
    },
    onError: (error: any) => {
      Alert.alert("Error", error?.message || "Failed to sync GitHub profile");
    },
  });

  const handleSyncGitHub = async () => {
    if (!data?.profile.githubLogin) {
      Alert.alert("Error", "Please sign in with GitHub first");
      return;
    }
    syncMutation.mutate();
  };

  const handleLogin = () => {
    navigation.navigate("LoginModalScreen");
  };

  const handleSettings = () => {
    navigation.navigate("SettingsScreen");
  };

  const handleLogout = async () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            try {
              // Sign out using Better Auth client
              await authClient.signOut();

              // Clear all cached queries
              queryClient.clear();

              // Manually refetch the profile query to trigger UI update
              await queryClient.refetchQueries({ queryKey: ["profile"] });

              Alert.alert("Success", "You have been signed out successfully");
            } catch (error: any) {
              console.error("Logout error:", error);
              Alert.alert("Error", "Failed to sign out. Please try again.");
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#7c0051" />
        <Text className="text-muted-foreground mt-4">Loading profile...</Text>
      </View>
    );
  }

  // Not logged in state
  if (!data || error) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-8">
        <View className="bg-card rounded-full p-8 mb-6 border border-border">
          <User size={64} color="#6b7280" />
        </View>
        <Text className="text-foreground text-2xl font-bold mb-2">Welcome to Topic Nexus</Text>
        <Text className="text-muted-foreground text-center mb-8">
          Sign in to save your favorite topics and follow GitHub repositories
        </Text>
        <Pressable onPress={handleLogin} className="w-full">
          <View className="flex-row items-center justify-center py-4 rounded-lg bg-primary">
            <User size={20} color="#fff" />
            <Text className="text-white font-bold ml-2 text-lg">Sign In</Text>
          </View>
        </Pressable>
      </View>
    );
  }

  const { profile, stats } = data;

  return (
    <View className="flex-1 bg-background">
      <ScrollView>
        {/* Header with Profile Info */}
        <View className="pt-16 pb-8 px-5 bg-card border-b border-border">
          {/* Profile Image */}
          <View className="items-center mb-4">
            {profile.image ? (
              <Image
                source={{ uri: profile.image }}
                className="w-24 h-24 rounded-full"
                style={{ borderWidth: 3, borderColor: "#7c0051" }}
              />
            ) : (
              <View className="w-24 h-24 rounded-full bg-secondary items-center justify-center border border-border">
                <User size={48} color="#6b7280" />
              </View>
            )}
          </View>

          {/* Name and Username */}
          <Text className="text-foreground text-2xl font-bold text-center mb-1">
            {profile.name || "User"}
          </Text>
          {profile.githubLogin && (
            <Text className="text-muted-foreground text-center mb-4">@{profile.githubLogin}</Text>
          )}

          {/* Bio */}
          {profile.bio && (
            <Text className="text-muted-foreground text-center mb-6 leading-5">{profile.bio}</Text>
          )}

          {/* Stats */}
          <View className="flex-row justify-around mb-4">
            <View className="items-center">
              <Text className="text-foreground text-2xl font-bold">{stats.starredCount}</Text>
              <Text className="text-muted-foreground text-xs">Starred</Text>
            </View>
            <View className="items-center">
              <Text className="text-foreground text-2xl font-bold">{stats.collectionsCount}</Text>
              <Text className="text-muted-foreground text-xs">Collections</Text>
            </View>
            <View className="items-center">
              <Text className="text-foreground text-2xl font-bold">{profile.publicRepos}</Text>
              <Text className="text-muted-foreground text-xs">Repos</Text>
            </View>
          </View>

          {/* GitHub Stats */}
          <View className="flex-row justify-center gap-6">
            <View className="flex-row items-center">
              <User size={14} color="#6b7280" />
              <Text className="text-muted-foreground text-sm ml-1">
                {profile.followers} followers
              </Text>
            </View>
            <View className="flex-row items-center">
              <User size={14} color="#6b7280" />
              <Text className="text-muted-foreground text-sm ml-1">
                {profile.following} following
              </Text>
            </View>
          </View>
        </View>

        {/* Info Cards */}
        <View className="px-5 py-6 space-y-3">
          {profile.company && (
            <View className="bg-card rounded-lg p-4 flex-row items-center justify-between border border-border">
              <Text className="text-muted-foreground">Company</Text>
              <Text className="text-foreground font-semibold">{profile.company}</Text>
            </View>
          )}

          {profile.location && (
            <View className="bg-card rounded-lg p-4 flex-row items-center justify-between border border-border">
              <Text className="text-muted-foreground">Location</Text>
              <Text className="text-foreground font-semibold">{profile.location}</Text>
            </View>
          )}

          {profile.email && (
            <View className="bg-card rounded-lg p-4 flex-row items-center justify-between border border-border">
              <Text className="text-muted-foreground">Email</Text>
              <Text className="text-foreground font-semibold">{profile.email}</Text>
            </View>
          )}

          {/* Action Buttons */}
          <View className="mt-4 space-y-3">
            {/* Show GitHub connection helper if not connected */}
            {!profile.githubLogin && (
              <View className="bg-primary/10 border border-primary rounded-lg p-4 mb-2">
                <View className="flex-row items-start">
                  <Info size={20} color="#7c0051" className="mr-3 mt-0.5" />
                  <View className="flex-1">
                    <Text className="text-primary font-bold mb-1">Connect GitHub for More Features</Text>
                    <Text className="text-muted-foreground text-sm mb-3">
                      Sign in with GitHub to star repositories, sync your starred repos, and access your GitHub profile.
                    </Text>
                    <Pressable onPress={handleLogout}>
                      <View className="bg-[#24292e] rounded-lg p-3 flex-row items-center justify-center">
                        <Github size={16} color="#fff" />
                        <Text className="text-white font-semibold ml-2 text-sm">
                          Sign Out & Connect GitHub
                        </Text>
                      </View>
                    </Pressable>
                  </View>
                </View>
              </View>
            )}

            {profile.githubLogin && (
              <>
                <Pressable onPress={() => navigation.navigate("StarredListsScreen")}>
                  <View className="bg-card rounded-lg p-4 flex-row items-center justify-between border border-border">
                    <View className="flex-row items-center">
                      <Star size={20} color="#7c0051" />
                      <Text className="text-foreground font-semibold ml-3">View Starred Repos</Text>
                    </View>
                    <Text className="text-muted-foreground text-sm">{stats.starredCount}</Text>
                  </View>
                </Pressable>

                <Pressable onPress={handleSyncGitHub} disabled={syncMutation.isPending}>
                  <View className="bg-[#24292e] rounded-lg p-4 flex-row items-center justify-center border border-border">
                    <RefreshCw size={20} color="#fff" className={syncMutation.isPending ? "animate-spin" : ""} />
                    <Text className="text-white font-semibold ml-3">
                      {syncMutation.isPending ? "Syncing..." : "Sync with GitHub"}
                    </Text>
                  </View>
                </Pressable>
              </>
            )}

            <Pressable onPress={handleSettings}>
              <View className="bg-card rounded-lg p-4 flex-row items-center justify-between border border-border">
                <View className="flex-row items-center">
                  <Settings size={20} color="#7c0051" />
                  <Text className="text-foreground font-semibold ml-3">Settings</Text>
                </View>
              </View>
            </Pressable>

            <Pressable onPress={handleLogout}>
              <View className="bg-card rounded-lg p-4 flex-row items-center border border-border">
                <LogOut size={20} color="#ef4444" />
                <Text className="text-foreground font-semibold ml-3">Sign Out</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default ProfileScreen;
