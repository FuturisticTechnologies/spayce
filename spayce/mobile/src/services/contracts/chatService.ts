import { Conversation, Message } from "../../types/chat";

export interface IChatService {
  // Conversations
  getMyConversations(userId: string): Promise<Conversation[]>;
  getConversationById(conversationId: string): Promise<Conversation | null>;
  getConversationForRequest(requestId: string): Promise<Conversation | null>;
  getConversationForSpace(spaceId: string): Promise<Conversation | null>;
  createConversationForRequest(requestId: string): Promise<Conversation>;
  createConversationForSpace(spaceId: string): Promise<Conversation>;

  // Messages
  getMessagesForConversation(conversationId: string): Promise<Message[]>;
  sendMessage(conversationId: string, content: string, senderId: string): Promise<Message>;
  markMessagesAsRead(conversationId: string, userId: string): Promise<void>;

  // Real-time subscriptions
  subscribeToMessages(conversationId: string, callback: (message: Message) => void): () => void;
  subscribeToConversations(userId: string, callback: (conversation: Conversation) => void): () => void;

  // Utilities
  getUnreadCount(userId: string): Promise<number>;
}