import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { AvatarWithInitials } from "./AvatarWithInitials";

type Props = {
  greeting: string;
  displayName: string | null | undefined;
  email: string | null | undefined;
  avatarUrl: string | null | undefined;
  profileLoading: boolean;
  unreadCount: number | null;
  countsLoading: boolean;
  onPressNotifications: () => void;
  onPressProfile?: () => void;
};

export function DashboardHeader({
  greeting,
  displayName,
  email,
  avatarUrl,
  profileLoading,
  unreadCount,
  countsLoading,
  onPressNotifications,
  onPressProfile,
}: Props) {
  const nameForAvatar = profileLoading ? null : displayName;

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.greeting}>{greeting}</Text>
        {profileLoading ? (
          <View style={styles.nameSkeleton} />
        ) : (
          <Text style={styles.name} numberOfLines={1}>
            {displayName?.trim() || email || "Member"}
          </Text>
        )}
      </View>
      <View style={styles.right}>
        <Pressable
          onPress={onPressNotifications}
          style={styles.bellWrap}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          hitSlop={12}
        >
          <Ionicons name="notifications-outline" size={26} color={colors.text} />
          {countsLoading ? (
            <View style={styles.badgeLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : unreadCount != null && unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? "99+" : unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable style={styles.avatarSpacer} onPress={onPressProfile}>
          {profileLoading ? (
            <View style={[styles.avatarSkeleton, { width: 48, height: 48, borderRadius: 24 }]} />
          ) : (
            <AvatarWithInitials uri={avatarUrl} name={displayName} email={email} size={48} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  left: { flex: 1, marginRight: 12 },
  greeting: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: "500",
    marginBottom: 4,
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  nameSkeleton: {
    height: 28,
    width: "70%",
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  right: { flexDirection: "row", alignItems: "center" },
  avatarSpacer: { marginLeft: 12 },
  bellWrap: { position: "relative", padding: 4 },
  badge: {
    position: "absolute",
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  badgeLoading: {
    position: "absolute",
    top: -4,
    right: -6,
    transform: [{ scale: 0.7 }],
  },
  avatarSkeleton: {
    backgroundColor: colors.border,
  },
});
