/**
 * Tokyo Night Theme
 * Based on the Tokyo Night color scheme
 * https://github.com/tokyo-night/tokyo-night-vscode-theme
 */

import type { CodeTheme } from './types';

export const tokyoNightTheme: CodeTheme = {
  id: 'tokyo-night',
  name: 'Tokyo Night',
  description: 'Clean, dark blue theme',

  // Background colors
  background: '#1a1b26',
  backgroundSecondary: '#16161e',

  // Foreground colors
  foreground: '#a9b1d6',
  foregroundDim: '#565f89',

  // UI Elements
  lineNumber: '#565f89',
  lineNumberActive: '#a9b1d6',
  selection: '#283457',
  cursor: '#c0caf5',
  border: '#1f2335',

  // Syntax highlighting
  comment: '#565f89',
  keyword: '#bb9af7',
  string: '#9ece6a',
  number: '#ff9e64',
  function: '#7aa2f7',
  class: '#7dcfff',
  variable: '#c0caf5',
  operator: '#89ddff',
  tag: '#f7768e',
  attribute: '#bb9af7',
  link: '#2ac3de',
  constant: '#ff9e64',
  type: '#2ac3de',

  // Semantic colors
  error: '#f7768e',
  warning: '#e0af68',
  info: '#7aa2f7',
  success: '#9ece6a',
};
