import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { DashboardScreen } from "../screens/dashboard/DashboardScreen";
import { MyRequestsSentScreen } from "../screens/main/MyRequestsSentScreen";
import { MySpacesScreen } from "../screens/main/MySpacesScreen";
import { NotificationsScreen } from "../screens/main/NotificationsScreen";
import { SpaceDetailsScreen } from "../screens/spaces/SpaceDetailsScreen";
import { colors } from "../theme/colors";
import type { HomeStackParamList } from "./types";

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: "700", color: colors.text },
        headerTintColor: colors.primary,
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="MySpaces" component={MySpacesScreen} options={{ title: "My spaces" }} />
      <Stack.Screen
        name="MyRequestsSent"
        component={MyRequestsSentScreen}
        options={{ title: "Requests sent" }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: "Notifications" }}
      />
      <Stack.Screen
        name="SpaceDetails"
        component={SpaceDetailsScreen}
        options={{ title: "Space Details" }}
      />
    </Stack.Navigator>
  );
}
