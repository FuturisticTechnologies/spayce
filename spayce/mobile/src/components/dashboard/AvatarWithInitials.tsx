import { Image } from "expo-image";
import { type StyleProp, StyleSheet, Text, View, type ImageStyle, type ViewStyle } from "react-native";
import { colors } from "../../theme/colors";

type Props = {
  uri: string | null | undefined;
  name: string | null | undefined;
  email: string | null | undefined;
  size?: number;
  style?: StyleProp<ViewStyle & ImageStyle>;
};

function initialsFrom(name: string | null | undefined, email: string | null | undefined): string {
  const n = (name ?? "").trim();
  if (n.length > 0) {
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  }
  const e = (email ?? "").trim();
  if (e.length > 0) {
    return e.slice(0, 2).toUpperCase();
  }
  return "?";
}

export function AvatarWithInitials({ uri, name, email, size = 48, style }: Props) {
  const letter = initialsFrom(name, email);

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[styles.image, { width: size, height: size, borderRadius: size / 2 }, style]}
        contentFit="cover"
        accessibilityLabel={name ?? email ?? "Profile photo"}
        transition={200}
      />
    );
  }

  return (
    <View
      style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }, style]}
      accessibilityRole="image"
      accessibilityLabel={`${letter} avatar`}
    >
      <Text style={[styles.fallbackText, { fontSize: size * 0.35 }]}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.border,
  },
  fallback: {
    backgroundColor: colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: {
    color: colors.primary,
    fontWeight: "700",
  },
});
