import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type HomeStackParamList = {
  Dashboard: undefined;
  MySpaces: undefined;
  MyRequestsSent: undefined;
  Notifications: undefined;
  SpaceDetails: { spaceId: string };
};

export type SearchStackParamList = {
  SearchSpaces: undefined;
  SearchResults: { filters: any };
  SpaceDetails: { spaceId: string };
  SendEnquiry: { spaceId: string };
};

export type CreateStackParamList = {
  CreateSpace: undefined;
};

export type MessagesStackParamList = {
  MessagesInbox: undefined;
  ChatConversation: { conversationId: string };
  ChatInfo: { conversationId: string };
};

export type ProfileStackParamList = {
  ProfileMain: undefined;
  ProfileHistory: undefined;
};

export type MainTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Search: NavigatorScreenParams<SearchStackParamList>;
  Create: NavigatorScreenParams<CreateStackParamList>;
  Messages: NavigatorScreenParams<MessagesStackParamList>;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<
  AuthStackParamList,
  T
>;

export type HomeStackScreenProps<T extends keyof HomeStackParamList> = NativeStackScreenProps<
  HomeStackParamList,
  T
>;

export type MainTabNavigationProp = BottomTabNavigationProp<MainTabParamList>;
