/**
 * Dracula Theme
 * Based on the popular Dracula color scheme
 * https://draculatheme.com/
 */

import type { CodeTheme } from './types';

export const draculaTheme: CodeTheme = {
  id: 'dracula',
  name: 'Dracula',
  description: 'Dark theme with vibrant colors',

  // Background colors
  background: '#282a36',
  backgroundSecondary: '#21222c',

  // Foreground colors
  foreground: '#f8f8f2',
  foregroundDim: '#6272a4',

  // UI Elements
  lineNumber: '#6272a4',
  lineNumberActive: '#f8f8f2',
  selection: '#44475a',
  cursor: '#f8f8f2',
  border: '#44475a',

  // Syntax highlighting
  comment: '#6272a4',
  keyword: '#ff79c6',
  string: '#f1fa8c',
  number: '#bd93f9',
  function: '#50fa7b',
  class: '#8be9fd',
  variable: '#f8f8f2',
  operator: '#ff79c6',
  tag: '#ff79c6',
  attribute: '#50fa7b',
  link: '#8be9fd',
  constant: '#bd93f9',
  type: '#8be9fd',

  // Semantic colors
  error: '#ff5555',
  warning: '#ffb86c',
  info: '#8be9fd',
  success: '#50fa7b',
};
