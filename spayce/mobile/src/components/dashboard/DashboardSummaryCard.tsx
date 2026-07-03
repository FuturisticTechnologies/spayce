import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

type Props = {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  count: number | null;
  loading: boolean;
  onPress: () => void;
};

export function DashboardSummaryCard({ title, icon, count, loading, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${loading ? "loading" : count ?? 0}`}
    >
      <View style={styles.top}>
        <View style={styles.iconWrap}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        {loading ? (
          <View style={styles.countSkeleton} />
        ) : (
          <Text style={styles.count}>{count ?? 0}</Text>
        )}
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: "30%",
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.bg },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  count: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
  },
  countSkeleton: {
    width: 36,
    height: 26,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  title: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
