import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { MessagesScreen } from "../screens/messages/MessagesScreen";
import { ChatConversationScreen } from "../screens/messages/ChatConversationScreen";
import { ChatInfoScreen } from "../screens/messages/ChatInfoScreen";
import { colors } from "../theme/colors";
import type { MessagesStackParamList } from "./types";

const Stack = createNativeStackNavigator<MessagesStackParamList>();

export function MessagesStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: "700", color: colors.text },
        headerTintColor: colors.primary,
      }}
    >
      <Stack.Screen name="MessagesInbox" component={MessagesScreen} options={{ title: "Messages" }} />
      <Stack.Screen name="ChatConversation" component={ChatConversationScreen} options={{ title: "Chat" }} />
      <Stack.Screen name="ChatInfo" component={ChatInfoScreen} options={{ title: "Chat Info" }} />
    </Stack.Navigator>
  );
}
