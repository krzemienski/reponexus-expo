/**
 * Monokai Theme
 * Based on the classic Monokai color scheme
 */

import type { CodeTheme } from './types';

export const monokaiTheme: CodeTheme = {
  id: 'monokai',
  name: 'Monokai',
  description: 'Classic dark theme with vibrant colors',

  // Background colors
  background: '#272822',
  backgroundSecondary: '#1e1f1c',

  // Foreground colors
  foreground: '#f8f8f2',
  foregroundDim: '#75715e',

  // UI Elements
  lineNumber: '#75715e',
  lineNumberActive: '#f8f8f2',
  selection: '#49483e',
  cursor: '#f8f8f0',
  border: '#3e3d32',

  // Syntax highlighting
  comment: '#75715e',
  keyword: '#f92672',
  string: '#e6db74',
  number: '#ae81ff',
  function: '#a6e22e',
  class: '#66d9ef',
  variable: '#f8f8f2',
  operator: '#f92672',
  tag: '#f92672',
  attribute: '#a6e22e',
  link: '#66d9ef',
  constant: '#ae81ff',
  type: '#66d9ef',

  // Semantic colors
  error: '#f92672',
  warning: '#e6db74',
  info: '#66d9ef',
  success: '#a6e22e',
};
