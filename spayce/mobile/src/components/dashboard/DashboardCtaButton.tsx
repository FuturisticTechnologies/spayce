import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

type Props = {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  variant: "primary" | "secondary";
  onPress: () => void;
};

export function DashboardCtaButton({ title, subtitle, icon, variant, onPress }: Props) {
  const primary = variant === "primary";
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        primary ? styles.cardPrimary : styles.cardSecondary,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={[styles.iconCircle, primary ? styles.iconCirclePrimary : styles.iconCircleSecondary]}>
        <Ionicons name={icon} size={26} color={primary ? "#fff" : colors.accent} />
      </View>
      <Text style={[styles.title, primary && styles.titleOnPrimary]}>{title}</Text>
      <Text style={[styles.subtitle, primary && styles.subtitleOnPrimary]}>{subtitle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 20,
    minHeight: 120,
    justifyContent: "flex-end",
  },
  cardPrimary: {
    backgroundColor: colors.primary,
  },
  cardSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.92 },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  iconCirclePrimary: { backgroundColor: "rgba(255,255,255,0.2)" },
  iconCircleSecondary: { backgroundColor: colors.accentMuted },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  titleOnPrimary: { color: "#fff" },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  subtitleOnPrimary: { color: "rgba(255,255,255,0.85)" },
});
