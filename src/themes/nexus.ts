/**
 * Nexus Theme - Default Topic Nexus Theme
 * Black background with hot pink accents matching the app's design
 */

import type { CodeTheme } from './types';

export const nexusTheme: CodeTheme = {
  id: 'nexus',
  name: 'Nexus',
  description: 'Topic Nexus signature theme - flat black with hot pink',

  // Background colors - flat black
  background: '#0a0a0f',
  backgroundSecondary: '#1a1a2e',

  // Foreground colors
  foreground: '#ffffff',
  foregroundDim: '#9ca3af',

  // UI Elements
  lineNumber: '#6b7280',
  lineNumberActive: '#ffffff',
  selection: '#2a2a3e',
  cursor: '#ec4899',
  border: '#2a2a3e',

  // Syntax highlighting with hot pink accents
  comment: '#6b7280',
  keyword: '#ec4899', // hot pink
  string: '#f472b6', // lighter pink
  number: '#a855f7', // purple
  function: '#ec4899', // hot pink
  class: '#ec4899', // hot pink
  variable: '#ffffff',
  operator: '#ec4899', // hot pink
  tag: '#ec4899', // hot pink
  attribute: '#f472b6', // lighter pink
  link: '#ec4899', // hot pink
  constant: '#a855f7', // purple
  type: '#ec4899', // hot pink

  // Semantic colors
  error: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
  success: '#10b981',
};
