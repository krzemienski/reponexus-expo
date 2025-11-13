import React, { useState, useEffect, useRef } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Github } from "lucide-react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";

import { authClient } from "@/lib/authClient";
import { useSession } from "@/lib/useSession";

interface LoginWithEmailPasswordProps {
  onDismiss?: () => void;
}

export default function LoginWithEmailPassword({ onDismiss }: LoginWithEmailPasswordProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { data: session, refetch: refetchSession } = useSession();
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const previousSessionRef = useRef(session);

  // Watch for session changes (e.g., after OAuth callback)
  useEffect(() => {
    const wasLoggedOut = !previousSessionRef.current;
    const isNowLoggedIn = !!session;

    // If user just logged in via OAuth callback
    if (wasLoggedOut && isNowLoggedIn) {
      console.log("[LoginWithEmailPassword] OAuth callback detected, refreshing UI");

      // Refetch profile to update UI
      queryClient.refetchQueries({ queryKey: ["profile"] });

      // Show success message
      Alert.alert(
        "Success",
        "Connected to GitHub successfully! Your data is being synced.",
        [
          {
            text: "OK",
            onPress: () => {
              if (onDismiss) {
                onDismiss();
              } else {
                navigation.goBack();
              }
            }
          }
        ]
      );
    }

    previousSessionRef.current = session;
  }, [session, queryClient, onDismiss, navigation]);

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }

    setIsLoading(true);
    try {
      const result = await authClient.signIn.email({
        email,
        password,
      });

      if (result.error) {
        Alert.alert("Sign In Failed", result.error.message || "Please check your credentials");
      } else {
        // Refetch session and profile data
        await refetchSession();
        await queryClient.refetchQueries({ queryKey: ["profile"] });

        Alert.alert("Success", "Signed in successfully!");
        setEmail("");
        setPassword("");
        // Auto-dismiss/go back after successful sign-in
        setTimeout(() => {
          if (onDismiss) {
            onDismiss();
          } else {
            navigation.goBack();
          }
        }, 500);
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!email || !password || !name) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      const result = await authClient.signUp.email({
        email,
        password,
        name,
      });

      if (result.error) {
        Alert.alert("Sign Up Failed", result.error.message || "Please try again");
      } else {
        // Refetch session and profile data
        await refetchSession();
        await queryClient.refetchQueries({ queryKey: ["profile"] });

        Alert.alert("Success", "Account created successfully!");
        setEmail("");
        setPassword("");
        setName("");
        setIsSignUp(false);
        // Auto-dismiss/go back after successful sign-up
        setTimeout(() => {
          if (onDismiss) {
            onDismiss();
          } else {
            navigation.goBack();
          }
        }, 500);
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await authClient.signOut();

      // Clear all cached queries
      queryClient.clear();

      // Refetch session and profile to update UI
      await refetchSession();
      await queryClient.refetchQueries({ queryKey: ["profile"] });

      Alert.alert("Success", "Signed out successfully! You can now sign in with a different account.");
    } catch (error) {
      Alert.alert("Error", "Failed to sign out");
      console.error(error);
    }
  };

  const handleGitHubSignIn = async () => {
    try {
      setIsLoading(true);

      // Start OAuth flow
      await authClient.signIn.social({
        provider: "github",
        callbackURL: "/", // Redirects to vibecode:// (app home) after OAuth
      });

      // Note: OAuth redirects happen externally, so we need to handle the callback
      // The session will be updated when the user returns to the app
      // We'll refetch in a useEffect that watches for app state changes

      setIsLoading(false);
    } catch (error) {
      Alert.alert("Error", "Failed to sign in with GitHub");
      console.error(error);
      setIsLoading(false);
    }
  };

  // If user is already logged in, show sign out button
  if (session) {
    return (
      <KeyboardAwareScrollView>
        <View className="w-full p-6 gap-4 bg-background">
          <View className="bg-card border border-primary p-4 rounded-lg">
            <Text className="text-lg font-semibold mb-1 text-foreground">Signed in as:</Text>
            <Text className="text-base text-foreground">{session.user.name}</Text>
            <Text className="text-sm text-muted-foreground">{session.user.email}</Text>
          </View>

          <Pressable
            onPress={() => {
              // Navigate to the HomeTab (first tab)
              navigation.navigate("HomeTab" as never);
            }}
            className="bg-primary p-4 rounded-lg items-center"
          >
            <Text className="text-white font-semibold text-base">Continue to App</Text>
          </Pressable>

          <View className="bg-yellow-500/10 border border-yellow-500/30 p-4 rounded-lg">
            <Text className="text-yellow-600 dark:text-yellow-400 font-semibold mb-2">
              ⚠️ Connect GitHub for Personalization
            </Text>
            <Text className="text-yellow-700 dark:text-yellow-300 text-sm mb-3">
              You&apos;re signed in with email. To get personalized recommendations and sync your starred repos, you need to connect your GitHub account.
            </Text>
            <Pressable
              onPress={handleGitHubSignIn}
              disabled={isLoading}
              className="bg-[#24292e] p-3 rounded-lg items-center flex-row justify-center gap-2"
            >
              <Github size={18} color="white" />
              <Text className="text-white font-semibold text-sm">Connect GitHub Account</Text>
            </Pressable>
          </View>

          <Pressable onPress={handleSignOut} className="bg-destructive p-4 rounded-lg items-center">
            <Text className="text-destructive-foreground font-semibold text-base">Sign Out</Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView>
      <View className="w-full p-6 gap-4 bg-background">
        <Text className="text-2xl font-bold text-center mb-2 text-foreground mt-2">
          {isSignUp ? "Create Account" : "Sign In"}
        </Text>

        {isSignUp && (
          <View>
            <Text className="text-sm font-medium mb-2 text-muted-foreground">Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor="#6b7280"
              className="border border-border rounded-lg p-4 bg-card text-foreground"
              autoCapitalize="words"
              editable={!isLoading}
            />
          </View>
        )}

        <View>
          <Text className="text-sm font-medium mb-2 text-muted-foreground">Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            placeholderTextColor="#6b7280"
            keyboardType="email-address"
            autoCapitalize="none"
            className="border border-border rounded-lg p-4 bg-card text-foreground"
            editable={!isLoading}
          />
        </View>

        <View>
          <Text className="text-sm font-medium mb-2 text-muted-foreground">Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor="#6b7280"
            secureTextEntry
            className="border border-border rounded-lg p-4 bg-card text-foreground"
            editable={!isLoading}
          />
        </View>

        <Pressable
          onPress={isSignUp ? handleSignUp : handleSignIn}
          disabled={isLoading}
          className={`p-4 rounded-lg items-center ${isLoading ? "bg-secondary" : "bg-primary"}`}
        >
          <Text className={`font-semibold text-base ${isLoading ? "text-muted-foreground" : "text-white"}`}>
            {isLoading ? "Loading..." : isSignUp ? "Sign Up" : "Sign In"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setIsSignUp(!isSignUp)}
          disabled={isLoading}
          className="items-center"
        >
          <Text className="text-primary text-sm">
            {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-3 my-2">
          <View className="flex-1 h-[1px] bg-border" />
          <Text className="text-muted-foreground text-sm">or</Text>
          <View className="flex-1 h-[1px] bg-border" />
        </View>

        <Pressable
          onPress={handleGitHubSignIn}
          disabled={isLoading}
          className="bg-[#24292e] p-4 rounded-lg items-center flex-row justify-center gap-3"
        >
          <Github size={20} color="white" />
          <Text className="text-white font-semibold text-base">Sign in with GitHub</Text>
        </Pressable>
      </View>
    </KeyboardAwareScrollView>
  );
}
