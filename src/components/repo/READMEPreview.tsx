/**
 * README Preview Component
 * Displays repository README with markdown rendering
 */

import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react-native';
import Markdown from 'react-native-markdown-display';
import { useThemeStore } from '@/stores/themeStore';
import * as Haptics from 'expo-haptics';

interface READMEPreviewProps {
  content: string;
  isLoading?: boolean;
}

export const READMEPreview = ({ content, isLoading = false }: READMEPreviewProps) => {
  const theme = useThemeStore(s => s.currentTheme);
  const hapticsEnabled = useThemeStore(s => s.hapticsEnabled);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggle = () => {
    if (hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsExpanded(!isExpanded);
  };

  const markdownStyles = {
    body: {
      color: theme.foreground,
      fontSize: 14,
      lineHeight: 20,
    },
    heading1: {
      color: theme.foreground,
      fontSize: 24,
      fontWeight: 'bold' as const,
      marginTop: 16,
      marginBottom: 8,
    },
    heading2: {
      color: theme.foreground,
      fontSize: 20,
      fontWeight: 'bold' as const,
      marginTop: 12,
      marginBottom: 6,
    },
    heading3: {
      color: theme.foreground,
      fontSize: 18,
      fontWeight: '600' as const,
      marginTop: 10,
      marginBottom: 4,
    },
    paragraph: {
      color: theme.foreground,
      marginBottom: 8,
    },
    strong: {
      color: theme.foreground,
      fontWeight: 'bold' as const,
    },
    em: {
      color: theme.foreground,
      fontStyle: 'italic' as const,
    },
    link: {
      color: theme.link,
      textDecorationLine: 'underline' as const,
    },
    code_inline: {
      backgroundColor: theme.selection,
      color: theme.string,
      fontFamily: 'monospace',
      paddingHorizontal: 4,
      paddingVertical: 2,
      borderRadius: 3,
    },
    code_block: {
      backgroundColor: theme.background,
      color: theme.foreground,
      fontFamily: 'monospace',
      padding: 12,
      borderRadius: 6,
      marginVertical: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    fence: {
      backgroundColor: theme.background,
      color: theme.foreground,
      fontFamily: 'monospace',
      padding: 12,
      borderRadius: 6,
      marginVertical: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    blockquote: {
      backgroundColor: theme.selection,
      borderLeftWidth: 4,
      borderLeftColor: theme.keyword,
      paddingLeft: 12,
      paddingVertical: 8,
      marginVertical: 8,
    },
    list_item: {
      color: theme.foreground,
      marginBottom: 4,
    },
    bullet_list: {
      marginBottom: 8,
    },
    ordered_list: {
      marginBottom: 8,
    },
    hr: {
      backgroundColor: theme.border,
      height: 1,
      marginVertical: 12,
    },
  };

  return (
    <View
      className="rounded-lg border overflow-hidden"
      style={{
        backgroundColor: theme.backgroundSecondary,
        borderColor: theme.border,
      }}
    >
      {/* Header */}
      <Pressable onPress={handleToggle}>
        <View className="px-4 py-3 border-b flex-row items-center justify-between" style={{ borderBottomColor: theme.border }}>
          <View className="flex-row items-center">
            <FileText size={20} color={theme.keyword} />
            <Text className="text-lg font-bold ml-2" style={{ color: theme.foreground }}>
              README.md
            </Text>
          </View>
          {isExpanded ? (
            <ChevronUp size={20} color={theme.foreground} />
          ) : (
            <ChevronDown size={20} color={theme.foreground} />
          )}
        </View>
      </Pressable>

      {/* Content */}
      {isExpanded && (
        <View className="px-4 py-4">
          {isLoading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color={theme.keyword} />
              <Text className="text-sm mt-4" style={{ color: theme.foregroundDim }}>
                Loading README...
              </Text>
            </View>
          ) : content ? (
            <ScrollView
              style={{ maxHeight: 400 }}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              <Markdown style={markdownStyles}>{content}</Markdown>
            </ScrollView>
          ) : (
            <View className="items-center justify-center py-8">
              <FileText size={48} color={theme.foregroundDim} />
              <Text className="text-sm mt-4" style={{ color: theme.foregroundDim }}>
                No README available
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};
