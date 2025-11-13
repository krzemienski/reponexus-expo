/**
 * Solarized Dark Theme
 * Based on Ethan Schoonover's Solarized Dark
 * https://ethanschoonover.com/solarized/
 */

import type { CodeTheme } from './types';

export const solarizedDarkTheme: CodeTheme = {
  id: 'solarized-dark',
  name: 'Solarized Dark',
  description: 'Precision colors for readability',

  // Background colors
  background: '#002b36',
  backgroundSecondary: '#073642',

  // Foreground colors
  foreground: '#839496',
  foregroundDim: '#586e75',

  // UI Elements
  lineNumber: '#586e75',
  lineNumberActive: '#839496',
  selection: '#073642',
  cursor: '#839496',
  border: '#073642',

  // Syntax highlighting
  comment: '#586e75',
  keyword: '#268bd2',
  string: '#2aa198',
  number: '#d33682',
  function: '#b58900',
  class: '#cb4b16',
  variable: '#839496',
  operator: '#859900',
  tag: '#268bd2',
  attribute: '#b58900',
  link: '#2aa198',
  constant: '#d33682',
  type: '#cb4b16',

  // Semantic colors
  error: '#dc322f',
  warning: '#cb4b16',
  info: '#268bd2',
  success: '#859900',
};
