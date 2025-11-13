/**
 * One Dark Theme
 * Based on Atom's One Dark theme
 */

import type { CodeTheme } from './types';

export const oneDarkTheme: CodeTheme = {
  id: 'onedark',
  name: 'One Dark',
  description: 'Iconic dark theme from Atom',

  // Background colors
  background: '#282c34',
  backgroundSecondary: '#21252b',

  // Foreground colors
  foreground: '#abb2bf',
  foregroundDim: '#5c6370',

  // UI Elements
  lineNumber: '#5c6370',
  lineNumberActive: '#abb2bf',
  selection: '#3e4451',
  cursor: '#528bff',
  border: '#181a1f',

  // Syntax highlighting
  comment: '#5c6370',
  keyword: '#c678dd',
  string: '#98c379',
  number: '#d19a66',
  function: '#61afef',
  class: '#e5c07b',
  variable: '#e06c75',
  operator: '#56b6c2',
  tag: '#e06c75',
  attribute: '#d19a66',
  link: '#61afef',
  constant: '#d19a66',
  type: '#e5c07b',

  // Semantic colors
  error: '#e06c75',
  warning: '#e5c07b',
  info: '#61afef',
  success: '#98c379',
};
