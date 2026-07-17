import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SearchSpacesScreen } from "../screens/spaces/SearchSpacesScreen";
import { SearchResultsScreen } from "../screens/spaces/SearchResultsScreen";
import { SpaceDetailsScreen } from "../screens/spaces/SpaceDetailsScreen";
import { SendEnquiryScreen } from "../screens/spaces/SendEnquiryScreen";
import { colors } from "../theme/colors";
import type { SearchStackParamList } from "./types";

const Stack = createNativeStackNavigator<SearchStackParamList>();

export function SearchStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: "700", color: colors.text },
        headerTintColor: colors.primary,
      }}
    >
      <Stack.Screen name="SearchSpaces" component={SearchSpacesScreen} options={{ title: "Search" }} />
      <Stack.Screen name="SearchResults" component={SearchResultsScreen} options={{ title: "Results" }} />
      <Stack.Screen name="SpaceDetails" component={SpaceDetailsScreen} options={{ title: "Space Details" }} />
      <Stack.Screen name="SendEnquiry" component={SendEnquiryScreen} options={{ title: "Send Enquiry" }} />
    </Stack.Navigator>
  );
}
