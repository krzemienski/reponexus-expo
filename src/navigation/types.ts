import type { BottomTabScreenProps as BottomTabScreenPropsBase } from "@react-navigation/bottom-tabs";
import { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<BottomTabParamList> | undefined;
  InsideScreen: undefined;
  LoginModalScreen: undefined;
  RepoDetailScreen: { id: string };
  TopicDetailScreen: { topicName: string };
  CodeViewerScreen: { owner: string; repo: string; path?: string };
  SettingsScreen: undefined;
  TopicBrowserScreen: { topicName: string };
  StarredListsScreen: undefined;
  CustomViewDetailScreen: { viewId: string };
  ManageCustomViewsScreen: undefined;
};

export type BottomTabParamList = {
  HomeTab: undefined;
  ForYouTab: undefined;
  SecondTab: undefined;
  AITab: undefined;
  CollectionsTab: undefined;
  ProfileTab: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type BottomTabScreenProps<Screen extends keyof BottomTabParamList> = CompositeScreenProps<
  BottomTabScreenPropsBase<BottomTabParamList, Screen>,
  NativeStackScreenProps<RootStackParamList>
>;
