/**
 * Skeleton Loader Components
 * Beautiful loading placeholders for better perceived performance
 */

import React, { useEffect } from 'react';
import { View, Animated, Easing } from 'react-native';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export const Skeleton = ({ width = '100%', height = 20, borderRadius = 8, style }: SkeletonProps) => {
  const animatedValue = new Animated.Value(0);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#333333',
          opacity,
        },
        style,
      ]}
    />
  );
};

export const TopicCardSkeleton = () => {
  return (
    <View className="px-5 mb-3">
      <View className="rounded-lg p-4 bg-card border border-border">
        <Skeleton width={40} height={16} borderRadius={12} style={{ marginBottom: 12 }} />
        <Skeleton width="70%" height={24} style={{ marginBottom: 8 }} />
        <Skeleton width="100%" height={16} style={{ marginBottom: 4 }} />
        <Skeleton width="90%" height={16} style={{ marginBottom: 12 }} />
        <View className="flex-row items-center gap-4">
          <Skeleton width={80} height={14} />
          <Skeleton width={100} height={14} />
        </View>
      </View>
    </View>
  );
};

export const RepoCardSkeleton = () => {
  return (
    <View className="px-5 mb-3">
      <View className="rounded-lg p-4 bg-card border border-border">
        <Skeleton width="80%" height={20} style={{ marginBottom: 8 }} />
        <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
        <Skeleton width="85%" height={14} style={{ marginBottom: 12 }} />
        <View className="flex-row items-center gap-3">
          <Skeleton width={60} height={12} />
          <Skeleton width={60} height={12} />
          <Skeleton width={60} height={12} />
        </View>
      </View>
    </View>
  );
};

export const ProfileStatsSkeleton = () => {
  return (
    <View className="flex-row gap-2 mb-4">
      <View className="flex-1 bg-card border border-border rounded-lg p-3">
        <Skeleton width={50} height={24} style={{ marginBottom: 4 }} />
        <Skeleton width={40} height={12} />
      </View>
      <View className="flex-1 bg-card border border-border rounded-lg p-3">
        <Skeleton width={50} height={24} style={{ marginBottom: 4 }} />
        <Skeleton width={40} height={12} />
      </View>
      <View className="flex-1 bg-card border border-border rounded-lg p-3">
        <Skeleton width={50} height={24} style={{ marginBottom: 4 }} />
        <Skeleton width={40} height={12} />
      </View>
    </View>
  );
};
