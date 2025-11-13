# Repository Details & Code Viewer Redesign Plan

## Overview
Complete redesign of repository details and code viewer screens with enhanced data visualization, customizable dark themes, settings functionality, and native mobile features.

## 1. Enhanced Repository Details Screen

### Current Issues
- Basic data presentation
- Limited visual hierarchy
- No interactive charts or graphs
- Missing contributor information
- No README preview

### Proposed Enhancements

#### A. Rich Data Visualization
- **Stats Dashboard**
  - Animated stat cards for stars, forks, watchers, issues
  - Trend indicators (up/down arrows with percentages)
  - Sparkline charts showing growth over time
  - Activity heatmap (commits by day/month)

- **Language Breakdown**
  - Horizontal bar chart showing language distribution
  - Color-coded by language (standard GitHub colors)
  - Percentage labels
  - Interactive press to filter

- **Contributors Section**
  - Avatar grid of top contributors
  - Contribution counts
  - Press to view contributor profile

- **README Preview**
  - Collapsible markdown preview
  - Syntax highlighting for code blocks
  - Link handling
  - Image loading

#### B. Enhanced Topics Display
- Chip-based topic tags
- Press to navigate to topic detail
- Color-coded by category (AI, Web, Mobile, etc.)
- Trending badge for hot topics

#### C. Recent Activity Timeline
- Recent commits list
- Release tags and versions
- Issue/PR activity indicators
- Visual timeline with icons

#### D. Action Buttons
- Star/Unstar (with animation)
- Fork count (link to forks)
- Watch status
- Clone URL (copy to clipboard with haptic feedback)
- Open in browser
- Share (native share sheet)

### Technical Implementation
- Use `react-native-chart-kit` for sparklines
- Use `react-native-markdown-display` for README
- Implement skeleton loading states
- Add pull-to-refresh
- Horizontal scroll for large datasets

---

## 2. Code Viewer Screen Redesign

### Current Issues
- No syntax highlighting
- Basic monospace display
- No theme options
- Timing out on GitHub API requests
- No search/navigation features

### Proposed Enhancements

#### A. Syntax Highlighting
Libraries to evaluate:
1. **react-syntax-highlighter** (web-based, might be heavy)
2. **react-native-code-highlighter** (native-optimized)
3. **Custom RegEx-based highlighter** (lightweight, limited languages)

**Recommendation**: Build custom lightweight highlighter with support for:
- JavaScript/TypeScript
- Python
- Java/Kotlin
- Swift
- Go
- Rust
- HTML/CSS
- JSON/YAML
- Markdown

#### B. Theme System (iTerm-inspired)
Dark themes based on popular iTerm color schemes:

1. **Dracula** (Default)
   - Background: `#282a36`
   - Foreground: `#f8f8f2`
   - Keywords: `#ff79c6`
   - Strings: `#f1fa8c`
   - Comments: `#6272a4`
   - Functions: `#50fa7b`

2. **Nord**
   - Background: `#2e3440`
   - Foreground: `#d8dee9`
   - Keywords: `#81a1c1`
   - Strings: `#a3be8c`
   - Comments: `#616e88`

3. **One Dark**
   - Background: `#282c34`
   - Foreground: `#abb2bf`
   - Keywords: `#c678dd`
   - Strings: `#98c379`
   - Comments: `#5c6370`

4. **Monokai**
   - Background: `#272822`
   - Foreground: `#f8f8f2`
   - Keywords: `#f92672`
   - Strings: `#e6db74`
   - Comments: `#75715e`

5. **Solarized Dark**
   - Background: `#002b36`
   - Foreground: `#839496`
   - Keywords: `#268bd2`
   - Strings: `#2aa198`
   - Comments: `#586e75`

6. **Tokyo Night**
   - Background: `#1a1b26`
   - Foreground: `#a9b1d6`
   - Keywords: `#bb9af7`
   - Strings: `#9ece6a`
   - Comments: `#565f89`

#### C. Enhanced Features
- **Line Numbers** (already implemented, enhance with current line highlight)
- **Syntax Highlighting** (apply selected theme)
- **Search in File** (highlight matches, jump to next/prev)
- **Go to Line** (quick navigation)
- **Word Wrap Toggle**
- **Font Size Controls** (zoom in/out)
- **Minimap** (optional, shows file structure)
- **Breadcrumb Navigation** (file path at top)
- **File Tree** (sidebar navigation)

#### D. Native Features
- **Haptic Feedback** on interactions
- **Long Press Context Menu**
  - Copy line
  - Copy selection
  - Share code snippet
  - Open in external editor
- **Swipe Gestures**
  - Swipe left/right to navigate files
  - Pinch to zoom
- **System Share Sheet** for code sharing

---

## 3. Settings Screen

### Location
Add to Profile tab or as floating action button

### Settings Categories

#### A. Appearance
- **Theme Selection**
  - Grid of theme previews
  - Live preview when selecting
  - Default: Dracula

- **Font Settings**
  - Font Family: System Monospace, SF Mono, Menlo, Courier New
  - Font Size: Slider (10-20pt, default 14)
  - Line Height: Slider (1.2-2.0, default 1.5)
  - Font Weight: Regular, Medium, Semibold

