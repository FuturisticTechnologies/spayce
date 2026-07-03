import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { CreateSpaceScreen } from "../screens/spaces/CreateSpaceScreen";
import { colors } from "../theme/colors";
import type { CreateStackParamList } from "./types";

const Stack = createNativeStackNavigator<CreateStackParamList>();

export function CreateStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: "700", color: colors.text },
        headerTintColor: colors.primary,
      }}
    >
      <Stack.Screen name="CreateSpace" component={CreateSpaceScreen} options={{ title: "Create" }} />
    </Stack.Navigator>
  );
}
