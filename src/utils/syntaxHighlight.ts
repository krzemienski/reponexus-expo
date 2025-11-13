/**
 * Syntax Highlighter
 * Lightweight syntax highlighting for code viewer
 */

import type { CodeTheme } from '../themes/types';

export interface Token {
  type: 'keyword' | 'string' | 'number' | 'comment' | 'function' | 'class' | 'operator' | 'tag' | 'attribute' | 'variable' | 'constant' | 'type' | 'text';
  value: string;
  color: string;
}

// Language detection patterns
const languagePatterns: Record<string, RegExp> = {
  javascript: /\.(js|jsx|mjs)$/i,
  typescript: /\.(ts|tsx)$/i,
  python: /\.py$/i,
  java: /\.java$/i,
  cpp: /\.(cpp|cc|cxx|hpp|h)$/i,
  c: /\.c$/i,
  csharp: /\.cs$/i,
  go: /\.go$/i,
  rust: /\.rs$/i,
  ruby: /\.rb$/i,
  php: /\.php$/i,
  swift: /\.swift$/i,
  kotlin: /\.kt$/i,
  html: /\.(html|htm)$/i,
  css: /\.(css|scss|sass|less)$/i,
  json: /\.json$/i,
  yaml: /\.(yaml|yml)$/i,
  markdown: /\.(md|markdown)$/i,
  shell: /\.(sh|bash|zsh)$/i,
};

export const detectLanguage = (filename: string): string => {
  for (const [lang, pattern] of Object.entries(languagePatterns)) {
    if (pattern.test(filename)) {
      return lang;
    }
  }
  return 'text';
};