#### B. Code Viewer
- **Line Numbers**: Toggle on/off
- **Word Wrap**: Toggle on/off
- **Tab Size**: 2, 4, 8 spaces
- **Show Whitespace**: Toggle on/off
- **Minimap**: Toggle on/off

#### C. General
- **Haptic Feedback**: Toggle on/off
- **Pull-to-Refresh**: Toggle on/off
- **Auto-Refresh**: Toggle on/off
- **Cache Size**: Clear cache button

### Technical Implementation
- Store settings in AsyncStorage
- Create Zustand store for settings
- Provide React Context for theme access
- Hot-reload theme changes

---

## 4. Theme System Architecture

### Theme Structure
```typescript
interface CodeTheme {
  id: string;
  name: string;
  background: string;
  foreground: string;
  lineNumber: string;
  lineNumberActive: string;
  selection: string;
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
}
```

### Theme Store (Zustand)
```typescript
interface ThemeStore {
  currentTheme: CodeTheme;
  availableThemes: CodeTheme[];
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  showLineNumbers: boolean;
  wordWrap: boolean;
  tabSize: number;

  setTheme: (themeId: string) => void;
  setFontSize: (size: number) => void;
  setLineHeight: (height: number) => void;
  // ...other setters
}
```

---

## 5. Implementation Plan

### Phase 1: Fix Code Viewer Endpoint (Priority 1)
- [ ] Fix route matching issue in backend
- [ ] Add proper error handling
- [ ] Add timeout handling
- [ ] Test with various repositories

### Phase 2: Theme System (Priority 2)
- [ ] Create theme definitions (6 iTerm themes)
- [ ] Build Zustand store for theme management
- [ ] Create AsyncStorage persistence
- [ ] Build theme switcher component

### Phase 3: Settings Screen (Priority 2)
- [ ] Create SettingsScreen.tsx
- [ ] Add to navigation stack
- [ ] Build settings UI with sections
- [ ] Wire up all setting toggles
- [ ] Add theme preview grid

### Phase 4: Syntax Highlighting (Priority 3)
- [ ] Choose/build syntax highlighting solution
- [ ] Create token parser for each language
- [ ] Apply theme colors to tokens
- [ ] Test with real code files

### Phase 5: Enhanced Repository Details (Priority 4)
- [ ] Design new layout
- [ ] Add stats dashboard with charts
- [ ] Add README preview
- [ ] Add contributors section
- [ ] Add activity timeline
- [ ] Polish animations and transitions

### Phase 6: Enhanced Code Viewer Features (Priority 5)
- [ ] Add search in file
- [ ] Add go-to-line
- [ ] Add font controls
- [ ] Add minimap (optional)
- [ ] Add file tree navigation
- [ ] Add gesture controls

### Phase 7: Native Features & Polish (Priority 6)
- [ ] Add haptic feedback throughout
- [ ] Add animations and transitions
- [ ] Add skeleton loaders
- [ ] Add error boundaries
- [ ] Performance optimization
- [ ] Final testing

---

## 6. File Structure

```
src/
├── screens/
│   ├── RepoDetailScreen.tsx (enhanced)
│   ├── CodeViewerScreen.tsx (redesigned)
│   └── SettingsScreen.tsx (new)
├── components/
│   ├── code/
│   │   ├── SyntaxHighlighter.tsx
│   │   ├── LineNumbers.tsx
│   │   ├── CodeSearch.tsx
│   │   └── FileTree.tsx
│   ├── repo/
│   │   ├── StatsCard.tsx
│   │   ├── LanguageChart.tsx
│   │   ├── ContributorGrid.tsx
│   │   ├── ActivityTimeline.tsx
│   │   └── READMEPreview.tsx
│   └── settings/
│       ├── ThemeSelector.tsx
│       ├── FontSettings.tsx
│       └── SettingToggle.tsx
├── themes/
│   ├── index.ts
│   ├── dracula.ts
│   ├── nord.ts
│   ├── onedark.ts
│   ├── monokai.ts
│   ├── solarized.ts
│   └── tokyonight.ts
├── stores/
│   └── themeStore.ts
└── utils/
    ├── syntaxHighlight.ts
    └── codeParser.ts
```

---

## 7. Dependencies to Add

```json
{
  "dependencies": {
    "react-native-chart-kit": "^6.12.0",
    "react-native-markdown-display": "^7.0.0",
    "react-native-svg": "^13.4.0",
    "@react-native-async-storage/async-storage": "^1.19.3"
  }
}
```

---

## 8. Success Criteria

- [ ] Code viewer loads and displays files without errors
- [ ] All 6 themes are selectable and apply correctly
- [ ] Settings persist across app restarts
- [ ] Syntax highlighting works for 10+ languages
- [ ] Repository details show rich data visualization
- [ ] All interactions have haptic feedback
- [ ] Performance: 60fps scrolling on large files
- [ ] Accessibility: All interactive elements have labels
- [ ] Dark mode: All themes are dark-based

---

## Notes
- Prioritize stability and performance over feature completeness
- Test on both iOS and Android
- Consider file size limits for syntax highlighting (max 10,000 lines)
- Cache theme settings locally for instant load
- Progressive enhancement: Basic features first, advanced features later
