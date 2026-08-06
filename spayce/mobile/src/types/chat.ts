export interface Conversation {
  id: string;
  spaceId?: string;
  requestId?: string;
  status: 'active' | 'closed';
  createdAt: string;
  updatedAt: string;
  // Joined data
  spaceTitle?: string;
  spaceFromCity?: string;
  spaceToCity?: string;
  requestSenderName?: string;
  requestItemDetails?: string;
  lastMessage?: Message;
  unreadCount?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readAt?: string;
  // Joined data
  senderName: string;
  senderAvatar?: string;
}

export interface ChatParticipant {
  id: string;
  name: string;
  avatar?: string;
}