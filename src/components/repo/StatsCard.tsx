/**
 * Stats Card Component
 * Displays repository statistics with animated cards
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Star, GitFork, Eye, AlertCircle } from 'lucide-react-native';
import { useThemeStore } from '@/stores/themeStore';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: 'star' | 'fork' | 'eye' | 'issue';
  trend?: number;
}

export const StatsCard = ({ label, value, icon, trend }: StatCardProps) => {
  const theme = useThemeStore(s => s.currentTheme);

  const getIcon = () => {
    const iconColor = theme.keyword;
    const size = 24;

    switch (icon) {
      case 'star':
        return <Star size={size} color={iconColor} fill={iconColor} />;
      case 'fork':
        return <GitFork size={size} color={iconColor} />;
      case 'eye':
        return <Eye size={size} color={iconColor} />;
      case 'issue':
        return <AlertCircle size={size} color={iconColor} />;
    }
  };

  const formatValue = (val: number | string): string => {
    if (typeof val === 'string') return val;
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
    return val.toString();
  };

  const getTrendColor = () => {
    if (!trend) return theme.foregroundDim;
    return trend > 0 ? theme.success : theme.error;
  };

  return (
    <View
      className="flex-1 rounded-lg p-4 border"
      style={{
        backgroundColor: theme.backgroundSecondary,
        borderColor: theme.border,
      }}
    >
      <View className="flex-row items-center justify-between mb-2">
        {getIcon()}
        {trend !== undefined && (
          <Text
            className="text-xs font-semibold"
            style={{ color: getTrendColor() }}
          >
            {trend > 0 ? '+' : ''}
            {trend}%
          </Text>
        )}
      </View>

      <Text
        className="text-2xl font-bold mb-1"
        style={{ color: theme.foreground }}
      >
        {formatValue(value)}
      </Text>

      <Text className="text-xs" style={{ color: theme.foregroundDim }}>
        {label}
      </Text>
    </View>
  );
};
