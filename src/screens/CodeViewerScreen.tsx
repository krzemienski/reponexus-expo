import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  FlatList,
  Alert,
  TextInput,
  Modal,
  Linking,
  Platform,
} from "react-native";
import {
  File,
  Folder,
  ChevronRight,
  Code2,
  Share2,
  Copy,
  Search,
  ZoomIn,
  ZoomOut,
  Settings,
  ChevronLeft,
  X,
  ExternalLink,
  Hash,
  FileText,
  List,
  ChevronDown,
} from "lucide-react-native";
import type { RootStackScreenProps } from "@/navigation/types";
import { useQuery } from "@tanstack/react-query";
import type { RepoContentsResponse, RepoDirectoryItem } from "../../shared/contracts";
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from "react-native-safe-area-context";
import { useThemeStore } from "@/stores/themeStore";
import { detectLanguage, tokenize } from "@/utils/syntaxHighlight";
import { api } from "@/lib/api";

type Props = RootStackScreenProps<"CodeViewerScreen">;

// Symbol types for outline navigation
interface CodeSymbol {
  name: string;
  type: 'function' | 'class' | 'interface' | 'const' | 'type' | 'import';
  line: number;
  indent: number;
}

// Extract symbols from code for outline navigation
const extractSymbols = (code: string, language: string): CodeSymbol[] => {
  const lines = code.split('\n');
  const symbols: CodeSymbol[] = [];

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const indent = line.search(/\S/);

    // JavaScript/TypeScript patterns
    if (language === 'javascript' || language === 'typescript' || language === 'tsx' || language === 'jsx') {
      // Functions
      if (/^(export\s+)?(async\s+)?function\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/function\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'function', line: index + 1, indent });
      }
      // Arrow functions
      if (/^(export\s+)?(const|let|var)\s+(\w+)\s*=\s*(async\s*)?\(/.test(trimmed)) {
        const match = trimmed.match(/(?:const|let|var)\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'function', line: index + 1, indent });
      }
      // Classes
      if (/^(export\s+)?(abstract\s+)?class\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/class\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'class', line: index + 1, indent });
      }
      // Interfaces
      if (/^(export\s+)?interface\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/interface\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'interface', line: index + 1, indent });
      }
      // Types
      if (/^(export\s+)?type\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/type\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'type', line: index + 1, indent });
      }
      // Imports
      if (/^import\s+.*from/.test(trimmed)) {
        const match = trimmed.match(/from\s+['"](.+)['"]/);
        if (match) symbols.push({ name: match[1], type: 'import', line: index + 1, indent });
      }
    }

    // Python patterns
    if (language === 'python') {
      // Functions
      if (/^def\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/def\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'function', line: index + 1, indent });
      }
      // Classes
      if (/^class\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/class\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'class', line: index + 1, indent });
      }
    }

    // Go patterns
    if (language === 'go') {
      // Functions
      if (/^func\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/func\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'function', line: index + 1, indent });
      }
      // Types/Structs
      if (/^type\s+(\w+)\s+struct/.test(trimmed)) {
        const match = trimmed.match(/type\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'type', line: index + 1, indent });
      }
    }

    // Rust patterns
    if (language === 'rust') {
      // Functions
      if (/^(pub\s+)?fn\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/fn\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'function', line: index + 1, indent });
      }
      // Structs
      if (/^(pub\s+)?struct\s+(\w+)/.test(trimmed)) {
        const match = trimmed.match(/struct\s+(\w+)/);
        if (match) symbols.push({ name: match[1], type: 'type', line: index + 1, indent });
      }
    }
  });

  return symbols;
};