// JavaScript/TypeScript patterns
const jsKeywords = /\b(const|let|var|function|class|if|else|for|while|do|switch|case|break|continue|return|import|export|from|default|async|await|try|catch|finally|throw|new|this|super|extends|implements|interface|type|enum|namespace|public|private|protected|static|readonly|abstract)\b/g;
const jsStrings = /(["'`])(?:(?=(\\?))\2.)*?\1/g;
const jsNumbers = /\b(\d+(\.\d+)?|0x[0-9a-fA-F]+)\b/g;
const jsComments = /(\/\/.*$|\/\*[\s\S]*?\*\/)/gm;
const jsFunctions = /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?=\()/g;
const jsOperators = /([+\-*/%=<>!&|^~?:]+)/g;

// Python patterns
const pyKeywords = /\b(def|class|if|elif|else|for|while|break|continue|return|import|from|as|try|except|finally|raise|with|lambda|pass|global|nonlocal|assert|del|yield|in|is|not|and|or|True|False|None)\b/g;
const pyStrings = /(["'])(?:(?=(\\?))\2.)*?\1|"""[\s\S]*?"""|'''[\s\S]*?'''/g;
const pyComments = /#.*$/gm;
const pyFunctions = /\b([a-zA-Z_][a-zA-Z0-9_]*)\s*(?=\()/g;
const pyDecorators = /@[a-zA-Z_][a-zA-Z0-9_]*/g;

// HTML patterns
const htmlTags = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
const htmlAttributes = /\s+([a-zA-Z-]+)(?==)/g;
const htmlStrings = /(["'])(?:(?=(\\?))\2.)*?\1/g;
const htmlComments = /<!--[\s\S]*?-->/g;

// CSS patterns
const cssSelectors = /([.#]?[a-zA-Z][a-zA-Z0-9-_]*)\s*\{/g;
const cssProperties = /([a-zA-Z-]+)\s*:/g;
const cssValues = /:\s*([^;]+);/g;
const cssComments = /\/\*[\s\S]*?\*\//g;

/**
 * Tokenize code based on language
 */
export const tokenize = (code: string, language: string, theme: CodeTheme): Token[] => {
  const tokens: Token[] = [];

  switch (language) {
    case 'javascript':
    case 'typescript':
      return tokenizeJavaScript(code, theme);
    case 'python':
      return tokenizePython(code, theme);
    case 'html':
      return tokenizeHTML(code, theme);
    case 'css':
      return tokenizeCSS(code, theme);
    case 'json':
      return tokenizeJSON(code, theme);
    default:
      return [{ type: 'text', value: code, color: theme.foreground }];
  }
};

function tokenizeJavaScript(code: string, theme: CodeTheme): Token[] {
  const tokens: Token[] = [];

  // Simple tokenization - split by lines for better performance
  const lines = code.split('\n');

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      tokens.push({ type: 'text', value: '\n', color: theme.foreground });
    }

    // Check for comments first (they override everything else)
    if (line.trim().startsWith('//')) {
      tokens.push({ type: 'comment', value: line, color: theme.comment });
      return;
    }

    let processed = false;

    // Check for string literals
    const stringMatch = line.match(jsStrings);
    if (stringMatch) {
      // Complex line with strings - tokenize carefully
      let pos = 0;
      const replacer = (match: string, ...args: any[]): string => {
        const offset = args[args.length - 2];
        if (offset > pos) {
          tokens.push(...tokenizeSimpleLine(line.substring(pos, offset), theme));
        }
        tokens.push({ type: 'string', value: match, color: theme.string });
        pos = offset + match.length;
        return match;
      };
      line.replace(jsStrings, replacer);
      if (pos < line.length) {
        tokens.push(...tokenizeSimpleLine(line.substring(pos), theme));
      }
      processed = true;
    }

    if (!processed) {
      tokens.push(...tokenizeSimpleLine(line, theme));
    }
  });

  return tokens;
}

function tokenizeSimpleLine(line: string, theme: CodeTheme): Token[] {
  const tokens: Token[] = [];
  const words = line.split(/(\s+|[{}()\[\];,.])/);

  words.forEach(word => {
    if (!word) return;

    if (/^\s+$/.test(word)) {
      tokens.push({ type: 'text', value: word, color: theme.foreground });
    } else if (jsKeywords.test(word)) {
      tokens.push({ type: 'keyword', value: word, color: theme.keyword });
    } else if (/^\d+/.test(word)) {
      tokens.push({ type: 'number', value: word, color: theme.number });
    } else if (/^[{}()\[\];,.]$/.test(word)) {
      tokens.push({ type: 'operator', value: word, color: theme.operator });
    } else {
      tokens.push({ type: 'text', value: word, color: theme.foreground });
    }
  });

  return tokens;
}

function tokenizePython(code: string, theme: CodeTheme): Token[] {
  const tokens: Token[] = [];
  const lines = code.split('\n');

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      tokens.push({ type: 'text', value: '\n', color: theme.foreground });
    }

    // Comments
    if (line.trim().startsWith('#')) {
      tokens.push({ type: 'comment', value: line, color: theme.comment });
      return;
    }

    // Decorators
    if (line.trim().startsWith('@')) {
      tokens.push({ type: 'function', value: line, color: theme.function });
      return;
    }

    // Simple tokenization
    tokens.push(...tokenizeSimpleLine(line, theme));
  });

  return tokens;
}

function tokenizeHTML(code: string, theme: CodeTheme): Token[] {
  const tokens: Token[] = [];
  let lastIndex = 0;

  // Process tags
  const replacer = (match: string, tagName: string, offset: number): string => {
    if (offset > lastIndex) {
      tokens.push({ type: 'text', value: code.substring(lastIndex, offset), color: theme.foreground });
    }
    tokens.push({ type: 'tag', value: match, color: theme.tag });
    lastIndex = offset + match.length;
    return match;
  };

  code.replace(htmlTags, replacer);

  if (lastIndex < code.length) {
    tokens.push({ type: 'text', value: code.substring(lastIndex), color: theme.foreground });
  }

  return tokens;
}

function tokenizeCSS(code: string, theme: CodeTheme): Token[] {
  const tokens: Token[] = [];
  const lines = code.split('\n');

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      tokens.push({ type: 'text', value: '\n', color: theme.foreground });
    }

    // Comments
    if (line.trim().startsWith('/*')) {
      tokens.push({ type: 'comment', value: line, color: theme.comment });
      return;
    }

    // Properties
    if (line.includes(':')) {
      const [prop, ...rest] = line.split(':');
      tokens.push({ type: 'attribute', value: prop, color: theme.attribute });
      tokens.push({ type: 'operator', value: ':', color: theme.operator });
      tokens.push({ type: 'string', value: rest.join(':'), color: theme.string });
      return;
    }

    tokens.push({ type: 'text', value: line, color: theme.foreground });
  });

  return tokens;
}

function tokenizeJSON(code: string, theme: CodeTheme): Token[] {
  const tokens: Token[] = [];
  const lines = code.split('\n');

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      tokens.push({ type: 'text', value: '\n', color: theme.foreground });
    }

    // Property keys
    const replacer = (match: string, key: string, offset: number): string => {
      if (offset > 0) {
        tokens.push({ type: 'text', value: line.substring(0, offset), color: theme.foreground });
      }
      tokens.push({ type: 'attribute', value: `"${key}"`, color: theme.attribute });
      tokens.push({ type: 'operator', value: ':', color: theme.operator });
      return match;
    };

    line.replace(/"([^"]+)":/g, replacer);
  });

  return tokens;
}

/**
 * Highlight a single line (for performance)
 */
export const highlightLine = (line: string, language: string, theme: CodeTheme): string => {
  // For simple highlighting, return the line with basic color
  return line;
};
