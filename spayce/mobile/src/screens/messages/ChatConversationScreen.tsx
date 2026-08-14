import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors } from "../../theme/colors";
import { chatService } from "../../services/registry";
import { useAuth } from "../../contexts/AuthContext";
import { Message } from "../../types/chat";
import { AvatarWithInitials } from "../../components/dashboard/AvatarWithInitials";
import { useUnreadMessages } from "../../hooks/useUnreadMessages";

const MAX_MESSAGE_LENGTH = 140;

export function ChatConversationScreen({ route, navigation }: any) {
  const { conversationId } = route.params;
  const { user } = useAuth();
  const { refreshUnreadCount } = useUnreadMessages();
  const flatListRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [conversation, setConversation] = useState<any>(null);

  const fetchMessages = async () => {
    try {
      const [msgs, conv] = await Promise.all([
        chatService.getMessagesForConversation(conversationId),
        chatService.getConversationById(conversationId)
      ]);

      setMessages(msgs);
      setConversation(conv);

      // Mark messages as read
      if (user?.id) {
        await chatService.markMessagesAsRead(conversationId, user.id);
      }
    } catch (error: any) {
      Alert.alert("Error", "Failed to load messages");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMessages();
    }, [conversationId, user?.id])
  );

  // Set up real-time subscription for new messages
  useEffect(() => {
    if (!conversationId) return;

    const unsubscribe = chatService.subscribeToMessages(conversationId, (newMessage) => {
      setMessages(prev => {
        // Check if message already exists to avoid duplicates
        const exists = prev.some(msg => msg.id === newMessage.id);
        if (exists) return prev;

        return [...prev, newMessage];
      });

      // Mark as read if it's not our own message
      if (user?.id && newMessage.senderId !== user.id) {
        chatService.markMessagesAsRead(conversationId, user.id);
        refreshUnreadCount();
      }
    });

    return unsubscribe;
  }, [conversationId, user?.id]);

  const handleSendMessage = async () => {
    if (!messageText.trim() || !user?.id) return;

    const trimmedMessage = messageText.trim();
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      Alert.alert("Message too long", `Please keep messages under ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setSending(true);
    try {
      const newMessage = await chatService.sendMessage(conversationId, trimmedMessage, user.id);
      // The real-time subscription will handle adding the message to the list
      setMessageText("");
      // Refresh unread count since we sent a message
      refreshUnreadCount();
    } catch (error: any) {
      Alert.alert("Error", "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwnMessage = item.senderId === user?.id;

    return (
      <View style={[styles.messageContainer, isOwnMessage ? styles.ownMessage : styles.otherMessage]}>
        {!isOwnMessage && (
          <AvatarWithInitials
            uri={item.senderAvatar}
            name={item.senderName}
            email={null}
            size={24}
            style={styles.messageAvatar}
          />
        )}
        <View style={[styles.messageBubble, isOwnMessage ? styles.ownBubble : styles.otherBubble]}>
          <Text style={[styles.messageText, isOwnMessage ? styles.ownText : styles.otherText]}>
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isOwnMessage ? styles.ownTime : styles.otherTime]}>
            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  const getChatTitle = () => {
    if (!conversation) return "Chat";

    if (conversation.spaceTitle) {
      return `${conversation.spaceFromCity} → ${conversation.spaceToCity}`;
    } else if (conversation.requestSenderName) {
      return `Request: ${conversation.requestItemDetails?.substring(0, 20)}...`;
    }

    return "Chat";
  };

  useEffect(() => {
    navigation.setOptions({
      title: getChatTitle(),
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate("ChatInfo", { conversationId })}
          style={styles.headerButton}
        >
          <Ionicons name="information-circle-outline" size={24} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [conversation, navigation]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        inverted={false}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.noMessagesContainer}>
            <Text style={styles.noMessagesText}>
              No messages yet. Send the first message to start chatting.
            </Text>
          </View>
        }
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={messageText}
          onChangeText={setMessageText}
          placeholder="Type a message..."
          maxLength={MAX_MESSAGE_LENGTH}
          multiline
          numberOfLines={1}
        />
        <Text style={styles.charCount}>
          {messageText.length}/{MAX_MESSAGE_LENGTH}
        </Text>
        <Pressable
          style={[styles.sendButton, (!messageText.trim() || sending) && styles.sendButtonDisabled]}
          onPress={handleSendMessage}
          disabled={!messageText.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color="#fff" />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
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
  headerButton: {
    marginRight: 16,
    padding: 4,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 100,
  },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 12,
    alignItems: "flex-end",
  },
  ownMessage: {
    justifyContent: "flex-end",
  },
  otherMessage: {
    justifyContent: "flex-start",
  },
  messageAvatar: {
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: "70%",
    padding: 12,
    borderRadius: 16,
  },
  ownBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  ownText: {
    color: "#fff",
  },
  otherText: {
    color: colors.text,
  },
  messageTime: {
    fontSize: 12,
    marginTop: 4,
  },
  ownTime: {
    color: "rgba(255, 255, 255, 0.7)",
    textAlign: "right",
  },
  otherTime: {
    color: colors.textSecondary,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    maxHeight: 80,
    fontSize: 16,
  },
  charCount: {
    fontSize: 12,
    color: colors.textSecondary,
    marginRight: 8,
    minWidth: 35,
    textAlign: "center",
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: colors.textMuted,
  },
  noMessagesContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 48,
  },
  noMessagesText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
});