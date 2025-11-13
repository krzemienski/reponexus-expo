/**
 * App Theme Store
 * Manages global app theme (light/dark mode) with persistence
 * Separate from code editor theme (themeStore.ts)
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';

export type AppThemeMode = 'light' | 'dark' | 'auto';

interface AppThemeStore {
  // Current theme mode
  themeMode: AppThemeMode;

  // Loading state
  isLoaded: boolean;

  // Actions
  setThemeMode: (mode: AppThemeMode) => void;

  // Persistence
  loadTheme: () => Promise<void>;
  saveTheme: () => Promise<void>;
}

const STORAGE_KEY = 'app_theme_mode';

export const useAppThemeStore = create<AppThemeStore>((set, get) => ({
  themeMode: 'dark', // Default to dark mode
  isLoaded: false,

  setThemeMode: (mode: AppThemeMode) => {
    set({ themeMode: mode });
    get().saveTheme();
  },

  loadTheme: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const mode = JSON.parse(stored) as AppThemeMode;
        set({ themeMode: mode, isLoaded: true });
      } else {
        set({ isLoaded: true });
      }
    } catch (error) {
      console.error('Failed to load app theme:', error);
      set({ isLoaded: true });
    }
  },

  saveTheme: async () => {
    const { themeMode } = get();

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(themeMode));
    } catch (error) {
      console.error('Failed to save app theme:', error);
    }
  },
}));
