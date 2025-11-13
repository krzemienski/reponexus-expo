/**
 * Theme Store
 * Manages code editor theme and settings with persistence
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CodeTheme, FontSettings, EditorSettings } from '../themes/types';
import { nexusTheme, getThemeById } from '../themes';

interface ThemeStore {
  // Current theme
  currentTheme: CodeTheme;

  // Font settings
  fontSettings: FontSettings;

  // Editor settings
  editorSettings: EditorSettings;

  // Haptic feedback
  hapticsEnabled: boolean;

  // Loading state
  isLoaded: boolean;

  // Actions
  setTheme: (themeId: string) => void;
  setFontSize: (size: number) => void;
  setLineHeight: (height: number) => void;
  setFontFamily: (family: FontSettings['family']) => void;
  setFontWeight: (weight: FontSettings['weight']) => void;
  toggleLineNumbers: () => void;
  toggleWordWrap: () => void;
  setTabSize: (size: number) => void;
  toggleWhitespace: () => void;
  toggleMinimap: () => void;
  toggleHaptics: () => void;

  // Persistence
  loadSettings: () => Promise<void>;
  saveSettings: () => Promise<void>;
}

const STORAGE_KEY = 'theme_settings';

const defaultFontSettings: FontSettings = {
  family: 'system',
  size: 16,  // Increased from 14 for better readability
  lineHeight: 1.5,
  weight: 'normal',
};

const defaultEditorSettings: EditorSettings = {
  showLineNumbers: true,
  wordWrap: false,
  tabSize: 4,
  showWhitespace: false,
  enableMinimap: false,
};

export const useThemeStore = create<ThemeStore>((set, get) => ({
  currentTheme: nexusTheme,
  fontSettings: defaultFontSettings,
  editorSettings: defaultEditorSettings,
  hapticsEnabled: true,
  isLoaded: false,

  setTheme: (themeId: string) => {
    const theme = getThemeById(themeId);
    set({ currentTheme: theme });
    get().saveSettings();
  },

  setFontSize: (size: number) => {
    set(state => ({
      fontSettings: { ...state.fontSettings, size }
    }));
    get().saveSettings();
  },

  setLineHeight: (lineHeight: number) => {
    set(state => ({
      fontSettings: { ...state.fontSettings, lineHeight }
    }));
    get().saveSettings();
  },

  setFontFamily: (family: FontSettings['family']) => {
    set(state => ({
      fontSettings: { ...state.fontSettings, family }
    }));
    get().saveSettings();
  },

  setFontWeight: (weight: FontSettings['weight']) => {
    set(state => ({
      fontSettings: { ...state.fontSettings, weight }
    }));
    get().saveSettings();
  },

  toggleLineNumbers: () => {
    set(state => ({
      editorSettings: { ...state.editorSettings, showLineNumbers: !state.editorSettings.showLineNumbers }
    }));
    get().saveSettings();
  },

  toggleWordWrap: () => {
    set(state => ({
      editorSettings: { ...state.editorSettings, wordWrap: !state.editorSettings.wordWrap }
    }));
    get().saveSettings();
  },

  setTabSize: (tabSize: number) => {
    set(state => ({
      editorSettings: { ...state.editorSettings, tabSize }
    }));
    get().saveSettings();
  },

  toggleWhitespace: () => {
    set(state => ({
      editorSettings: { ...state.editorSettings, showWhitespace: !state.editorSettings.showWhitespace }
    }));
    get().saveSettings();
  },

  toggleMinimap: () => {
    set(state => ({
      editorSettings: { ...state.editorSettings, enableMinimap: !state.editorSettings.enableMinimap }
    }));
    get().saveSettings();
  },

  toggleHaptics: () => {
    set(state => ({ hapticsEnabled: !state.hapticsEnabled }));
    get().saveSettings();
  },

  loadSettings: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const settings = JSON.parse(stored);
        const theme = getThemeById(settings.themeId || 'nexus');

        set({
          currentTheme: theme,
          fontSettings: settings.fontSettings || defaultFontSettings,
          editorSettings: settings.editorSettings || defaultEditorSettings,
          hapticsEnabled: settings.hapticsEnabled ?? true,
          isLoaded: true,
        });
      } else {
        set({ isLoaded: true });
      }
    } catch (error) {
      console.error('Failed to load theme settings:', error);
      set({ isLoaded: true });
    }
  },

  saveSettings: async () => {
    const { currentTheme, fontSettings, editorSettings, hapticsEnabled } = get();

    try {
      const settings = {
        themeId: currentTheme.id,
        fontSettings,
        editorSettings,
        hapticsEnabled,
      };

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to save theme settings:', error);
    }
  },
}));
