import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../theme/colors";

export function ChatInfoScreen({ route, navigation }: any) {
  const { conversationId } = route.params;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Ionicons name="chatbubble-ellipses-outline" size={48} color={colors.primary} />
        <Text style={styles.title}>Chat Guidelines</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Purpose</Text>
        <Text style={styles.text}>
          Chat conversations are for coordinating shipping arrangements between space owners and request senders.
          Keep discussions focused on logistics, scheduling, and shipping details.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Message Limits</Text>
        <Text style={styles.text}>
          Messages are limited to 140 characters to encourage clear, concise communication.
          Please be direct and to the point.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Availability</Text>
        <Text style={styles.text}>
          Chat is only available for active spaces and accepted requests.
          Conversations are automatically closed when spaces or requests become inactive.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy</Text>
        <Text style={styles.text}>
          Conversations are private between the space owner and request sender.
          Messages cannot be viewed by other users.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Best Practices</Text>
        <View style={styles.bulletList}>
          <Text style={styles.bullet}>• Confirm pickup/delivery dates and times</Text>
          <Text style={styles.bullet}>• Share contact information when ready to coordinate</Text>
          <Text style={styles.bullet}>• Discuss packaging requirements</Text>
          <Text style={styles.bullet}>• Agree on final shipping costs</Text>
          <Text style={styles.bullet}>• Keep records of important agreements</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Important Notes</Text>
        <Text style={styles.text}>
          All shipping arrangements are between users. Spayce facilitates connections but is not responsible
          for transactions or shipping outcomes. Always exercise caution and verify details.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginTop: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  text: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  bulletList: {
    marginTop: 8,
  },
  bullet: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: 4,
  },
});