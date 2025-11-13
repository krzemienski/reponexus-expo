/**
 * Settings Screen
 * Theme, font, and editor customization
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Palette,
  Type,
  Settings as SettingsIcon,
  Code2,
  Vibrate,
  RotateCcw,
  ChevronRight,
  Moon,
  Sun,
  Smartphone,
} from 'lucide-react-native';
import { useThemeStore } from '@/stores/themeStore';
import { useAppThemeStore } from '@/stores/appThemeStore';
import { useColorScheme } from 'nativewind';
import { themes } from '@/themes';
import * as Haptics from 'expo-haptics';
import type { RootStackScreenProps } from '@/navigation/types';

type Props = RootStackScreenProps<'SettingsScreen'>;

const SettingsScreen = ({ navigation }: Props) => {
  // Code editor theme store
  const currentTheme = useThemeStore(s => s.currentTheme);
  const fontSettings = useThemeStore(s => s.fontSettings);
  const editorSettings = useThemeStore(s => s.editorSettings);
  const hapticsEnabled = useThemeStore(s => s.hapticsEnabled);
  const isLoaded = useThemeStore(s => s.isLoaded);

  const setTheme = useThemeStore(s => s.setTheme);
  const setFontSize = useThemeStore(s => s.setFontSize);
  const setLineHeight = useThemeStore(s => s.setLineHeight);
  const setFontFamily = useThemeStore(s => s.setFontFamily);
  const toggleLineNumbers = useThemeStore(s => s.toggleLineNumbers);
  const toggleWordWrap = useThemeStore(s => s.toggleWordWrap);
  const setTabSize = useThemeStore(s => s.setTabSize);
  const toggleHaptics = useThemeStore(s => s.toggleHaptics);
  const loadSettings = useThemeStore(s => s.loadSettings);

  // App theme store (light/dark mode)
  const appThemeMode = useAppThemeStore(s => s.themeMode);
  const setAppThemeMode = useAppThemeStore(s => s.setThemeMode);
  const loadAppTheme = useAppThemeStore(s => s.loadTheme);
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    if (!isLoaded) {
      loadSettings();
    }
    loadAppTheme();
  }, [isLoaded, loadSettings, loadAppTheme]);

  // Apply theme mode changes
  useEffect(() => {
    if (appThemeMode === 'auto') {
      // Auto mode uses system preference
      setColorScheme('system');
    } else {
      setColorScheme(appThemeMode);
    }
  }, [appThemeMode, setColorScheme]);

  const triggerHaptic = () => {
    if (hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const fontFamilyOptions = [
    { value: 'system', label: 'System' },
    { value: 'sf-mono', label: 'SF Mono' },
    { value: 'menlo', label: 'Menlo' },
    { value: 'courier', label: 'Courier' },
  ];

  const tabSizeOptions = [2, 4, 8];

  if (!isLoaded) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#7c0051" />
        <Text className="text-muted-foreground mt-4">Loading settings...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} className="flex-1">
        <ScrollView className="flex-1">
          {/* Header */}
          <View className="px-5 py-6 border-b border-border">
            <View className="flex-row items-center">
              <SettingsIcon size={28} color="#7c0051" />
              <Text className="text-foreground text-3xl font-bold ml-3">Settings</Text>
            </View>
            <Text className="text-muted-foreground text-sm mt-2">
              Customize your app and code viewing experience
            </Text>
          </View>

          {/* App Theme Section (Light/Dark Mode) */}
          <View className="px-5 py-6 border-b border-border">
            <View className="flex-row items-center mb-4">
              <Moon size={20} color="#7c0051" />
              <Text className="text-foreground text-lg font-bold ml-2">App Theme</Text>
            </View>
            <Text className="text-muted-foreground text-sm mb-4">
              Choose between light, dark, or automatic theme
            </Text>

            <View className="flex-row gap-3">
              {/* Light Mode */}
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setAppThemeMode('light');
                }}
                className="flex-1"
              >
                <View
                  className={`rounded-lg p-4 border-2 ${
                    appThemeMode === 'light' ? 'border-primary bg-primary/10' : 'border-border bg-card'
                  }`}
                >
                  <View className="items-center">
                    <Sun size={24} color={appThemeMode === 'light' ? '#7c0051' : '#6b7280'} />
                    <Text className={`text-sm font-semibold mt-2 ${appThemeMode === 'light' ? 'text-primary' : 'text-muted-foreground'}`}>
                      Light
                    </Text>
                  </View>
                  {appThemeMode === 'light' && (
                    <View className="absolute top-2 right-2 bg-primary rounded-full w-5 h-5 items-center justify-center">
                      <Text className="text-white text-xs font-bold">✓</Text>
                    </View>
                  )}
                </View>
              </Pressable>

              {/* Dark Mode */}
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setAppThemeMode('dark');
                }}
                className="flex-1"
              >
                <View
                  className={`rounded-lg p-4 border-2 ${
                    appThemeMode === 'dark' ? 'border-primary bg-primary/10' : 'border-border bg-card'
                  }`}
                >
                  <View className="items-center">
                    <Moon size={24} color={appThemeMode === 'dark' ? '#7c0051' : '#6b7280'} />
                    <Text className={`text-sm font-semibold mt-2 ${appThemeMode === 'dark' ? 'text-primary' : 'text-muted-foreground'}`}>
                      Dark
                    </Text>
                  </View>
                  {appThemeMode === 'dark' && (
                    <View className="absolute top-2 right-2 bg-primary rounded-full w-5 h-5 items-center justify-center">
                      <Text className="text-white text-xs font-bold">✓</Text>
                    </View>
                  )}
                </View>
              </Pressable>

              {/* Auto Mode */}
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setAppThemeMode('auto');
                }}
                className="flex-1"
              >
                <View
                  className={`rounded-lg p-4 border-2 ${
                    appThemeMode === 'auto' ? 'border-primary bg-primary/10' : 'border-border bg-card'
                  }`}
                >
                  <View className="items-center">
                    <Smartphone size={24} color={appThemeMode === 'auto' ? '#7c0051' : '#6b7280'} />
                    <Text className={`text-sm font-semibold mt-2 ${appThemeMode === 'auto' ? 'text-primary' : 'text-muted-foreground'}`}>
                      Auto
                    </Text>
                  </View>
                  {appThemeMode === 'auto' && (
                    <View className="absolute top-2 right-2 bg-primary rounded-full w-5 h-5 items-center justify-center">
                      <Text className="text-white text-xs font-bold">✓</Text>
                    </View>
                  )}
                </View>
              </Pressable>
            </View>
            <Text className="text-muted-foreground text-xs mt-3 text-center">
              {appThemeMode === 'auto'
                ? `Currently using ${colorScheme === 'dark' ? 'dark' : 'light'} mode based on system settings`
                : `App is in ${appThemeMode} mode`
              }
            </Text>
          </View>

          {/* Code Editor Theme Section */}
          <View className="px-5 py-6 border-b border-border">
            <View className="flex-row items-center mb-4">
              <Palette size={20} color="#7c0051" />
              <Text className="text-foreground text-lg font-bold ml-2">Code Editor Theme</Text>
            </View>
            <Text className="text-muted-foreground text-sm mb-4">
              Choose your code editor color scheme
            </Text>

            {/* Theme Grid */}
            <View className="flex-row flex-wrap gap-3">
              {themes.map((theme) => (
                <Pressable
                  key={theme.id}
                  onPress={() => {
                    triggerHaptic();
                    setTheme(theme.id);
                  }}
                  className="flex-1 min-w-[45%]"
                >
                  <View
                    className={`rounded-lg overflow-hidden border-2 ${
                      currentTheme.id === theme.id ? 'border-primary' : 'border-border'
                    }`}
                  >
                    {/* Theme Preview */}
                    <View style={{ backgroundColor: theme.background }} className="p-3">
                      <Text style={{ color: theme.foreground }} className="text-xs font-mono">
                        const <Text style={{ color: theme.keyword }}>code</Text> ={' '}
                        <Text style={{ color: theme.string }}>{'\"preview\"'}</Text>;
                      </Text>
                      <Text style={{ color: theme.comment }} className="text-xs font-mono">
                        {`// ${theme.name}`}
                      </Text>
                    </View>

                    {/* Theme Name */}
                    <View className="bg-card p-2 border-t border-border">
                      <Text className="text-foreground text-sm font-semibold">
                        {theme.name}
                      </Text>
                      <Text className="text-muted-foreground text-xs" numberOfLines={1}>
                        {theme.description}
                      </Text>
                    </View>

                    {/* Selected Indicator */}
                    {currentTheme.id === theme.id && (
                      <View className="absolute top-2 right-2 bg-primary rounded-full w-6 h-6 items-center justify-center">
                        <Text className="text-white text-xs font-bold">✓</Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Font Section */}
          <View className="px-5 py-6 border-b border-border">
            <View className="flex-row items-center mb-4">
              <Type size={20} color="#7c0051" />
              <Text className="text-foreground text-lg font-bold ml-2">Font</Text>
            </View>

            {/* Font Family */}
            <Text className="text-muted-foreground text-sm mb-2">Font Family</Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {fontFamilyOptions.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    triggerHaptic();
                    setFontFamily(option.value as any);
                  }}
                  className={`px-4 py-2 rounded-lg border ${
                    fontSettings.family === option.value
                      ? 'bg-primary border-primary'
                      : 'bg-secondary border-border'
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      fontSettings.family === option.value
                        ? 'text-white'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Font Size */}
            <View className="mb-4">
              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-muted-foreground text-sm">Font Size</Text>
                <Text className="text-foreground text-sm font-bold">{fontSettings.size}pt</Text>
              </View>
              <View className="flex-row gap-2">
                {[10, 12, 14, 16, 18, 20].map((size) => (
                  <Pressable
                    key={size}
                    onPress={() => {
                      triggerHaptic();
                      setFontSize(size);
                    }}
                    className={`flex-1 py-2 rounded-lg border ${
                      fontSettings.size === size
                        ? 'bg-primary border-primary'
                        : 'bg-secondary border-border'
                    }`}
                  >
                    <Text
                      className={`text-center text-sm font-semibold ${
                        fontSettings.size === size ? 'text-white' : 'text-muted-foreground'
                      }`}
                    >
                      {size}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Line Height */}
            <View>
              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-muted-foreground text-sm">Line Height</Text>
                <Text className="text-foreground text-sm font-bold">
                  {fontSettings.lineHeight.toFixed(1)}
                </Text>
              </View>
              <View className="flex-row gap-2">
                {[1.2, 1.4, 1.5, 1.6, 1.8, 2.0].map((height) => (
                  <Pressable
                    key={height}
                    onPress={() => {
                      triggerHaptic();
                      setLineHeight(height);
                    }}
                    className={`flex-1 py-2 rounded-lg border ${
                      fontSettings.lineHeight === height
                        ? 'bg-primary border-primary'
                        : 'bg-secondary border-border'
                    }`}
                  >
                    <Text
                      className={`text-center text-sm font-semibold ${
                        fontSettings.lineHeight === height
                          ? 'text-white'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {height.toFixed(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Editor Section */}
          <View className="px-5 py-6 border-b border-border">
            <View className="flex-row items-center mb-4">
              <Code2 size={20} color="#7c0051" />
              <Text className="text-foreground text-lg font-bold ml-2">Editor</Text>
            </View>

            {/* Line Numbers Toggle */}
            <View className="flex-row justify-between items-center py-3 border-b border-border">
              <View className="flex-1">
                <Text className="text-foreground text-sm font-semibold">Line Numbers</Text>
                <Text className="text-muted-foreground text-xs">
                  Show line numbers in code viewer
                </Text>
              </View>
              <Switch
                value={editorSettings.showLineNumbers}
                onValueChange={() => {
                  triggerHaptic();
                  toggleLineNumbers();
                }}
                trackColor={{ false: '#3e3e3e', true: '#7c0051' }}
                thumbColor={editorSettings.showLineNumbers ? '#ffffff' : '#f4f4f4'}
              />
            </View>

            {/* Word Wrap Toggle */}
            <View className="flex-row justify-between items-center py-3 border-b border-border">
              <View className="flex-1">
                <Text className="text-foreground text-sm font-semibold">Word Wrap</Text>
                <Text className="text-muted-foreground text-xs">
                  Wrap long lines instead of scrolling
                </Text>
              </View>
              <Switch
                value={editorSettings.wordWrap}
                onValueChange={() => {
                  triggerHaptic();
                  toggleWordWrap();
                }}
                trackColor={{ false: '#3e3e3e', true: '#7c0051' }}
                thumbColor={editorSettings.wordWrap ? '#ffffff' : '#f4f4f4'}
              />
            </View>

            {/* Tab Size */}
            <View className="py-3">
              <Text className="text-foreground text-sm font-semibold mb-2">Tab Size</Text>
              <Text className="text-muted-foreground text-xs mb-3">
                Number of spaces per tab
              </Text>
              <View className="flex-row gap-3">
                {tabSizeOptions.map((size) => (
                  <Pressable
                    key={size}
                    onPress={() => {
                      triggerHaptic();
                      setTabSize(size);
                    }}
                    className={`flex-1 py-3 rounded-lg border ${
                      editorSettings.tabSize === size
                        ? 'bg-primary border-primary'
                        : 'bg-secondary border-border'
                    }`}
                  >
                    <Text
                      className={`text-center text-sm font-semibold ${
                        editorSettings.tabSize === size
                          ? 'text-white'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {size} spaces
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* General Section */}
          <View className="px-5 py-6">
            <Text className="text-foreground text-lg font-bold mb-4">General</Text>

            {/* Haptic Feedback Toggle */}
            <View className="flex-row justify-between items-center py-3">
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Vibrate size={16} color="#7c0051" />
                  <Text className="text-foreground text-sm font-semibold ml-2">
                    Haptic Feedback
                  </Text>
                </View>
                <Text className="text-muted-foreground text-xs mt-1">
                  Vibrate on button presses and interactions
                </Text>
              </View>
              <Switch
                value={hapticsEnabled}
                onValueChange={() => {
                  if (hapticsEnabled) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                  toggleHaptics();
                }}
                trackColor={{ false: '#3e3e3e', true: '#7c0051' }}
                thumbColor={hapticsEnabled ? '#ffffff' : '#f4f4f4'}
              />
            </View>
          </View>

          {/* Bottom Padding */}
          <View className="h-20" />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default SettingsScreen;
