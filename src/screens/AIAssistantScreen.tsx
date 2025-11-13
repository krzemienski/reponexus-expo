import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Clipboard,
  Keyboard,
} from "react-native";
import { Send, Sparkles, Bot, User as UserIcon, TrendingUp } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { BottomTabScreenProps } from "@/navigation/types";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import * as Haptics from "expo-haptics";
import type { AIChatRequest, AIChatResponse } from "../../shared/contracts";
import { useSession } from "@/lib/useSession";

type Props = BottomTabScreenProps<"AITab">;

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const AIAssistantScreen = ({ navigation }: Props) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi! I'm your AI assistant for GitHub topics and repositories. Ask me anything!\n\nI can help you discover trending repos, explain technologies, and find the best tools for your needs.",
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const scrollViewRef = useRef<ScrollView>(null);
  const textInputRef = useRef<TextInput>(null);
  const { data: session } = useSession();

  // Fetch user's followed topics for context
  const { data: followedTopicsData } = useQuery({
    queryKey: ["followed-topics"],
    queryFn: async (): Promise<{ topics: Array<{ id: string; name: string; displayName: string }> }> => {
      try {
        return await api.get<{ topics: Array<{ id: string; name: string; displayName: string }> }>("/api/user/followed-topics");
      } catch (error) {
        return { topics: [] };
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  // Fetch trending topics
  const { data: trendingTopicsData } = useQuery({
    queryKey: ["trending-topics"],
    queryFn: async (): Promise<{ topics: Array<{ name: string; displayName: string; trendingScore: number }> }> => {
      try {
        return await api.get<{ topics: Array<{ name: string; displayName: string; trendingScore: number }> }>("/api/topics/trending?limit=5");
      } catch (error) {
        return { topics: [] };
      }
    },
    staleTime: 1000 * 60 * 10,
  });

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const conversationHistory = messages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      // Build context with user's followed topics
      const context: any = {};
      if (followedTopicsData?.topics && followedTopicsData.topics.length > 0) {
        context.followedTopics = followedTopicsData.topics.map(t => t.name);
      }

      return await api.post<AIChatResponse>("/api/ai/chat", {
        message,
        conversationHistory: conversationHistory.length > 0 ? conversationHistory : undefined,
        context: Object.keys(context).length > 0 ? context : undefined,
      });
    },
    onSuccess: (response, userMessage) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      setMessages((prev) => [
        ...prev,
        {
          id: response.conversationId,
          role: "assistant",
          content: response.message,
          timestamp: new Date(),
        },
      ]);
    },
    onError: (error: any) => {
      console.error("AI chat error:", error);

      let errorMessage = "Failed to get AI response. Please try again.";

      // Extract error message from API response
      const errorString = error?.message || String(error);

      // Check for specific error messages
      if (errorString.includes("AI service not configured")) {
        errorMessage = "AI service is not configured yet. Please add your Anthropic API key in the Vibecode ENV tab.";
      } else if (errorString.includes("authentication") || errorString.includes("invalid API key")) {
        errorMessage = "API authentication failed. Please check your Anthropic API key in the ENV tab.";
      } else if (errorString.includes("rate limit")) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      }

      Alert.alert("AI Error", errorMessage);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      // Remove the user message if it failed
      setMessages((prev) => prev.slice(0, -1));
    },
  });

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputText.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    chatMutation.mutate(userMessage.content);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleQuickAction = (question: string) => {
    setInputText(question);
    // Auto-send the message after a brief delay to show it was filled
    setTimeout(() => {
      if (question.trim()) {
        const userMessage: Message = {
          id: Date.now().toString(),
          role: "user",
          content: question.trim(),
          timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInputText("");
        chatMutation.mutate(userMessage.content);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }, 100);
  };

  const handleCopyMessage = (content: string) => {
    Clipboard.setString(content);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Copied", "Message copied to clipboard");
  };

  useEffect(() => {
    // Scroll to bottom when messages change
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // Generate personalized quick actions based on user's interests and trending topics
  const quickActions = React.useMemo(() => {
    const actions: Array<{ text: string; type: 'followed' | 'trending' | 'default' }> = [];

    // Add suggestions based on followed topics (up to 2)
    if (followedTopicsData?.topics && followedTopicsData.topics.length > 0) {
      const followedTopics = followedTopicsData.topics.slice(0, 2);
      followedTopics.forEach(topic => {
        actions.push({
          text: `Find me really cool repos in ${topic.displayName}. Tell me why they're useful and what makes them stand out.`,
          type: 'followed'
        });
      });
    }

    // Add suggestions based on trending topics (up to 2)
    if (trendingTopicsData?.topics && trendingTopicsData.topics.length > 0) {
      const trendingTopics = trendingTopicsData.topics.slice(0, 2);
      trendingTopics.forEach(topic => {
        actions.push({
          text: `What's new and trending in ${topic.displayName}? Show me the hottest repos and explain why they matter.`,
          type: 'trending'
        });
      });
    }

    // Add default suggestions if we don't have enough personalized ones
    const defaultActions = [
      { text: "What's trending in AI right now?", type: 'default' as const },
      { text: "Find me the best React UI component libraries", type: 'default' as const },
      { text: "Show me trending DevOps tools and explain their benefits", type: 'default' as const },
      { text: "What are the most innovative open-source projects this month?", type: 'default' as const },
    ];

    // Fill up to 4 actions total
    while (actions.length < 4 && defaultActions.length > 0) {
      const defaultAction = defaultActions.shift();
      if (defaultAction) {
        actions.push(defaultAction);
      }
    }

    return actions.slice(0, 4);
  }, [followedTopicsData, trendingTopicsData]);

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} className="bg-card">
        {/* Header */}
        <View className="px-5 py-6 border-b border-border bg-card">
          <View className="flex-row items-center">
            <View className="p-3 rounded-full mr-3" style={{ backgroundColor: "#7c0051" }}>
              <Sparkles size={24} color="#fff" />
            </View>
            <View className="flex-1">
              <Text className="text-foreground text-2xl font-bold">AI Assistant</Text>
              <Text className="text-muted-foreground text-sm">
                Ask me about GitHub topics and repos
              </Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        <ScrollView
          ref={scrollViewRef}
          className="flex-1 px-4"
          contentContainerStyle={{ paddingVertical: 16 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }}
        >
            {messages.map((message) => (
            <View
              key={message.id}
              className={`mb-4 ${message.role === "user" ? "items-end" : "items-start"}`}
            >
              <View
                className={`flex-row max-w-[85%] ${message.role === "user" ? "flex-row-reverse" : ""}`}
              >
                {/* Avatar */}
                <View
                  className={`p-2 rounded-full ${message.role === "user" ? "ml-2" : "mr-2"}`}
                  style={{
                    backgroundColor: message.role === "user" ? "#7c0051" : "#1a1a2e",
                  }}
                >
                  {message.role === "user" ? (
                    <UserIcon size={20} color="#fff" />
                  ) : (
                    <Bot size={20} color="#ec4899" />
                  )}
                </View>

                {/* Message Bubble */}
                <Pressable
                  onLongPress={() => handleCopyMessage(message.content)}
                  delayLongPress={500}
                >
                  <View
                    className={`px-4 py-3 rounded-2xl ${
                      message.role === "user" ? "rounded-tr-none" : "rounded-tl-none"
                    }`}
                    style={{
                      backgroundColor: message.role === "user" ? "#7c0051" : "#1a1a2e",
                    }}
                  >
                    <Text
                      selectable
                      className={`text-base leading-6 ${
                        message.role === "user" ? "text-white" : "text-white"
                      }`}
                    >
                      {message.content}
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          ))}

          {/* Loading indicator */}
          {chatMutation.isPending && (
            <View className="mb-4 items-start">
              <View className="flex-row">
                <View className="p-2 rounded-full mr-2" style={{ backgroundColor: "#1a1a2e" }}>
                  <Bot size={20} color="#ec4899" />
                </View>
                <View
                  className="px-4 py-3 rounded-2xl rounded-tl-none"
                  style={{ backgroundColor: "#1a1a2e" }}
                >
                  <ActivityIndicator size="small" color="#ec4899" />
                </View>
              </View>
            </View>
          )}

          {/* Quick Actions */}
          {messages.length === 1 && !chatMutation.isPending && (
            <View className="mt-4">
              <Text className="text-muted-foreground text-sm font-semibold mb-3 px-2">
                Suggested Prompts
              </Text>
              <View className="gap-3">
                {quickActions.map((action, index) => (
                  <Pressable
                    key={index}
                    onPress={() => handleQuickAction(action.text)}
                    className="px-4 py-3 rounded-xl border border-border bg-secondary/50"
                  >
                    <View className="flex-row items-start">
                      {action.type === 'trending' && (
                        <TrendingUp size={16} color="#ec4899" style={{ marginTop: 2, marginRight: 8 }} />
                      )}
                      <Text className="text-foreground text-sm flex-1" numberOfLines={3}>
                        {action.text}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input Area */}
        <SafeAreaView edges={['bottom']} className="bg-card border-t border-border">
          <View className="px-4 py-3">
            <View className="flex-row items-center">
              <TextInput
                ref={textInputRef}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ask me anything..."
                placeholderTextColor="#71717a"
                className="flex-1 bg-secondary text-foreground px-4 py-3 rounded-2xl text-base mr-3"
                multiline
                maxLength={500}
                editable={!chatMutation.isPending}
                onSubmitEditing={handleSend}
                returnKeyType="send"
                blurOnSubmit={false}
                textAlignVertical="center"
              />
              <Pressable
                onPress={handleSend}
                disabled={!inputText.trim() || chatMutation.isPending}
                className="p-3 rounded-full"
                style={{
                  backgroundColor: inputText.trim() && !chatMutation.isPending ? "#7c0051" : "#3f3f46",
                }}
              >
                <Send size={20} color="#fff" />
              </Pressable>
            </View>
            <Text className="text-muted-foreground text-xs mt-2 px-2">
              Powered by Claude AI • {inputText.length}/500
            </Text>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default AIAssistantScreen;
