# 🎨 Topic Nexus - Complete Visual Design System

> **Last Updated:** November 6, 2025
> **App Name:** Topic Nexus
> **Platform:** iOS & Android (React Native + Expo)
> **Design Theme:** Dark Mode with Magenta Accents

---

## 📋 Table of Contents

1. [Design Philosophy](#design-philosophy)
2. [Color System](#color-system)
3. [Typography](#typography)
4. [Spacing & Layout](#spacing--layout)
5. [Component Library](#component-library)
6. [Screen Designs](#screen-designs)
7. [Interactions & Animations](#interactions--animations)
8. [Accessibility](#accessibility)

---

## 🎯 Design Philosophy

**Core Principles:**
- **Dark First**: Pure black background for OLED displays and battery efficiency
- **High Contrast**: White text on black for maximum readability
- **Magenta Accent**: Bold #7c0051 color for interactive elements and branding
- **Information Density**: Pack data efficiently while maintaining breathing room
- **Tactile Feedback**: Haptics on every interaction for premium feel
- **Smooth Animations**: 60fps transitions and micro-interactions

---

## 🌈 Color System

### Primary Colors

```css
/* Background & Surfaces */
--background: #000000;          /* Pure black - main background */
--foreground: #ffffff;          /* Pure white - main text */
--card: #000000;                /* Card background (same as bg) */
--border: #242424;              /* Very subtle gray borders */

/* Brand Colors */
--primary: #7c0051;             /* Magenta - buttons, links, accents */
--primary-foreground: #000000;  /* Black text on magenta */
--primary-light: rgba(124, 0, 81, 0.1);  /* 10% opacity magenta */
--primary-medium: rgba(124, 0, 81, 0.3); /* 30% opacity magenta */

/* Secondary Colors */
--secondary: #222222;           /* Dark gray - secondary backgrounds */
--secondary-foreground: #ffffff;/* White text on secondary */
--muted: #1d1d1d;              /* Very dark gray - muted backgrounds */
--muted-foreground: #a4a4a4;   /* Medium gray - secondary text */

/* Accent Colors */
--accent: #333333;              /* Charcoal - tertiary backgrounds */
--accent-foreground: #5200ce;   /* Purple - special accents */

/* Semantic Colors */
--success: #71f426;             /* Lime green - success states */
--warning: #af05ff;             /* Purple - warnings */
--error: #5b5bff;               /* Blue - errors */
--destructive: #5b5bff;         /* Blue - destructive actions */

/* AI Assistant Colors */
--ai-assistant-bg: #1a1a2e;     /* Dark blue-gray - AI message bubbles */
--ai-user-bg: #7c0051;          /* Magenta - user message bubbles */

/* GitHub Colors */
--github-black: #24292e;        /* GitHub brand black */
```

### Color Usage Guidelines

| Element | Color | Usage |
|---------|-------|-------|
| **Screen Background** | `#000000` | All screen backgrounds |
| **Primary Text** | `#ffffff` | Headers, titles, body text |
| **Secondary Text** | `#a4a4a4` | Descriptions, metadata, labels |
| **Interactive Elements** | `#7c0051` | Buttons, links, active states |
| **Cards** | `#000000` + `#242424` border | Content containers |
| **Input Fields** | `#222222` bg + `#242424` border | Text inputs, search bars |
| **Dividers** | `#242424` | Section separators |
| **Disabled States** | `#3f3f46` | Inactive buttons/elements |

---

## 📝 Typography

### Font System

**Font Family:**
- Primary: System Default (`-apple-system`, `Roboto`)
- Monospace: `Courier` (for code blocks)

### Type Scale

```css
/* Display */
--text-9xl: 80px;  /* Hero text (rarely used) */
--text-8xl: 72px;  /* Large hero */
--text-7xl: 64px;  /* Hero */
--text-6xl: 56px;  /* Page hero */
--text-5xl: 48px;  /* Section hero */
--text-4xl: 40px;  /* Large heading */
--text-3xl: 32px;  /* Screen titles */
--text-2xl: 24px;  /* Section headers */
--text-xl: 20px;   /* Card titles, large labels */
--text-lg: 18px;   /* Emphasized text */
--text-base: 14px; /* Body text, default */
--text-sm: 12px;   /* Small text, metadata */
--text-xs: 10px;   /* Tiny text, badges */
```

### Typography Hierarchy

| Element | Size | Weight | Color | Usage |
|---------|------|--------|-------|-------|
| **Screen Title** | 32px (3xl) | Bold | #ffffff | Main screen headers |
| **Section Header** | 24px (2xl) | Bold | #ffffff | Section titles |
| **Subsection Header** | 20px (xl) | Bold | #ffffff | Subsection titles |
| **Card Title** | 18px (lg) | Bold | #ffffff | Card headers |
| **Body Text** | 14px (base) | Regular | #ffffff | Main content |
| **Secondary Text** | 12px (sm) | Regular | #a4a4a4 | Descriptions, metadata |
| **Label** | 12px (sm) | Semibold | #a4a4a4 | Form labels, tags |
| **Badge** | 10px (xs) | Semibold | varies | Small indicators |
| **Button Text** | 14px (base) | Semibold | #ffffff | Button labels |

### Line Heights

```css
--leading-none: 1.0;     /* Tight headings */
--leading-tight: 1.25;   /* Headings */
--leading-normal: 1.5;   /* Body text */
--leading-relaxed: 1.625;/* Readable paragraphs */
--leading-loose: 2.0;    /* Spacious text */
```

---

## 📐 Spacing & Layout

### Spacing Scale

```css
--space-0: 0px;
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 20px;
--space-6: 24px;
--space-8: 32px;
--space-10: 40px;
--space-12: 48px;
--space-16: 64px;
--space-20: 80px;
```

### Common Spacing Patterns

| Element | Spacing | Usage |
|---------|---------|-------|
| **Screen Padding** | `px-5` (20px) | Horizontal screen edges |
| **Card Padding** | `p-4` (16px) | Inside cards |
| **Card Margin** | `mb-3` (12px) | Between cards |
| **Section Gap** | `gap-3` (12px) | Between sections |
| **Button Padding** | `py-3 px-6` | 12px vertical, 24px horizontal |
| **Icon Margin** | `ml-2` or `mr-2` (8px) | Space around icons |
| **List Item Gap** | `mb-3` (12px) | Between list items |

### Border Radius

```css
--radius-sm: 4px;    /* Small elements */
--radius-md: 6px;    /* Medium elements */
--radius-lg: 8px;    /* Cards, buttons */
--radius-xl: 12px;   /* Large cards */
--radius-2xl: 16px;  /* Message bubbles */
--radius-full: 9999px; /* Circular elements */
```

### Safe Areas

```jsx
// Top safe area (status bar)
<View className="pt-16">  // 64px top padding

// Bottom safe area (handled by SafeAreaView)
<SafeAreaView edges={['bottom']}>
```

---

## 🧩 Component Library

### 1. Buttons

#### Primary Button
```jsx
<Pressable className="bg-primary py-3 px-6 rounded-lg">
  <Text className="text-white font-semibold text-base">
    Button Text
  </Text>
</Pressable>
```
**Visual:** Magenta background, white text, 8px rounded

#### Secondary Button
```jsx
<Pressable className="bg-secondary border border-border py-3 px-6 rounded-lg">
  <Text className="text-foreground font-semibold text-base">
    Button Text
  </Text>
</Pressable>
```
**Visual:** Dark gray background, white text, subtle border

#### Icon Button
```jsx
<Pressable
  className="p-3 rounded-full"
  style={{ backgroundColor: "#7c0051" }}
>
  <Icon size={20} color="#fff" />
</Pressable>
```
**Visual:** Circular magenta button, white icon

#### Disabled State
```jsx
<Pressable
  disabled={true}
  className="bg-secondary py-3 px-6 rounded-lg opacity-50"
>
  <Text className="text-muted-foreground font-semibold">
    Disabled
  </Text>
</Pressable>
```

### 2. Cards

#### Standard Card
```jsx
<View className="bg-card border border-border rounded-lg p-4">
  {/* Card content */}
</View>
```
**Visual:** Black background, subtle gray border, 8px corners, 16px padding

#### Highlighted Card
```jsx
<View className="bg-card border-2 border-primary rounded-lg p-4">
  {/* Card content */}
</View>
```
**Visual:** Magenta border (2px) for emphasis

#### Secondary Card
```jsx
<View className="bg-secondary/50 rounded-lg p-3">
  {/* Card content */}
</View>
```
**Visual:** Semi-transparent gray background, no border

### 3. Input Fields

#### Text Input
```jsx
<View className="flex-row items-center bg-secondary rounded-lg px-4 py-3 border border-border">
  <Icon size={20} color="#6b7280" />
  <TextInput
    placeholder="Enter text..."
    placeholderTextColor="#6b7280"
    className="flex-1 ml-3 text-foreground text-base"
  />
</View>
```
**Visual:** Dark gray background, icon on left, placeholder in muted gray

#### Search Bar
```jsx
<View className="flex-row items-center bg-secondary rounded-lg px-4 py-3 mb-4 border border-border">
  <Search size={20} color="#6b7280" />
  <TextInput
    value={searchQuery}
    onChangeText={setSearchQuery}
    placeholder="Search topics..."
    placeholderTextColor="#6b7280"
    className="flex-1 ml-3 text-foreground text-base"
  />
</View>
```

### 4. Badges & Pills

#### Topic Pill
```jsx
<View className="px-4 py-2 rounded-lg flex-row items-center bg-secondary border border-border">
  <Hash size={14} color="#7c0051" />
  <Text className="text-foreground text-sm font-semibold ml-1">
    javascript
  </Text>
</View>
```

#### Status Badge
```jsx
<View className="bg-primary/10 rounded-full px-3 py-1">
  <Text className="text-primary text-xs font-semibold">
    Trending
  </Text>
</View>
```

#### Count Badge
```jsx
<View className="bg-primary rounded-full w-8 h-8 items-center justify-center">
  <Text className="text-white font-bold text-sm">#1</Text>
</View>
```

### 5. Progress Indicators

#### Progress Bar
```jsx
<View className="h-1 bg-secondary rounded-full overflow-hidden">
  <View
    className="bg-primary h-full"
    style={{ width: `${percentage}%` }}
  />
</View>
```

#### Loading Spinner
```jsx
<ActivityIndicator size="large" color="#7c0051" />
```

#### Skeleton Loader
```jsx
<View className="bg-secondary rounded-lg h-20 animate-pulse" />
```

### 6. Segmented Control

```jsx
<View className="flex-row border border-border rounded-lg overflow-hidden">
  {options.map((option) => (
    <Pressable
      key={option.value}
      onPress={() => setValue(option.value)}
      className={`px-3 py-1.5 ${
        value === option.value ? "bg-primary" : "bg-card"
      }`}
    >
      <Text className={`text-xs font-semibold ${
        value === option.value ? "text-white" : "text-muted-foreground"
      }`}>
        {option.label}
      </Text>
    </Pressable>
  ))}
</View>
```

### 7. Empty States

```jsx
<View className="flex-1 items-center justify-center px-8">
  <Icon size={64} color="#374151" />
  <Text className="text-foreground text-xl font-bold mt-4 text-center">
    No Data Found
  </Text>
  <Text className="text-muted-foreground text-center mt-2">
    Description of empty state
  </Text>
  <Pressable className="mt-6 bg-primary py-3 px-6 rounded-lg">
    <Text className="text-white font-bold">Action Button</Text>
  </Pressable>
</View>
```

---

## 📱 Screen Designs

### Screen 1: 🔥 Trending Tab

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ╔═══════════════════════════════════╗   │
│ ║ [64px safe area padding]          ║   │
│ ║ Trending Topics         [Header]  ║   │ <- text-3xl font-bold
│ ║ Discover the hottest topics...    ║   │ <- text-base text-muted
│ ║                                    ║   │
│ ║ ┌──────┐┌──────┐┌──────┐          ║   │
│ ║ │🔥Today││⏰Week││📅Month│          ║   │ <- Timeframe selector
│ ║ └──────┘└──────┘└──────┘          ║   │
│ ╚═══════════════════════════════════╝   │
│                                          │
│ ┌────────────────────────────────┐  #1  │ <- Topic Card
│ │ # React                        │      │
│ │ A JavaScript library for...    │      │
│ │ 🔥 8.5 trending │ 2.3M repos   │      │
│ │ ████████████░░░░                │      │ <- Progress bar
│ └────────────────────────────────┘      │
│                                          │
│ ┌────────────────────────────────┐  #2  │
│ │ # TypeScript                   │      │
│ │ TypeScript is a typed...       │      │
│ │ 🔥 7.2 trending │ 1.8M repos   │      │
│ │ ██████████░░░░░░                │      │
│ └────────────────────────────────┘      │
│                                          │
│ ... (Scrollable FlashList)              │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Header Section** (`pt-16 pb-6 px-5 bg-card border-b border-border`)
   - Title: `text-foreground text-3xl font-bold mb-2`
   - Subtitle: `text-muted-foreground text-base mb-6`
   - Fixed at top, doesn't scroll

2. **Timeframe Selector** (`flex-row gap-3`)
   - 3 equal-width buttons in a row
   - Active: `bg-primary border-primary` + white text
   - Inactive: `bg-secondary border-border` + muted text
   - Icon (16px) + text (text-sm font-semibold)
   - Haptic feedback on tap

3. **Topic Card** (`px-5 mb-3`)
   - Container: `rounded-lg p-4 bg-card border border-border`
   - **Rank Badge**: `absolute top-3 right-3 bg-primary rounded-full w-8 h-8`
     - White text, centered
   - **Title Row**:
     - Hash icon (20px, magenta) + topic name (text-xl font-bold)
   - **Description**:
     - `text-muted-foreground text-sm mb-3`
     - Max 2 lines with ellipsis
   - **Stats Row**: `flex-row items-center justify-between`
     - Left: TrendingUp icon + score + "trending score" label
     - Right: Repo count
   - **Progress Bar**: `mt-3 h-1 bg-secondary rounded-full`
     - Fill: `bg-primary` with dynamic width

4. **List Implementation**
   - `FlashList` for performance
   - `estimatedItemSize={140}`
   - Pull-to-refresh enabled
   - Content padding: `paddingTop: 20, paddingBottom: 100`

**Interactions:**
- Tap card → Navigate to Topic Detail Screen
- Tap timeframe button → Reload with new data + haptic
- Pull down → Refresh trending data
- Scroll → Smooth 60fps scrolling

**Loading State:**
- Shows 5 skeleton cards
- Skeleton: `bg-secondary rounded-lg` with pulse animation

**Empty/Error State:**
- Large TrendingUp icon (64px, gray)
- "No Trending Topics" title
- Error message
- "Try Again" button

---

### Screen 2: ✨ For You Tab

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ╔═══════════════════════════════════╗   │
│ ║ ✨ For You           🔄           ║   │ <- Header with regenerate
│ ║ Personalized recommendations...   ║   │
│ ║ 15 topics curated for you         ║   │
│ ╚═══════════════════════════════════╝   │
│                                          │
│ ┌────────────────────────────────┐  👥  │ <- Recommendation card
│ │ # Next.js                      │      │
│ │ ┌────────────────────────────┐ │      │
│ │ │ Because you follow React   │ │      │ <- Reason box
│ │ │ and TypeScript             │ │      │
│ │ └────────────────────────────┘ │      │
│ │ 🔥 8.3 match │ [Similar Users]│      │
│ │ ████████████░░░                │      │
│ └────────────────────────────────┘      │
│                                          │
│ ┌────────────────────────────────┐  🎯  │
│ │ # Svelte                       │      │
│ │ ┌────────────────────────────┐ │      │
│ │ │ Similar to topics you      │ │      │
│ │ │ follow                     │ │      │
│ │ └────────────────────────────┘ │      │
│ │ 🔥 7.8 match │ [Related Topics]│      │
│ │ ██████████░░░░░                │      │
│ └────────────────────────────────┘      │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Header** (`pt-16 pb-6 px-5 bg-card border-b border-border`)
   - Left: Sparkles icon (28px, magenta) + "For You" title
   - Right: RefreshCw icon (24px, magenta) - tappable
   - Subtitle: Shows cache status
   - Count: "X topics curated for you" (text-sm)

2. **Method Badge** (top-right of card)
   - `absolute top-3 right-3 bg-primary/10 rounded-full px-2 py-1`
   - Emoji indicator:
     - 👥 = Collaborative Filtering
     - 🎯 = Content-Based
     - 🔥 = Trending
     - ✨ = Recommended

3. **Recommendation Card**
   - Container: `rounded-lg p-4 bg-card border border-border`
   - **Title**: Hash icon + topic name (text-xl font-bold, flex-1, pr-12)
   - **Reason Box**: `bg-secondary/50 rounded-lg px-3 py-2 mb-3`
     - Text: `text-muted-foreground text-sm`
   - **Stats Row**:
     - Left: TrendingUp icon + match score + "match score"
     - Right: Method tag in pill (`bg-primary/10 rounded-full`)
   - **Score Bar**: Same as Trending tab

4. **Empty State**
   - Large Sparkles icon (64px)
   - "Follow topics to get personalized recommendations"
   - "Explore Topics" button → Navigate to HomeTab

**Interactions:**
- Tap regenerate icon → Fetch new recommendations + haptic
- Tap card → Navigate to Topic Detail Screen
- Pull down → Refresh recommendations

---

### Screen 3: 🔍 Explore Tab

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ╔═══════════════════════════════════╗   │
│ ║ Explore Topics                    ║   │
│ ║ Search and discover...            ║   │
│ ║                                   ║   │
│ ║ ┌───────────────────────────────┐ ║   │
│ ║ │ 🔍  Search topics...          │ ║   │ <- Search bar
│ ║ └───────────────────────────────┘ ║   │
│ ║                                   ║   │
│ ║ Popular Topics                    ║   │
│ ║ → [#javascript] [#react] [#py...] ║   │ <- Horizontal scroll
│ ╚═══════════════════════════════════╝   │
│                                          │
│ ┌────────────────────────────────┐      │
│ │ # Machine Learning  [♥Follow]  │      │ <- Follow button
│ │ Artificial intelligence and... │      │
│ │ 🔥 9.2 │ 450K repos            │      │
│ └────────────────────────────────┘      │
│                                          │
│ ┌────────────────────────────────┐      │
│ │ # Docker        [♥ Following]  │      │ <- Following state
│ │ Build, ship, and run...        │      │
│ │ 🔥 8.7 │ 320K repos            │      │
│ └────────────────────────────────┘      │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Search Bar** (`flex-row items-center bg-secondary rounded-lg px-4 py-3 mb-4 border border-border`)
   - Search icon (20px, gray)
   - TextInput with `flex-1 ml-3`
   - Placeholder color: `#6b7280`
   - Real-time search on text change

2. **Popular Topics Pills**
   - Horizontal `ScrollView` with `showsHorizontalScrollIndicator={false}`
   - Each pill: `px-4 py-2 rounded-lg bg-secondary border border-border`
   - Hash icon (14px, magenta) + topic name (text-sm font-semibold)
   - Gap between pills: `gap-2`

3. **Topic Card with Follow Button**
   - Base card styling same as other tabs
   - **Follow Button** (absolute top-3 right-3):
     - Not Following:
       - `bg-secondary rounded-full px-3 py-1.5`
       - Empty Heart icon (12px, gray)
       - "Follow" text (text-xs, muted)
     - Following:
       - `bg-primary/30 border border-primary rounded-full`
       - Filled Heart icon (12px, magenta)
       - "Following" text (text-xs, magenta)
   - Title row: `pr-24` to avoid overlap with button
   - Stats: Trending score + repo count

**Interactions:**
- Type in search → Results update real-time
- Tap popular pill → Navigate to Topic Detail
- Tap follow button → Toggle state + haptic (event.stopPropagation)
- Tap card → Navigate to Topic Detail

---

### Screen 4: 🤖 AI Tab

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ╔═══════════════════════════════════╗   │
│ ║ ┌───┐ AI Assistant               ║   │
│ ║ │ ✨│ Ask me about GitHub...      ║   │
│ ║ └───┘                             ║   │
│ ╚═══════════════════════════════════╝   │
│                                          │
│    ┌──────────────────────────┐          │ <- AI bubble (left)
│ [🤖│ Hi! I'm your AI         │          │
│    │ assistant...            │          │
│    └──────────────────────────┘          │
│                                          │
│         ┌──────────────────────┐     [👤]│ <- User bubble (right)
│         │ What is React?       │         │
│         └──────────────────────┘         │
│                                          │
│    ┌──────────────────────────┐          │
│ [🤖│ React is a JavaScript   │          │
│    │ library for building... │          │
│    └──────────────────────────┘          │
│                                          │
│ ┌──  Quick Actions (if empty)  ──┐      │
│ │ [What's trending?] [Find libs] │      │
│ │ [Explain Docker] [Best Python] │      │
│ └────────────────────────────────┘      │
│                                          │
│ ╔═══════════════════════════════════╗   │
│ ║ ┌─────────────────────────────┐  ║   │ <- Input area
│ ║ │ Ask me anything...     │ [📤] ║   │
│ ║ └─────────────────────────────┘  ║   │
│ ║ Powered by Claude AI • 0/500     ║   │
│ ╚═══════════════════════════════════╝   │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Header** (`px-5 py-6 border-b border-border bg-card`)
   - Icon container: `p-3 rounded-full` with `backgroundColor: "#7c0051"`
   - Sparkles icon (24px, white)
   - Title: "AI Assistant" (text-2xl font-bold)
   - Subtitle: "Ask me about GitHub topics and repos" (text-sm muted)

2. **Message Bubbles**
   - Container: `mb-4 items-start` (AI) or `items-end` (User)
   - Max width: `85%` of screen

   **AI Message:**
   - Avatar: `p-2 rounded-full` with `backgroundColor: "#1a1a2e"`
   - Bot icon (20px, pink #ec4899)
   - Bubble: `bg-#1a1a2e rounded-2xl rounded-tl-none px-4 py-3`
   - Text: white, text-base, leading-6

   **User Message:**
   - Avatar: `p-2 rounded-full` with `backgroundColor: "#7c0051"`
   - User icon (20px, white)
   - Bubble: `bg-#7c0051 rounded-2xl rounded-tr-none px-4 py-3`
   - Text: white, text-base, leading-6

3. **Loading Indicator** (when AI is responding)
   - Same layout as AI message
   - ActivityIndicator in bubble (small, #ec4899)

4. **Quick Actions** (shown only when chat is empty)
   - Label: "Quick Actions" (text-sm font-semibold muted)
   - Pills: `px-4 py-2 rounded-full border border-border bg-secondary`
   - Text: text-foreground text-sm
   - Layout: `flex-row flex-wrap gap-2`

5. **Input Area** (`px-4 py-3 border-t border-border bg-card`)
   - TextInput:
     - `flex-1 bg-secondary rounded-2xl px-4 py-3`
     - Multiline enabled
     - Max length: 500 characters
   - Send Button: `p-3 rounded-full`
     - Active (text entered): `backgroundColor: "#7c0051"`
     - Disabled: `backgroundColor: "#3f3f46"`
     - Send icon (20px, white)
   - Footer: "Powered by Claude AI • X/500" (text-xs muted)

**Interactions:**
- Type message → Send button becomes active
- Tap send → Add user message, call AI API, add response
- Tap quick action → Populate input field
- Auto-scroll to bottom on new message
- Haptic on send and receive

---

### Screen 5: 📚 Collections Tab

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ╔═══════════════════════════════════╗   │
│ ║ Following                         ║   │
│ ║ Topics you're following           ║   │
│ ╚═══════════════════════════════════╝   │
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ ✨ Highlights  [Today│Week│Month] │   │ <- Section header
│ │                                   │   │
│ │  ┌─────────────────────────────┐  │   │
│ │  │ facebook/react         ⭐42K │  │   │ <- Highlight card
│ │  │ 🔥 Rapidly growing in React  │  │   │
│ │  │ JavaScript │ Updated today   │  │   │
│ │  └─────────────────────────────┘  │   │
│ │                                   │   │
│ │  ┌─────────────────────────────┐  │   │
│ │  │ tensorflow/tensorflow  ⭐180K│  │   │
│ │  │ ✨ New repository in ML      │  │   │
│ │  │ Python │ Updated 3h ago      │  │   │
│ │  └─────────────────────────────┘  │   │
│ └───────────────────────────────────┘   │
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ ♥ Followed Topics                │   │ <- Section header
│ │                                   │   │
│ │ [#React] [#TypeScript] [#ML]      │   │ <- Topic grid
│ │ [#Docker] [#Kubernetes] [#Go]     │   │
│ │ [#Python] [#Rust]...              │   │
│ └───────────────────────────────────┘   │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Highlights Section**
   - **Header Row**: `flex-row items-center justify-between mb-4`
     - Left: Sparkles icon + "Highlights" (text-xl font-bold)
     - Right: Segmented control
   - **Timeframe Filter**: Segmented control with 3 options
     - `border border-border rounded-lg overflow-hidden`
     - Each button: `px-3 py-1.5`
     - Active: `bg-primary` with white text (text-xs)
     - Inactive: `bg-card` with muted text

2. **Highlight Card**
   - Container: `rounded-lg p-4 bg-card border border-border mb-3`
   - **First Line**: Repo name (bold) + star count (right-aligned)
   - **Second Line**: Emoji + reason text (text-sm muted)
     - Reasons: "🔥 Rapidly growing", "✨ New repository", "📈 Recent activity"
   - **Third Line**: Language badge + timestamp
     - Language: text-sm muted with | separator
     - Timestamp: "Updated X ago" (text-sm muted)

3. **Followed Topics Section**
   - Header: Heart icon + "Followed Topics" (text-xl font-bold)
   - Grid layout: `flex-row flex-wrap gap-2`
   - Each topic pill:
     - `bg-primary/20 rounded-lg px-3 py-2`
     - Hash icon (14px, magenta) + name (text-sm magenta)

4. **Empty State - Not Logged In**
   - User icon (64px, gray)
   - "Welcome to Topic Nexus" (text-2xl font-bold)
   - "Sign in to save your favorite topics..." (text-muted)
   - "Sign In" button (bg-primary, full-width)

5. **Empty State - No Followed Topics**
   - Sparkles icon (64px, gray)
   - "Follow topics to see highlights" (text-xl font-bold)
   - Description text
   - "Explore Topics" button → Navigate to Explore tab

**Interactions:**
- Tap timeframe button → Reload highlights + haptic
- Tap highlight card → Navigate to Repo Detail Screen
- Tap topic pill → Navigate to Topic Detail Screen
- Pull down → Refresh both sections

---

### Screen 6: 👤 Profile Tab

**Layout Structure:**

**Signed Out:**
```
┌─────────────────────────────────────────┐
│                                          │
│         ┌────────────┐                   │
│         │ ┌────────┐ │                   │ <- User icon in circle
│         │ │   👤   │ │                   │
│         │ └────────┘ │                   │
│         └────────────┘                   │
│                                          │
│      Welcome to Topic Nexus              │ <- text-2xl font-bold
│                                          │
│  Sign in to save your favorite topics   │ <- text-muted
│  and follow GitHub repositories          │
│                                          │
│  ┌──────────────────────────────────┐   │
│  │         👤  Sign In              │   │ <- Primary button
│  └──────────────────────────────────┘   │
│                                          │
└─────────────────────────────────────────┘
```

**Signed In (GitHub):**
```
┌─────────────────────────────────────────┐
│                                          │
│           ┌──────────┐                   │ <- Profile photo
│           │ [AVATAR] │                   │    96px circular
│           └──────────┘                   │
│                                          │
│         John Developer                   │ <- text-xl font-bold
│         john@example.com                 │ <- text-sm muted
│         @johndeveloper                   │ <- text-sm primary
│                                          │
│  ┌──────────────────────────────────┐   │ <- Bio card
│  │ "Full-stack developer passionate │   │
│  │  about open source projects"     │   │
│  └──────────────────────────────────┘   │
│                                          │
│  ┌───────┐  ┌───────┐  ┌───────┐       │ <- Stats row
│  │  42   │  │ 1.2K  │  │  348  │       │
│  │ Repos │  │Follow-│  │Follow-│       │
│  │       │  │ ers   │  │ ing   │       │
│  └───────┘  └───────┘  └───────┘       │
│                                          │
│  ┌──────────────────────────────────┐   │ <- Action buttons
│  │ ⭐ View Starred Repos     → 523  │   │
│  └──────────────────────────────────┘   │
│                                          │
│  ┌──────────────────────────────────┐   │
│  │ 🔄 Sync with GitHub              │   │ <- Special GitHub button
│  └──────────────────────────────────┘   │
│                                          │
│  ┌──────────────────────────────────┐   │
│  │ ⚙️  Settings                  →  │   │
│  └──────────────────────────────────┘   │
│                                          │
│  ┌──────────────────────────────────┐   │
│  │ 🚪 Sign Out                      │   │
│  └──────────────────────────────────┘   │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Signed Out State**
   - Icon container: `bg-card rounded-full p-8 border border-border`
   - User icon (64px, `#6b7280`)
   - Title: text-2xl font-bold
   - Description: text-muted-foreground, centered
   - Sign In button: `w-full bg-primary py-4 rounded-lg`

2. **Profile Image** (GitHub signed in)
   - `w-24 h-24 rounded-full` (96px)
   - Centered with `items-center mb-4`
   - If no image: Show User icon in gray circle

3. **Profile Info**
   - Name: `text-xl font-bold text-center`
   - Email: `text-sm text-muted-foreground text-center`
   - GitHub username: `text-sm text-primary text-center`
   - All centered

4. **Bio Card** (if exists)
   - `bg-secondary/50 rounded-lg p-3 mb-4`
   - Text: `text-muted-foreground text-sm text-center`

5. **Stats Row**
   - `flex-row justify-around mb-4`
   - Each stat:
     - Number: `text-2xl font-bold`
     - Label: `text-xs text-muted-foreground`
     - Centered alignment

6. **Action Buttons**
   - Each: `bg-card rounded-lg p-4 border border-border flex-row items-center justify-between`
   - Icon (20px) + Text + Arrow/Count on right
   - Spacing: `space-y-3` (12px between buttons)

7. **Sync with GitHub Button** (special styling)
   - `bg-[#24292e] rounded-lg p-4` (GitHub black)
   - RefreshCw icon (20px, white) + "Sync with GitHub" (white text)
   - Shows spinning icon + "Syncing..." when active

8. **Sign Out Button**
   - Same styling as other action buttons
   - LogOut icon in red/blue

**Interactions:**
- Tap Sign In → Navigate to Login Modal
- Tap View Starred Repos → Navigate to Starred Lists Screen
- Tap Sync with GitHub → Call API, show loading state, update profile
- Tap Settings → Navigate to Settings Screen
- Tap Sign Out → Show confirmation alert → Sign out

---

### Screen 7: 📄 Topic Detail Screen

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ← Topic                          [Back] │ <- React Navigation header
├─────────────────────────────────────────┤
│ ┌───────────────────────────────────┐   │
│ │ # Machine Learning                │   │ <- Header card
│ │ Artificial intelligence and       │   │
│ │ machine learning frameworks       │   │
│ │                                   │   │
│ │ 450K repos │ 🔥 9.2 trending      │   │
│ │                                   │   │
│ │ ┌─────────────────────────────┐   │   │
│ │ │    ♥ Following              │   │   │ <- Follow button
│ │ └─────────────────────────────┘   │   │
│ └───────────────────────────────────┘   │
│                                          │
│ Sort by: [⭐Stars] [🔀Forks] [📅Updated]│ <- Sort buttons
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ tensorflow/tensorflow       ⭐180K│   │ <- Repo cards
│ │ An end-to-end open source ML...  │   │
│ │ Python │ Updated 2 hours ago      │   │
│ │ 🔀 88K │ 👁️ 12K │ ⚠️ 2.1K         │   │
│ └───────────────────────────────────┘   │
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ pytorch/pytorch             ⭐75K │   │
│ │ Tensors and Dynamic neural...     │   │
│ │ Python │ Updated 5 hours ago      │   │
│ │ 🔀 25K │ 👁️ 8K │ ⚠️ 1.8K          │   │
│ └───────────────────────────────────┘   │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Topic Header Card** (`px-5 pt-6 pb-4 bg-card border-b border-border`)
   - Hash icon (24px, magenta) + topic name (text-2xl font-bold)
   - Description (text-muted-foreground text-base)
   - Stats row: "450K repos | 🔥 9.2 trending"
   - Follow button: Full-width at bottom
     - Not following: `bg-primary` with Heart icon + "Follow"
     - Following: `bg-primary/30 border-primary` with filled Heart + "Following"

2. **Sort Options** (`flex-row gap-3 px-5 mb-4`)
   - 3 equal-width buttons
   - Active: `bg-primary border-primary` with white text
   - Inactive: `bg-secondary border-border` with muted text
   - Icon + label (text-sm font-semibold)

3. **Repository Card** (`px-5 mb-3`)
   - Container: `rounded-lg p-4 bg-card border border-border`
   - **Line 1**: Repo name (bold) + star count (right)
   - **Line 2**: Description (2 lines max, ellipsis)
   - **Line 3**: Language badge + timestamp
   - **Line 4**: Stats row with icons
     - Fork count, watchers, open issues
     - Icons (16px, magenta) + numbers (text-sm muted)

**Interactions:**
- Tap follow button → Toggle follow state + haptic
- Tap sort button → Re-sort repos + haptic
- Tap repo card → Navigate to Repo Detail Screen
- Pull down → Refresh topic data and repos

**Loading State:**
- Header: ActivityIndicator
- Repo list: Skeleton cards

**Empty State:**
- "No repositories found for this topic"
- Description
- "Try Another Topic" button

---

### Screen 8: 📦 Repository Detail Screen

**Layout Structure:**
```
┌─────────────────────────────────────────┐
│ ← Repository Details             [Back] │
├─────────────────────────────────────────┤
│ ┌───────────────────────────────────┐   │
│ │ facebook/react              [⭐]  │   │ <- Header card
│ │ A JavaScript library for building │   │
│ │ user interfaces                   │   │
│ │                                   │   │
│ │ ⭐212K │🔀44K │👁️6.8K │⚠️1K      │   │ <- Stats grid
│ └───────────────────────────────────┘   │
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ 💻 JavaScript                     │   │ <- Metadata card
│ │ 🏷️  react, ui, library, frontend  │   │
│ │ 📅 Created: March 2013            │   │
│ │ 🔄 Updated: 2 hours ago           │   │
│ └───────────────────────────────────┘   │
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ ✨ AI Summary              [▼]   │   │ <- Expandable AI
│ │ ┌─────────────────────────────┐   │   │
│ │ │ React is a JavaScript       │   │   │
│ │ │ library for building UIs... │   │   │
│ │ └─────────────────────────────┘   │   │
│ └───────────────────────────────────┘   │
│                                          │
│ ┌───────────────────────────────────┐   │
│ │ [🌐 Open in Browser]              │   │ <- Action buttons
│ │ [💻 Browse Code]                  │   │
│ │ [📤 Share]                        │   │
│ └───────────────────────────────────┘   │
│                                          │
│ ╔═══════════ README.md ═══════════╗    │ <- README section
│ ║ # React                          ║    │
│ ║                                  ║    │
│ ║ React is a JavaScript library... ║    │
│ ║ (Rendered markdown)              ║    │
│ ║                                  ║    │
│ ╚══════════════════════════════════╝    │
│                                          │
└─────────────────────────────────────────┘
```

**Component Breakdown:**

1. **Repository Header Card** (`px-5 pt-6 pb-4 bg-card border-b border-border`)
   - Repo name (text-xl font-bold)
   - Star button (absolute top-3 right-3):
     - Not starred: `border border-border rounded-full p-2` with empty Star icon
     - Starred: `bg-primary rounded-full p-2` with filled white Star icon
   - Description (text-muted-foreground text-base)
   - Stats grid (2x2):
     - Stars, Forks, Watchers, Issues
     - Each: Icon + number (text-lg font-bold)

2. **Metadata Card** (`px-5 mb-4`)
   - Container: `bg-secondary/50 rounded-lg p-4`
   - Language: Icon + name
   - Topics: Horizontal scrollable pills
     - Each: `bg-primary/20 rounded-full px-2 py-1 text-xs`
   - Dates: Created and Updated with Calendar/RefreshCw icons

3. **AI Summary Section** (`px-5 mb-4`)
   - Header: `flex-row items-center justify-between mb-2`
     - Left: Sparkles icon + "AI Summary"
     - Right: ChevronDown/Up icon (toggles)
   - When collapsed: Just header
   - When expanded:
     - Loading: ActivityIndicator in center
     - Loaded: `bg-primary/10 rounded-lg p-4` with AI text
   - "Generate AI Summary" button if not yet generated

4. **Action Buttons** (`px-5 space-y-3 mb-6`)
   - Each: `bg-card border border-border rounded-lg p-4`
   - Icon (20px, left) + Label (center)
   - Full-width, stacked vertically

5. **README Section** (`px-5`)
   - Title: "README.md" with horizontal lines
   - Markdown content rendered with:
     - Headers: Bold with increased size
     - Code blocks: `bg-secondary rounded p-3` with syntax highlighting
     - Links: `text-primary underline`
     - Lists: Proper indentation and bullets
     - Images: Full-width, rounded corners

**Interactions:**
- Tap star button → Star/unstar repo + haptic
- Tap "Generate AI Summary" → Call AI API, show loading, display summary
- Tap AI Summary header → Toggle expand/collapse
- Tap "Open in Browser" → Open GitHub URL
- Tap "Browse Code" → Navigate to Code Viewer Screen
- Tap "Share" → Native share sheet
- Pull down → Refresh repo data

---

## 🎭 Interactions & Animations

### Haptic Feedback

```javascript
import * as Haptics from 'expo-haptics';

// Light tap (buttons, selections)
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

// Medium tap (important actions, navigation)
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

// Heavy tap (destructive actions)
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

// Success notification
Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

// Error notification
Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

// Selection change (tab switches)
Haptics.selectionAsync();
```

**When to Use:**
- Button taps: Light
- Card taps (navigation): Medium
- Toggle switches: Light
- Pull-to-refresh: Medium (on release)
- Tab switches: Selection
- Follow/unfollow: Medium
- Sign out: Heavy
- API success: Success notification
- API error: Error notification

### Animations

**Page Transitions:**
- Native React Navigation animations
- iOS: Slide from right
- Android: Fade + slide up

**Loading States:**
```jsx
// Skeleton pulse animation
<View className="animate-pulse bg-secondary rounded-lg h-20" />

// Fade in content
<Animated.View style={{ opacity: fadeAnim }}>
  {content}
</Animated.View>

// Spinner
<ActivityIndicator size="large" color="#7c0051" />
```

**Micro-interactions:**
- Button press: Scale down to 0.95 (150ms)
- Card press: Background color change (100ms)
- Toggle: Slide animation (200ms)
- Pull-to-refresh: Native iOS/Android animations
- Modal appear: Fade in + slide up (300ms)

### Gestures

**Pull-to-Refresh:**
```jsx
<RefreshControl
  refreshing={isRefetching}
  onRefresh={() => refetch()}
  tintColor="#7c0051"
/>
```

**Swipe Navigation:**
- Back gesture: iOS edge swipe (native)
- Android: Back button (native)

**Scroll:**
- Smooth 60fps scrolling
- Momentum scrolling enabled
- Bounce effect on iOS

---

## ♿ Accessibility

### Text Sizing
- All text respects system font size settings
- Minimum touch target: 44x44px
- Sufficient color contrast ratios

### Screen Readers
```jsx
<Pressable
  accessible={true}
  accessibilityLabel="Follow React topic"
  accessibilityRole="button"
  accessibilityState={{ checked: isFollowing }}
>
  {/* Button content */}
</Pressable>
```

### Keyboard Navigation
- Tab order follows visual hierarchy
- Focus indicators visible
- Enter key activates buttons

### Color Contrast
- Background to text: 21:1 (AAA)
- Primary to background: 4.5:1 (AA)
- Muted text: 4.5:1 (AA)

---

## 📦 Asset Requirements

### Icons
- **Library:** Lucide React Native
- **Sizes:** 12px, 14px, 16px, 18px, 20px, 24px, 28px, 64px
- **Colors:** Magenta (#7c0051), White (#ffffff), Gray (#6b7280)

### Images
- **Profile Photos:** 96x96px, circular
- **Repository Avatars:** 40x40px, circular
- **Empty State Icons:** 64x64px

### Logo/Branding
- App icon: 1024x1024px (rounded square for iOS/Android)
- Splash screen: Full screen with black background

---

## 🔧 Implementation Notes

### NativeWind Classes
All styling uses TailwindCSS via NativeWind:
```jsx
className="bg-primary text-white font-bold text-lg px-6 py-3 rounded-lg"
```

### Performance
- FlashList for long lists (better than FlatList)
- Image lazy loading
- React Query caching
- Debounced search input

### Platform Differences
- SafeAreaView for iOS notch
- StatusBar styling per platform
- Navigation animations differ (iOS vs Android)

---

## ✅ Design Checklist

Before launching:
- [ ] All screens designed and implemented
- [ ] Dark mode tested on OLED displays
- [ ] Haptics work on all interactions
- [ ] Loading states for all API calls
- [ ] Empty states for all lists
- [ ] Error states with retry options
- [ ] Pull-to-refresh on all scrollable screens
- [ ] Skeleton loaders match content layout
- [ ] Typography hierarchy consistent
- [ ] Color contrast meets accessibility standards
- [ ] Touch targets minimum 44x44px
- [ ] Safe areas handled properly
- [ ] Tab bar blur effect working
- [ ] All animations smooth (60fps)
- [ ] Text wrapping and ellipsis correct
- [ ] Images load and display properly

---

**Design System Version:** 1.0
**Last Updated:** November 6, 2025
**Maintained by:** Topic Nexus Team
