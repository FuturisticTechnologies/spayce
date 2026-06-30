import { Ionicons } from "@expo/vector-icons";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DashboardCtaButton } from "../../components/dashboard/DashboardCtaButton";
import { DashboardHeader } from "../../components/dashboard/DashboardHeader";
import { DashboardSummaryCard } from "../../components/dashboard/DashboardSummaryCard";
import { useAuth } from "../../contexts/AuthContext";
import { useDashboardData } from "../../hooks/useDashboardData";
import { useWalletState } from "../../hooks/useWalletState";
import { getTimeGreeting } from "../../lib/greeting";
import type { HomeStackScreenProps, MainTabParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";

type Props = HomeStackScreenProps<"Dashboard">;

export function DashboardScreen({ navigation }: Props) {
  const { user } = useAuth();
  const {
    profile,
    profileLoading,
    counts,
    countsLoading,
    error,
    refreshing,
    retry,
    refresh,
  } = useDashboardData();

  const { walletState, walletLoading, refreshWallet } = useWalletState();

  useFocusEffect(
    useCallback(() => {
      refresh();
      refreshWallet();
    }, [refresh, refreshWallet])
  );

  const openTab = useCallback(
    (tab: keyof MainTabParamList, params?: Record<string, string>) => {
      const tabNav = navigation.getParent<BottomTabNavigationProp<MainTabParamList>>();
      if (!tabNav) return;
      if (params) {
        tabNav.navigate(tab, params as never);
      } else {
        tabNav.navigate(tab as never);
      }
    },
    [navigation]
  );

  const displayName = profile?.display_name ?? null;
  const avatarUrl = profile?.avatar_url ?? null;

  const spacesBalanceSubtitle = walletLoading
    ? "Loading wallet..."
    : walletState
    ? `Spaces available: ${walletState.spaces_credit + walletState.spaces_free_remaining} (${walletState.spaces_credit} paid${walletState.spaces_free_remaining ? ` + ${walletState.spaces_free_remaining} free` : ""})`
    : "Spaces available: 0";

  const requestsBalanceSubtitle = walletLoading
    ? "Loading wallet..."
    : walletState
    ? `Requests available: ${walletState.requests_credit + walletState.requests_free_remaining} (${walletState.requests_credit} paid${walletState.requests_free_remaining ? ` + ${walletState.requests_free_remaining} free` : ""})`
    : "Requests available: 0";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandRow}>
          <Text style={styles.brand}>Spayce</Text>
        </View>

        <DashboardHeader
          greeting={getTimeGreeting()}
          displayName={displayName}
          email={user?.email ?? null}
          avatarUrl={avatarUrl}
          profileLoading={profileLoading}
          unreadCount={counts?.unreadNotifications ?? null}
          countsLoading={countsLoading}
          onPressNotifications={() => navigation.navigate("Notifications")}
          onPressProfile={() => navigation.navigate("Profile")}
        />

        {error ? (
          <Pressable style={styles.errorBanner} onPress={retry} accessibilityRole="button">
            <Ionicons name="warning-outline" size={20} color={colors.danger} style={styles.errorIcon} />
            <Text style={styles.errorText}>
              {error.message}
              <Text style={styles.errorRetry}> · Tap to retry</Text>
            </Text>
          </Pressable>
        ) : null}

        <Text style={styles.sectionLabel}>Get started</Text>
        <View style={styles.ctaCol}>
          <View style={styles.ctaSpacing}>
            <DashboardCtaButton
              title="Create space"
              subtitle={spacesBalanceSubtitle}
              icon="add-circle-outline"
              variant="primary"
              onPress={() => openTab("Create", { screen: "CreateSpace" })}
            />
          </View>
          <DashboardCtaButton
            title="Search spaces"
            subtitle={requestsBalanceSubtitle}
            icon="search-outline"
            variant="secondary"
            onPress={() => openTab("Search", { screen: "SearchSpaces" })}
          />
        </View>

        <Text style={styles.sectionLabel}>Overview</Text>
        <View style={styles.summaryRow}>
          <DashboardSummaryCard
            title="My spaces"
            icon="cube-outline"
            count={counts?.mySpaces ?? null}
            loading={countsLoading}
            onPress={() => navigation.navigate("MySpaces")}
          />
          <View style={styles.summaryGap} />
          <DashboardSummaryCard
            title="Requests sent"
            icon="paper-plane-outline"
            count={counts?.myRequestsSent ?? null}
            loading={countsLoading}
            onPress={() => navigation.navigate("MyRequestsSent")}
          />
          <View style={styles.summaryGap} />
          <DashboardSummaryCard
            title="Notifications"
            icon="notifications-outline"
            count={counts?.unreadNotifications ?? null}
            loading={countsLoading}
            onPress={() => navigation.navigate("Notifications")}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  brandRow: { marginBottom: 4 },
  brand: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: colors.textMuted,
    textTransform: "uppercase",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 12,
    marginTop: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  ctaCol: {},
  ctaSpacing: { marginBottom: 12 },
  summaryRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  summaryGap: { width: 10 },
  errorIcon: { marginRight: 10 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { flex: 1, color: colors.danger, fontSize: 14, lineHeight: 20 },
  errorRetry: { fontWeight: "700", color: colors.primary },
});
