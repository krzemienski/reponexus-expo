/**
 * Language Chart Component
 * Displays repository language breakdown with horizontal bars
 */

import React from 'react';
import { View, Text } from 'react-native';
import { useThemeStore } from '@/stores/themeStore';

interface Language {
  name: string;
  percentage: number;
  color: string;
}

interface LanguageChartProps {
  languages: Language[];
}

// GitHub language colors
const GITHUB_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Go: '#00ADD8',
  Rust: '#dea584',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Dart: '#00B4AB',
  Vue: '#41b883',
  React: '#61dafb',
};

export const LanguageChart = ({ languages }: LanguageChartProps) => {
  const theme = useThemeStore(s => s.currentTheme);

  // Sort languages by percentage
  const sortedLanguages = [...languages].sort((a, b) => b.percentage - a.percentage);

  const getLanguageColor = (name: string): string => {
    return GITHUB_COLORS[name] || theme.keyword;
  };

  return (
    <View
      className="rounded-lg p-4 border"
      style={{
        backgroundColor: theme.backgroundSecondary,
        borderColor: theme.border,
      }}
    >
      <Text className="text-lg font-bold mb-4" style={{ color: theme.foreground }}>
        Languages
      </Text>

      {/* Language bars */}
      <View className="mb-4">
        {sortedLanguages.map((lang, index) => (
          <View key={lang.name} className={index > 0 ? 'mt-3' : ''}>
            <View className="flex-row justify-between items-center mb-1">
              <View className="flex-row items-center">
                <View
                  className="w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: getLanguageColor(lang.name) }}
                />
                <Text className="text-sm font-semibold" style={{ color: theme.foreground }}>
                  {lang.name}
                </Text>
              </View>
              <Text className="text-sm" style={{ color: theme.foregroundDim }}>
                {lang.percentage.toFixed(1)}%
              </Text>
            </View>

            {/* Progress bar */}
            <View
              className="h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: theme.border }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width: `${lang.percentage}%`,
                  backgroundColor: getLanguageColor(lang.name),
                }}
              />
            </View>
          </View>
        ))}
      </View>

      {/* Combined language indicator */}
      <View className="flex-row h-2 rounded-full overflow-hidden" style={{ backgroundColor: theme.border }}>
        {sortedLanguages.map((lang) => (
          <View
            key={lang.name}
            style={{
              width: `${lang.percentage}%`,
              backgroundColor: getLanguageColor(lang.name),
            }}
          />
        ))}
      </View>
    </View>
  );
};
