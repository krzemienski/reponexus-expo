/**
 * Themes Index
 * Exports all available code themes
 */

import { nexusTheme } from './nexus';
import { draculaTheme } from './dracula';
import { nordTheme } from './nord';
import { oneDarkTheme } from './onedark';
import { monokaiTheme } from './monokai';
import { solarizedDarkTheme } from './solarized';
import { tokyoNightTheme } from './tokyonight';
import type { CodeTheme } from './types';

export * from './types';

export const themes: CodeTheme[] = [
  nexusTheme,
  draculaTheme,
  nordTheme,
  oneDarkTheme,
  monokaiTheme,
  solarizedDarkTheme,
  tokyoNightTheme,
];

export const getThemeById = (id: string): CodeTheme => {
  const theme = themes.find((t) => t.id === id);
  return theme || nexusTheme;
};

export {
  nexusTheme,
  draculaTheme,
  nordTheme,
  oneDarkTheme,
  monokaiTheme,
  solarizedDarkTheme,
  tokyoNightTheme,
};
