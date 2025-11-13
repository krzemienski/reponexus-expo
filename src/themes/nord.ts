/**
 * Nord Theme
 * Based on the Nord color palette
 * https://www.nordtheme.com/
 */

import type { CodeTheme } from './types';

export const nordTheme: CodeTheme = {
  id: 'nord',
  name: 'Nord',
  description: 'Arctic, north-bluish color palette',

  // Background colors
  background: '#2e3440',
  backgroundSecondary: '#3b4252',

  // Foreground colors
  foreground: '#d8dee9',
  foregroundDim: '#616e88',

  // UI Elements
  lineNumber: '#616e88',
  lineNumberActive: '#d8dee9',
  selection: '#434c5e',
  cursor: '#d8dee9',
  border: '#4c566a',

  // Syntax highlighting
  comment: '#616e88',
  keyword: '#81a1c1',
  string: '#a3be8c',
  number: '#b48ead',
  function: '#88c0d0',
  class: '#8fbcbb',
  variable: '#d8dee9',
  operator: '#81a1c1',
  tag: '#81a1c1',
  attribute: '#8fbcbb',
  link: '#88c0d0',
  constant: '#b48ead',
  type: '#8fbcbb',

  // Semantic colors
  error: '#bf616a',
  warning: '#ebcb8b',
  info: '#88c0d0',
  success: '#a3be8c',
};