// Detect URLs in code
const detectURLs = (line: string): { url: string; start: number; end: number }[] => {
  const urlPattern = /(https?:\/\/[^\s'"<>]+)/g;
  const urls: { url: string; start: number; end: number }[] = [];
  let match;

  while ((match = urlPattern.exec(line)) !== null) {
    urls.push({
      url: match[1],
      start: match.index,
      end: match.index + match[1].length,
    });
  }

  return urls;
};

// Enhanced code display with all features
const CodeDisplay = ({
  code,
  filename,
  searchQuery,
  onJumpToLine,
}: {
  code: string;
  filename: string;
  searchQuery?: string;
  onJumpToLine?: (line: number) => void;
}) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const [showSymbols, setShowSymbols] = useState(false);
  const fontSize = useThemeStore(s => s.fontSettings.size);
  const lineHeight = useThemeStore(s => s.fontSettings.lineHeight);
  const showLineNumbers = useThemeStore(s => s.editorSettings.showLineNumbers);
  const hapticsEnabled = useThemeStore(s => s.hapticsEnabled);

  const lines = useMemo(() => code.split('\n'), [code]);
  const language = detectLanguage(filename);
  const maxLineNumberWidth = String(lines.length).length;

  // Word wrap is now ALWAYS enabled
  const wordWrap = true;

  const triggerHaptic = () => {
    if (hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // Extract symbols for outline
  const symbols = useMemo(() => extractSymbols(code, language), [code, language]);

  // Search matching lines
  const matchingLines = useMemo(() => {
    if (!searchQuery || searchQuery.trim() === '') return new Set<number>();
    const matches = new Set<number>();
    const query = searchQuery.toLowerCase();
    lines.forEach((line, index) => {
      if (line.toLowerCase().includes(query)) {
        matches.add(index);
      }
    });
    return matches;
  }, [searchQuery, lines]);

  const matchCount = matchingLines.size;

  // Handle URL tap
  const handleURLTap = async (url: string) => {
    triggerHaptic();
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Cannot Open', `Cannot open URL: ${url}`);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open URL');
    }
  };

  // Handle symbol tap to jump to line
  const handleSymbolTap = (line: number) => {
    triggerHaptic();
    setShowSymbols(false);
    // Scroll to line (approximate - line height * line number)
    scrollViewRef.current?.scrollTo({
      y: (line - 1) * fontSize * lineHeight,
      animated: true,
    });
    if (onJumpToLine) {
      onJumpToLine(line);
    }
  };

  // Handle line tap to copy
  const handleLineTap = (lineNumber: number, lineContent: string) => {
    triggerHaptic();
    Alert.alert(
      `Line ${lineNumber}`,
      'What would you like to do?',
      [
        {
          text: 'Copy Line',
          onPress: async () => {
            await Clipboard.setStringAsync(lineContent);
            Alert.alert('Copied', `Line ${lineNumber} copied to clipboard`);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const getSymbolIcon = (type: CodeSymbol['type']) => {
    switch (type) {
      case 'function': return '𝑓';
      case 'class': return 'C';
      case 'interface': return 'I';
      case 'type': return 'T';
      case 'const': return 'K';
      case 'import': return '→';
      default: return '•';
    }
  };

  return (
    <View className="flex-1 bg-background">
      {/* Refined File Info Header */}
      <View className="px-4 py-2 border-b border-border/30" style={{ backgroundColor: 'rgba(124, 0, 81, 0.03)' }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="px-2 py-1 rounded-md" style={{ backgroundColor: 'rgba(124, 0, 81, 0.15)' }}>
              <Text className="text-primary font-bold text-xs uppercase tracking-wider">
                {language}
              </Text>
            </View>
            <Text className="text-muted-foreground text-xs font-medium">
              {lines.length.toLocaleString()} lines
            </Text>
            {searchQuery && matchCount > 0 && (
              <Text className="text-primary text-xs font-semibold">
                • {matchCount} matches
              </Text>
            )}
          </View>
          {symbols.length > 0 && (
            <Pressable
              onPress={() => { triggerHaptic(); setShowSymbols(!showSymbols); }}
              className="flex-row items-center gap-1 px-2 py-1 rounded-lg"
              style={({ pressed }) => ({
                backgroundColor: showSymbols ? 'rgba(124, 0, 81, 0.15)' : (pressed ? 'rgba(255, 255, 255, 0.05)' : 'transparent')
              })}
            >
              <List size={16} color={showSymbols ? "#7c0051" : "#9ca3af"} strokeWidth={2} />
              <Text className={showSymbols ? "text-primary text-xs font-semibold" : "text-muted-foreground text-xs font-medium"}>
                {symbols.length}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Symbols Outline Modal */}
      <Modal
        visible={showSymbols}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSymbols(false)}
      >
        <View className="flex-1 bg-black/50">
          <Pressable className="flex-1" onPress={() => setShowSymbols(false)} />
          <View className="bg-card rounded-t-3xl max-h-[70%] border-t border-border">
            <View className="px-5 py-4 border-b border-border flex-row items-center justify-between">
              <Text className="text-foreground font-bold text-lg">Symbols</Text>
              <Pressable onPress={() => setShowSymbols(false)}>
                <X size={24} color="#9ca3af" />
              </Pressable>
            </View>
            <FlatList
              data={symbols}
              keyExtractor={(item, index) => `${item.line}-${index}`}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleSymbolTap(item.line)}
                  className="px-5 py-3 border-b border-border flex-row items-center"
                >
                  <Text className="text-primary font-bold text-base mr-3" style={{ width: 24, textAlign: 'center' }}>
                    {getSymbolIcon(item.type)}
                  </Text>
                  <View className="flex-1">
                    <Text className="text-foreground font-semibold">{item.name}</Text>
                    <Text className="text-muted-foreground text-xs mt-0.5">
                      Line {item.line} • {item.type}
                    </Text>
                  </View>
                  <ChevronRight size={20} color="#9ca3af" />
                </Pressable>
              )}
              ListEmptyComponent={
                <View className="py-12 items-center">
                  <Text className="text-muted-foreground">No symbols detected</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Code with Line Numbers */}
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={true}
        className="flex-1"
      >
        <View className="flex-row">
          {/* Line Numbers */}
          {showLineNumbers && (
            <View className="px-3 py-4 bg-muted border-r border-border">
              {lines.map((_, index) => {
                const isMatch = matchingLines.has(index);
                return (
                  <View
                    key={index}
                    style={{
                      backgroundColor: isMatch ? 'rgba(124, 0, 81, 0.2)' : 'transparent',
                      paddingVertical: 1,
                    }}
                  >
                    <Text
                      className={isMatch ? "text-primary font-bold" : "text-muted-foreground"}
                      style={{
                        fontFamily: 'monospace',
                        fontSize,
                        lineHeight: fontSize * lineHeight,
                        minWidth: maxLineNumberWidth * 8 + 8,
                        textAlign: 'right',
                      }}
                    >
                      {index + 1}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Code Content with word wrap enabled */}
          <ScrollView
            horizontal={false}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <View className="flex-1 px-4 py-4">
              {lines.map((line, index) => {
                const isMatch = matchingLines.has(index);
                const urls = detectURLs(line);

                // If line has URLs, render with URL detection
                if (urls.length > 0) {
                  const parts: { text: string; isUrl: boolean; url?: string }[] = [];
                  let lastEnd = 0;

                  urls.forEach((urlInfo) => {
                    // Add text before URL
                    if (urlInfo.start > lastEnd) {
                      parts.push({ text: line.substring(lastEnd, urlInfo.start), isUrl: false });
                    }
                    // Add URL
                    parts.push({ text: urlInfo.url, isUrl: true, url: urlInfo.url });
                    lastEnd = urlInfo.end;
                  });

                  // Add remaining text
                  if (lastEnd < line.length) {
                    parts.push({ text: line.substring(lastEnd), isUrl: false });
                  }

                  return (
                    <Pressable
                      key={index}
                      onLongPress={() => handleLineTap(index + 1, line)}
                      style={{
                        backgroundColor: isMatch ? 'rgba(124, 0, 81, 0.15)' : 'transparent',
                        paddingVertical: 2,
                        paddingHorizontal: 4,
                        marginVertical: -2,
                        borderRadius: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: 'monospace',
                          fontSize,
                          lineHeight: fontSize * lineHeight,
                        }}
                      >
                        {parts.map((part, partIndex) =>
                          part.isUrl ? (
                            <Text
                              key={partIndex}
                              onPress={() => handleURLTap(part.url!)}
                              className="text-blue-500 underline"
                              style={{
                                fontFamily: 'monospace',
                                fontSize,
                              }}
                            >
                              {part.text}
                            </Text>
                          ) : (
                            <Text
                              key={partIndex}
                              className="text-foreground"
                              style={{
                                fontFamily: 'monospace',
                                fontSize,
                              }}
                            >
                              {part.text}
                            </Text>
                          )
                        )}
                      </Text>
                    </Pressable>
                  );
                }

                // Regular line without URLs
                return (
                  <Pressable
                    key={index}
                    onLongPress={() => handleLineTap(index + 1, line)}
                    style={{
                      backgroundColor: isMatch ? 'rgba(124, 0, 81, 0.15)' : 'transparent',
                      paddingVertical: 2,
                      paddingHorizontal: 4,
                      marginVertical: -2,
                      borderRadius: 2,
                    }}
                  >
                    <Text
                      className="text-foreground"
                      style={{
                        fontFamily: 'monospace',
                        fontSize,
                        lineHeight: fontSize * lineHeight,
                      }}
                      selectable
                    >
                      {line || ' '}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
};

const CodeViewerScreen = ({ route, navigation }: Props) => {
  const { owner, repo, path: initialPath } = route.params;
  const [currentPath, setCurrentPath] = useState(initialPath || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showJumpToLine, setShowJumpToLine] = useState(false);
  const [jumpLineInput, setJumpLineInput] = useState("");

  const fontSize = useThemeStore(s => s.fontSettings.size);
  const setFontSize = useThemeStore(s => s.setFontSize);
  const hapticsEnabled = useThemeStore(s => s.hapticsEnabled);

  const triggerHaptic = () => {
    if (hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const { data, isLoading, error } = useQuery<RepoContentsResponse>({
    queryKey: ["repo-contents", owner, repo, currentPath],
    queryFn: async () => {
      const pathSegment = currentPath ? `/${currentPath}` : "";
      const url = `/api/repos/${owner}/${repo}/contents${pathSegment}`;

      console.log(`📂 [CodeViewer] Fetching: ${url}`);
      console.log(`📂 [CodeViewer] Current path: "${currentPath}"`);

      const data = await api.get<RepoContentsResponse>(url);
      console.log(`✅ [CodeViewer] Got ${data.type}:`, data.type === 'dir' ? `${data.items?.length} items` : data.name);

      return data;
    },
  });

  const handleItemPress = (item: RepoDirectoryItem) => {
    console.log(`👆 [CodeViewer] Pressed ${item.type}: ${item.path}`);
    triggerHaptic();
    setCurrentPath(item.path);
  };

  const handleBack = () => {
    triggerHaptic();
    if (currentPath) {
      const pathParts = currentPath.split("/");
      pathParts.pop();
      const newPath = pathParts.join("/");
      console.log(`⬅️  [CodeViewer] Back from "${currentPath}" to "${newPath}"`);
      setCurrentPath(newPath);
    } else {
      console.log(`⬅️  [CodeViewer] Closing viewer`);
      navigation.goBack();
    }
  };

  const handleCopyCode = async () => {
    triggerHaptic();
    if (data && data.type === "file" && data.content) {
      try {
        await Clipboard.setStringAsync(data.content);
        Alert.alert("Success", "Code copied to clipboard!");
      } catch (error) {
        Alert.alert("Error", "Failed to copy code");
      }
    }
  };

  const handleOpenInGitHub = async () => {
    triggerHaptic();
    const url = `https://github.com/${owner}/${repo}/blob/main/${currentPath}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Cannot Open', 'Cannot open GitHub URL');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open GitHub');
    }
  };

  const handleSharePath = async () => {
    triggerHaptic();
    const path = currentPath || 'root';
    await Clipboard.setStringAsync(`${owner}/${repo}/${path}`);
    Alert.alert('Copied', 'File path copied to clipboard');
  };

  const handleZoomIn = () => {
    triggerHaptic();
    if (fontSize < 24) {
      setFontSize(fontSize + 2);
    }
  };

  const handleZoomOut = () => {
    triggerHaptic();
    if (fontSize > 10) {
      setFontSize(fontSize - 2);
    }
  };

  const handleSettings = () => {
    triggerHaptic();
    navigation.navigate("SettingsScreen");
  };

  const handleJumpToLine = () => {
    triggerHaptic();
    setShowJumpToLine(true);
  };

  const performJumpToLine = () => {
    const lineNum = parseInt(jumpLineInput, 10);
    if (!isNaN(lineNum) && lineNum > 0) {
      // This will be handled by the CodeDisplay component
      setShowJumpToLine(false);
      setJumpLineInput("");
      Alert.alert('Jump', `Jumping to line ${lineNum}`);
    } else {
      Alert.alert('Invalid', 'Please enter a valid line number');
    }
  };

  // Breadcrumb navigation
  const pathParts = currentPath ? currentPath.split("/") : [];

  if (isLoading) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['bottom']} className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7c0051" />
          <Text className="text-muted-foreground mt-4 text-lg">
            Loading...
          </Text>
        </SafeAreaView>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['bottom']} className="flex-1 items-center justify-center px-8">
          <Text className="text-destructive text-xl font-bold mb-2">
            Failed to load contents
          </Text>
          <Text className="text-muted-foreground text-center text-base">
            {error instanceof Error ? error.message : 'Unknown error'}
          </Text>
        </SafeAreaView>
      </View>
    );
  }

  // File view
  if (data.type === "file") {
    return (
      <View style={{ flex: 1, backgroundColor: '#0a0a0f' }}>
        <SafeAreaView edges={['top']} style={{ flex: 1 }}>
          {/* Compact iOS-style Header */}
          <View className="px-4 py-2 border-b border-border/50" style={{ backgroundColor: 'rgba(10, 10, 15, 0.98)' }}>
            {/* Top Row: Back Button + Breadcrumb + Actions */}
            <View className="flex-row items-center justify-between mb-2">
              <Pressable
                onPress={handleBack}
                className="flex-row items-center py-1 px-2 -ml-2 active:opacity-60"
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <ChevronLeft size={28} color="#7c0051" strokeWidth={2.5} />
                <Text className="text-primary font-semibold text-base ml-1">
                  Back
                </Text>
              </Pressable>

              <View className="flex-row gap-1 items-center">
                <Pressable
                  onPress={() => { triggerHaptic(); setShowSearch(!showSearch); }}
                  className="p-2 rounded-lg active:bg-secondary/50"
                  style={({ pressed }) => ({
                    backgroundColor: showSearch ? 'rgba(124, 0, 81, 0.15)' : (pressed ? 'rgba(255, 255, 255, 0.05)' : 'transparent')
                  })}
                >
                  <Search size={20} color={showSearch ? "#7c0051" : "#9ca3af"} strokeWidth={2} />
                </Pressable>
                <Pressable
                  onPress={handleJumpToLine}
                  className="p-2 rounded-lg active:bg-secondary/50"
                  style={({ pressed }) => ({ backgroundColor: pressed ? 'rgba(255, 255, 255, 0.05)' : 'transparent' })}
                >
                  <Hash size={20} color="#9ca3af" strokeWidth={2} />
                </Pressable>
                <Pressable
                  onPress={handleOpenInGitHub}
                  className="p-2 rounded-lg active:bg-secondary/50"
                  style={({ pressed }) => ({ backgroundColor: pressed ? 'rgba(255, 255, 255, 0.05)' : 'transparent' })}
                >
                  <ExternalLink size={20} color="#9ca3af" strokeWidth={2} />
                </Pressable>
                <Pressable
                  onPress={handleCopyCode}
                  className="p-2 rounded-lg active:bg-secondary/50"
                  style={({ pressed }) => ({ backgroundColor: pressed ? 'rgba(255, 255, 255, 0.05)' : 'transparent' })}
                >
                  <Copy size={20} color="#9ca3af" strokeWidth={2} />
                </Pressable>
              </View>
            </View>

            {/* Bottom Row: File path + Zoom controls */}
            <View className="flex-row items-center justify-between">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="flex-1 mr-3"
              >
                <View className="flex-row items-center">
                  <Pressable onPress={handleSharePath} className="active:opacity-60">
                    <Text className="text-muted-foreground text-xs font-medium">
                      {owner}/{repo}
                    </Text>
                  </Pressable>
                  {pathParts.map((part, index) => (
                    <React.Fragment key={index}>
                      <Text className="text-muted-foreground/50 mx-1 text-xs">/</Text>
                      <Text
                        className={index === pathParts.length - 1 ? "text-foreground font-semibold text-xs" : "text-muted-foreground text-xs font-medium"}
                      >
                        {part}
                      </Text>
                    </React.Fragment>
                  ))}
                </View>
              </ScrollView>

              {/* Zoom Controls */}
              <View className="flex-row items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}>
                <Pressable
                  onPress={handleZoomOut}
                  disabled={fontSize <= 10}
                  className="p-1"
                  style={({ pressed }) => ({ opacity: fontSize <= 10 ? 0.3 : (pressed ? 0.6 : 1) })}
                >
                  <ZoomOut size={16} color="#9ca3af" strokeWidth={2} />
                </Pressable>
                <Text className="text-foreground text-xs font-bold min-w-[20px] text-center mx-1">
                  {fontSize}
                </Text>
                <Pressable
                  onPress={handleZoomIn}
                  disabled={fontSize >= 24}
                  className="p-1"
                  style={({ pressed }) => ({ opacity: fontSize >= 24 ? 0.3 : (pressed ? 0.6 : 1) })}
                >
                  <ZoomIn size={16} color="#9ca3af" strokeWidth={2} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Search Bar */}
          {showSearch && (
            <View className="px-4 py-2 border-b border-border/50" style={{ backgroundColor: 'rgba(10, 10, 15, 0.98)' }}>
              <View className="flex-row items-center px-3 py-2 rounded-xl" style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}>
                <Search size={18} color="#9ca3af" strokeWidth={2} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search in file..."
                  placeholderTextColor="#6b7280"
                  className="flex-1 ml-2 text-foreground text-sm"
                  style={{ paddingVertical: 4 }}
                  autoFocus
                />
                {searchQuery && (
                  <Pressable
                    onPress={() => { setSearchQuery(''); triggerHaptic(); }}
                    className="ml-2 p-1"
                    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                  >
                    <X size={18} color="#9ca3af" strokeWidth={2} />
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Jump to Line Modal */}
          <Modal
            visible={showJumpToLine}
            animationType="fade"
            transparent
            onRequestClose={() => setShowJumpToLine(false)}
          >
            <View className="flex-1 bg-black/50 items-center justify-center px-8">
              <View className="bg-card rounded-2xl p-6 w-full border border-border">
                <Text className="text-foreground font-bold text-lg mb-4">Jump to Line</Text>
                <TextInput
                  value={jumpLineInput}
                  onChangeText={setJumpLineInput}
                  placeholder="Enter line number"
                  placeholderTextColor="#6b7280"
                  keyboardType="number-pad"
                  className="text-foreground text-base py-3 px-4 bg-background rounded-lg border border-border mb-4"
                  autoFocus
                />
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => setShowJumpToLine(false)}
                    className="flex-1 py-3 bg-muted rounded-lg items-center"
                  >
                    <Text className="text-foreground font-semibold">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={performJumpToLine}
                    className="flex-1 py-3 bg-primary rounded-lg items-center"
                  >
                    <Text className="text-white font-semibold">Jump</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>

          {/* Code Display */}
          <CodeDisplay code={data.content || ""} filename={data.name} searchQuery={searchQuery} />
        </SafeAreaView>
      </View>
    );
  }

  // Directory view
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0f' }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        {/* Compact iOS-style Header for Directory */}
        <View className="px-4 py-3 border-b border-border/50" style={{ backgroundColor: 'rgba(10, 10, 15, 0.98)' }}>
          <Pressable
            onPress={handleBack}
            className="flex-row items-center py-1 px-2 -ml-2 mb-2 active:opacity-60"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <ChevronLeft size={28} color="#7c0051" strokeWidth={2.5} />
            <Text className="text-primary font-semibold text-base ml-1">
              {currentPath ? 'Back' : 'Close'}
            </Text>
          </Pressable>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center">
              <Text className="text-muted-foreground text-sm font-medium">
                {owner}/{repo}
              </Text>
              {pathParts.map((part, index) => (
                <React.Fragment key={index}>
                  <Text className="text-muted-foreground/50 mx-1.5 text-sm">/</Text>
                  <Text
                    className={index === pathParts.length - 1 ? "text-foreground font-semibold text-sm" : "text-muted-foreground text-sm font-medium"}
                  >
                    {part}
                  </Text>
                </React.Fragment>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Directory listing */}
        <FlatList
          data={data.items}
          keyExtractor={(item) => item.path}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleItemPress(item)}
              className="px-5 py-3.5 border-b border-border/30"
              style={({ pressed }) => ({
                backgroundColor: pressed ? 'rgba(255, 255, 255, 0.03)' : 'transparent'
              })}
            >
              <View className="flex-row items-center">
                {item.type === "dir" ? (
                  <View className="w-9 h-9 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: 'rgba(124, 0, 81, 0.12)' }}>
                    <Folder size={20} color="#7c0051" strokeWidth={2} />
                  </View>
                ) : (
                  <View className="w-9 h-9 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: 'rgba(156, 163, 175, 0.12)' }}>
                    <File size={20} color="#9ca3af" strokeWidth={2} />
                  </View>
                )}
                <Text
                  className="text-foreground flex-1 text-base font-medium"
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {item.type === "dir" && (
                  <ChevronRight size={18} color="#6b7280" strokeWidth={2.5} />
                )}
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-20">
              <View className="w-16 h-16 rounded-full items-center justify-center mb-4" style={{ backgroundColor: 'rgba(156, 163, 175, 0.1)' }}>
                <Folder size={32} color="#6b7280" strokeWidth={1.5} />
              </View>
              <Text className="text-muted-foreground text-base">Empty directory</Text>
            </View>
          }
        />
      </SafeAreaView>
    </View>
  );
};

export default CodeViewerScreen;
