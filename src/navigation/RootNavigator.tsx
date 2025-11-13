import { StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { Flame, Search, Bookmark, User, Sparkles, Bot } from "lucide-react-native";

import type { BottomTabParamList, RootStackParamList } from "@/navigation/types";
import HomeScreen from "@/screens/HomeScreen";
import InsideScreen from "@/screens/InsideScreen";
import LoginModalScreen from "@/screens/LoginModalScreen";
import SecondScreen from "@/screens/SecondScreen";
import RepoDetailScreen from "@/screens/RepoDetailScreen";
import TopicDetailScreen from "@/screens/TopicDetailScreen";
import CollectionsScreen from "@/screens/CollectionsScreen";
import ProfileScreen from "@/screens/ProfileScreen";
import CodeViewerScreen from "@/screens/CodeViewerScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import ForYouScreen from "@/screens/ForYouScreen";
import TopicBrowserScreen from "@/screens/TopicBrowserScreen";
import StarredListsScreen from "@/screens/StarredListsScreen";
import AIAssistantScreen from "@/screens/AIAssistantScreen";
import ManageCustomViewsScreen from "@/screens/ManageCustomViewsScreen";
import CustomViewDetailScreen from "@/screens/CustomViewDetailScreen";

/**
 * RootStackNavigator
 * The root navigator for the app
 */
const RootStack = createNativeStackNavigator<RootStackParamList>();
const RootNavigator = () => {
  return (
    <RootStack.Navigator>
      <RootStack.Screen
        name="Tabs"
        component={BottomTabNavigator}
        options={{ headerShown: false }}
      />
      <RootStack.Screen
        name="RepoDetailScreen"
        component={RepoDetailScreen}
        options={{
          title: "Repository Details",
          headerStyle: {
            backgroundColor: "#0a0a0f",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />
      <RootStack.Screen
        name="TopicDetailScreen"
        component={TopicDetailScreen}
        options={{
          title: "Topic",
          headerStyle: {
            backgroundColor: "#0a0a0f",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />
      <RootStack.Screen
        name="CodeViewerScreen"
        component={CodeViewerScreen}
        options={{
          title: "Code Browser",
          headerStyle: {
            backgroundColor: "#000",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />
      <RootStack.Screen
        name="SettingsScreen"
        component={SettingsScreen}
        options={{
          title: "Settings",
          headerStyle: {
            backgroundColor: "#000",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />
      <RootStack.Screen
        name="TopicBrowserScreen"
        component={TopicBrowserScreen}
        options={{
          title: "Browse Topic",
          headerShown: false,
        }}
      />
      <RootStack.Screen
        name="StarredListsScreen"
        component={StarredListsScreen}
        options={{
          title: "Starred Repositories",
          headerShown: false,
        }}
      />
      <RootStack.Screen
        name="ManageCustomViewsScreen"
        component={ManageCustomViewsScreen}
        options={{
          title: "Smart Filters",
          headerShown: false,
        }}
      />
      <RootStack.Screen
        name="CustomViewDetailScreen"
        component={CustomViewDetailScreen}
        options={{
          title: "Custom View",
          headerShown: false,
        }}
      />
      <RootStack.Screen
        name="InsideScreen"
        component={InsideScreen}
        options={{ title: "Inside Screen", gestureEnabled: true }}
      />
      <RootStack.Screen
        name="LoginModalScreen"
        component={LoginModalScreen}
        options={{
          title: "Sign In",
          headerStyle: {
            backgroundColor: "#0a0a0f",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />
    </RootStack.Navigator>
  );
};

/**
 * BottomTabNavigator
 * The bottom tab navigator for Repo Nexus
 */
const BottomTab = createBottomTabNavigator<BottomTabParamList>();
const BottomTabNavigator = () => {
  return (
    <BottomTab.Navigator
      initialRouteName="HomeTab"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "rgba(10, 10, 15, 0.95)",
          borderTopWidth: 0,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: "#7c0051", // Primary brand color
        tabBarInactiveTintColor: "#6b7280", // Muted gray
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
        tabBarBackground: () => (
          <BlurView tint="dark" intensity={100} style={StyleSheet.absoluteFill} />
        ),
      }}
      screenListeners={() => ({
        tabPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        },
      })}
    >
      <BottomTab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: "Trending",
          tabBarIcon: ({ color, size }) => <Flame size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="ForYouTab"
        component={ForYouScreen}
        options={{
          title: "For You",
          tabBarIcon: ({ color, size }) => <Sparkles size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="SecondTab"
        component={SecondScreen}
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="AITab"
        component={AIAssistantScreen}
        options={{
          title: "AI",
          tabBarIcon: ({ color, size }) => <Bot size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="CollectionsTab"
        component={CollectionsScreen}
        options={{
          title: "Collections",
          tabBarIcon: ({ color, size }) => <Bookmark size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </BottomTab.Navigator>
  );
};

export default RootNavigator;
