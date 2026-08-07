import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors } from "../../theme/colors";
import { chatService } from "../../services/registry";
import { useAuth } from "../../contexts/AuthContext";
import { Conversation } from "../../types/chat";
import { useUnreadMessages } from "../../hooks/useUnreadMessages";

export function MessagesScreen({ navigation }: any) {
  const { user } = useAuth();
  const { refreshUnreadCount } = useUnreadMessages();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchConversations = async () => {
    if (!user?.id) return;

    try {
      const data = await chatService.getMyConversations(user.id);
      setConversations(data);
      // Refresh unread count when conversations are loaded
      refreshUnreadCount();
    } catch (error: any) {
      console.warn("Failed to load conversations:", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchConversations();
    }, [user?.id])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    fetchConversations();
  };

  const getConversationTitle = (conversation: Conversation) => {
    if (conversation.spaceTitle) {
      return `${conversation.spaceFromCity} → ${conversation.spaceToCity}`;
    } else if (conversation.requestSenderName) {
      return `Request: ${conversation.requestItemDetails?.substring(0, 20)}...`;
    }
    return "Chat";
  };

  const getConversationSubtitle = (conversation: Conversation) => {
    if (conversation.lastMessage) {
      const time = new Date(conversation.lastMessage.createdAt).toLocaleDateString();
      return `${conversation.lastMessage.senderName}: ${conversation.lastMessage.content}`;
    }
    return "No messages yet";
  };

  const renderItem = ({ item }: { item: Conversation }) => (
    <Pressable
      style={styles.conversationItem}
      onPress={() => navigation.navigate("ChatConversation", { conversationId: item.id })}
    >
      <View style={styles.conversationContent}>
        <View style={styles.conversationHeader}>
          <Text style={styles.conversationTitle} numberOfLines={1}>
            {getConversationTitle(item)}
          </Text>
          <View style={styles.conversationMeta}>
            {item.unreadCount && item.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{item.unreadCount}</Text>
              </View>
            )}
            <Text style={styles.conversationTime}>
              {item.lastMessage
                ? new Date(item.lastMessage.createdAt).toLocaleDateString()
                : new Date(item.createdAt).toLocaleDateString()
              }
            </Text>
          </View>
        </View>
        <Text style={styles.conversationSubtitle} numberOfLines={2}>
          {getConversationSubtitle(item)}
        </Text>
        <View style={styles.conversationFooter}>
          <View style={[styles.statusBadge, item.status === 'active' ? styles.statusActive : styles.statusClosed]}>
            <Text style={[styles.statusText, item.status === 'active' ? styles.statusTextActive : styles.statusTextClosed]}>
              {item.status}
            </Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );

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
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubble-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No conversations</Text>
            <Text style={styles.emptyHint}>
              Chat conversations will appear here when you have active shipping arrangements.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    flexGrow: 1,
  },
  conversationItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginVertical: 4,
    padding: 16,
    borderRadius: 8,
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  conversationTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  conversationMeta: {
    flexDirection: "row",
    alignItems: "center",
  },
  unreadBadge: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  unreadText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  conversationTime: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  conversationSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  conversationFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: colors.accentMuted,
  },
  statusClosed: {
    backgroundColor: colors.border,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
  },
  statusTextActive: {
    color: colors.accent,
  },
  statusTextClosed: {
    color: colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
  },
});
