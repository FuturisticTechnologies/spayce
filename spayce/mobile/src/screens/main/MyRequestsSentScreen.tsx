import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../theme/colors";
import { useAuth } from "../../contexts/AuthContext";
import { supabaseRequestService } from "../../services/supabase/supabaseRequestService";
import { supabaseChatService } from "../../services/supabase/supabaseChatService";
import { RequestItem } from "../../services/contracts/requestService";
import { useFocusEffect } from "@react-navigation/native";

export function MyRequestsSentScreen({ navigation }: any) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRequests = async () => {
    if (!user) return;
    try {
      const data = await supabaseRequestService.getMyRequestsSent(user.id);
      setRequests(data);
    } catch (error: any) {
      console.warn("Failed to load requests:", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, [user])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRequests();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return { bg: "#dcfce7", text: colors.success };
      case "rejected":
        return { bg: "#fee2e2", text: colors.danger };
      case "cancelled":
      case "closed":
        return { bg: colors.border, text: colors.textSecondary };
      case "open":
      default:
        return { bg: colors.accentMuted, text: colors.accent };
    }
  };

  const renderItem = ({ item }: { item: RequestItem }) => {
    const statusColor = getStatusColor(item.status);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.badge, { backgroundColor: statusColor.bg }]}>
            <Text style={[styles.badgeText, { color: statusColor.text }]}>{item.status}</Text>
          </View>
          <Text style={styles.dateText}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        </View>

        <View style={styles.routeContainer}>
          <Text style={styles.cityText}>{item.spaceFromCity}</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.textMuted} style={styles.routeIcon} />
          <Text style={styles.cityText}>{item.spaceToCity}</Text>
        </View>

        <Text style={styles.itemDetails} numberOfLines={2}>
          <Text style={styles.bold}>Items: </Text>
          {item.itemDetails}
        </Text>
        
        <View style={styles.detailsRow}>
          <Text style={styles.detailItem}>Weight: {item.requestedKg} KG</Text>
          <Text style={styles.detailItem}>Cost: ${item.approxCost}</Text>
        </View>

        {item.status === 'open' && (
          <View style={styles.actionsRow}>
            <Pressable 
              style={[styles.btn, styles.btnDanger]} 
              onPress={() => {
                Alert.alert("Cancel Request", "Are you sure you want to cancel this request?", [
                  { text: "No", style: "cancel" },
                  { 
                    text: "Yes, Cancel", 
                    style: "destructive",
                    onPress: async () => {
                      try {
                        await supabaseRequestService.updateRequestStatus(item.id, "cancelled");
                        fetchRequests();
                      } catch (err: any) {
                        Alert.alert("Error", err.message);
                      }
                    }
                  }
                ])
              }}
            >
              <Text style={styles.btnDangerText}>Cancel Request</Text>
            </Pressable>
          </View>
        )}
        {item.status === 'accepted' && (
          <View style={styles.actionsRow}>
            <Pressable 
              style={[styles.btn, styles.btnChat]} 
              onPress={async () => {
                try {
                  // Check if conversation exists
                  let conversation = await supabaseChatService.getConversationForRequest(item.id);
                  if (!conversation) {
                    // Create conversation if it doesn't exist
                    conversation = await supabaseChatService.createConversationForRequest(item.id);
                  }
                  navigation.navigate("Messages", {
                    screen: "ChatConversation",
                    params: { conversationId: conversation.id }
                  });
                } catch (error: any) {
                  Alert.alert("Error", "Could not open chat");
                }
              }}
            >
              <Ionicons name="chatbubble-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.btnChatText}>Chat with Traveller</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="paper-plane-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No requests sent</Text>
            <Text style={styles.emptyHint}>You haven&apos;t enquired about any spaces yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { padding: 24, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  dateText: { fontSize: 13, color: colors.textSecondary },
  routeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  cityText: { fontSize: 18, fontWeight: "700", color: colors.text },
  routeIcon: { marginHorizontal: 8 },
  itemDetails: {
    fontSize: 15,
    color: colors.text,
    marginBottom: 8,
    lineHeight: 22,
  },
  bold: { fontWeight: "700" },
  detailsRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  detailItem: {
    fontSize: 14,
    color: colors.textSecondary,
    marginRight: 16,
    fontWeight: "600",
  },
  actionsRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    alignItems: "flex-end",
  },
  btn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  btnDanger: { backgroundColor: "#fee2e2" },
  btnDangerText: { color: colors.danger, fontWeight: "600", fontSize: 14 },
  btnChat: { 
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center"
  },
  btnChatText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingVertical: 60 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginTop: 16, marginBottom: 8 },
  emptyHint: { fontSize: 15, color: colors.textSecondary, textAlign: "center" },
});
