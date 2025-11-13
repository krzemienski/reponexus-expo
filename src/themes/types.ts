/**
 * Theme Types
 * Defines the structure for code editor themes
 */

export interface CodeTheme {
  id: string;
  name: string;
  description: string;

  // Background colors
  background: string;
  backgroundSecondary: string;

  // Foreground colors
  foreground: string;
  foregroundDim: string;

  // UI Elements
  lineNumber: string;
  lineNumberActive: string;
  selection: string;
  cursor: string;
  border: string;

  // Syntax highlighting
  comment: string;
  keyword: string;
  string: string;
  number: string;
  function: string;
  class: string;
  variable: string;
  operator: string;
  tag: string;
  attribute: string;
  link: string;
  constant: string;
  type: string;

  // Semantic colors
  error: string;
  warning: string;
  info: string;
  success: string;
}

export interface FontSettings {
  family: 'system' | 'sf-mono' | 'menlo' | 'courier';
  size: number;
  lineHeight: number;
  weight: 'normal' | 'medium' | 'semibold';
}

export interface EditorSettings {
  showLineNumbers: boolean;
  wordWrap: boolean;
  tabSize: number;
  showWhitespace: boolean;
  enableMinimap: boolean;
}
