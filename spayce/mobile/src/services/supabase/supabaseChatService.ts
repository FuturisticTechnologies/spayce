import { getSupabaseClient } from "./supabaseClient";
import { IChatService } from "../contracts/chatService";
import { Conversation, Message } from "../../types/chat";

export class SupabaseChatService implements IChatService {
  async getMyConversations(userId: string): Promise<Conversation[]> {
    const supabase = getSupabaseClient();

    // First get user's spaces and requests to filter conversations
    const { data: spaces, error: spaceError } = await supabase
      .from('spaces')
      .select('id')
      .eq('created_by', userId)
      .eq('status', 'active');

    if (spaceError) throw spaceError;

    const { data: requestsData, error: requestError } = await supabase
      .from('requests')
      .select('id')
      .eq('sender_user_id', userId)
      .neq('status', 'cancelled')
      .neq('status', 'rejected');

    if (requestError) throw requestError;

    const spaceIds = spaces?.map((s: any) => s.id) || [];
    const requestIds = requestsData?.map((r: any) => r.id) || [];

    let ownedSpaceRequestIds: string[] = [];
    if (spaceIds.length > 0) {
      const { data: ownedRequests, error: ownedRequestsError } = await supabase
        .from('requests')
        .select('id')
        .in('space_id', spaceIds)
        .neq('status', 'cancelled')
        .neq('status', 'rejected');

      if (ownedRequestsError) throw ownedRequestsError;
      ownedSpaceRequestIds = ownedRequests?.map((r: any) => r.id) || [];
    }

    const participantRequestIds = Array.from(new Set([...requestIds, ...ownedSpaceRequestIds]));

    if (spaceIds.length === 0 && participantRequestIds.length === 0) return [];

    // Build OR filter for conversations
    const orFilters = [];
    if (spaceIds.length > 0) {
      orFilters.push(`space_id.in.(${spaceIds.map((id: string) => `"${id}"`).join(',')})`);
    }
    if (participantRequestIds.length > 0) {
      orFilters.push(`request_id.in.(${participantRequestIds.map((id: string) => `"${id}"`).join(',')})`);
    }

    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        spaces(
          id,
          title,
          from_city,
          to_city
        ),
        requests(
          id,
          title,
          sender_user_id,
          profiles!sender_user_id(display_name)
        )
      `)
      .or(orFilters.join(','))
      .eq('status', 'active')
      .order('updated_at', { ascending: false });

    if (error) throw error;

    // For each conversation, get the last message and unread count
    const conversationsWithDetails = await Promise.all(
      data.map(async (conv: any) => {
        // Get last message
        const { data: lastMessageData, error: msgError } = await supabase
          .from('messages')
          .select(`
            id,
            content,
            created_at,
            read_at,
            sender_id,
            profiles!sender_id(display_name, avatar_url)
          `)
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (msgError) throw msgError;

        // Get unread count
        const { count: unreadCount, error: countError } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', conv.id)
          .neq('sender_id', userId)
          .is('read_at', null);

        if (countError) throw countError;

        return {
          id: conv.id,
          spaceId: conv.space_id,
          requestId: conv.request_id,
          status: conv.status,
          createdAt: conv.created_at,
          updatedAt: conv.updated_at,
          spaceTitle: conv.spaces?.title,
          spaceFromCity: conv.spaces?.from_city,
          spaceToCity: conv.spaces?.to_city,
          requestSenderName: conv.requests?.profiles?.display_name,
          requestItemDetails: conv.requests?.title,
          lastMessage: lastMessageData ? {
            id: lastMessageData.id,
            conversationId: conv.id,
            senderId: lastMessageData.sender_id,
            content: lastMessageData.content,
            createdAt: lastMessageData.created_at,
            readAt: lastMessageData.read_at,
            senderName: lastMessageData.profiles?.[0]?.display_name || 'Unknown',
            senderAvatar: lastMessageData.profiles?.[0]?.avatar_url
          } : undefined,
          unreadCount: unreadCount || 0
        };
      })
    );

    return conversationsWithDetails;
  }

  async getConversationById(conversationId: string): Promise<Conversation | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        spaces(
          id,
          title,
          from_city,
          to_city
        ),
        requests(
          id,
          title,
          sender_user_id,
          profiles!sender_user_id(display_name)
        )
      `)
      .eq('id', conversationId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return {
      id: data.id,
      spaceId: data.space_id,
      requestId: data.request_id,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      spaceTitle: data.spaces?.title,
      spaceFromCity: data.spaces?.from_city,
      spaceToCity: data.spaces?.to_city,
      requestSenderName: data.requests?.profiles?.display_name,
      requestItemDetails: data.requests?.title
    };
  }

  async getConversationForRequest(requestId: string): Promise<Conversation | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('request_id', requestId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return {
      id: data.id,
      spaceId: data.space_id,
      requestId: data.request_id,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async getConversationForSpace(spaceId: string): Promise<Conversation | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('space_id', spaceId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return {
      id: data.id,
      spaceId: data.space_id,
      requestId: data.request_id,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async createConversationForRequest(requestId: string): Promise<Conversation> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('conversations')
      .insert({
        request_id: requestId,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      spaceId: data.space_id,
      requestId: data.request_id,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async createConversationForSpace(spaceId: string): Promise<Conversation> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('conversations')
      .insert({
        space_id: spaceId,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      spaceId: data.space_id,
      requestId: data.request_id,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async getMessagesForConversation(conversationId: string): Promise<Message[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        profiles!sender_id(display_name, avatar_url)
      `)
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return data.map((msg: any) => ({
      id: msg.id,
      conversationId: msg.conversation_id,
      senderId: msg.sender_id,
      content: msg.content,
      createdAt: msg.created_at,
      readAt: msg.read_at,
      senderName: msg.profiles?.display_name || 'Unknown',
      senderAvatar: msg.profiles?.avatar_url
    }));
  }

  async sendMessage(conversationId: string, content: string, senderId: string): Promise<Message> {
    const supabase = getSupabaseClient();
    // First send the message
    const { data: messageData, error: messageError } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: content.trim()
      })
      .select(`
        *,
        profiles!sender_id(display_name, avatar_url)
      `)
      .single();

    if (messageError) throw messageError;

    // Update conversation updated_at
    const { error: updateError } = await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    if (updateError) throw updateError;

    return {
      id: messageData.id,
      conversationId: messageData.conversation_id,
      senderId: messageData.sender_id,
      content: messageData.content,
      createdAt: messageData.created_at,
      readAt: messageData.read_at,
      senderName: messageData.profiles?.display_name || 'Unknown',
      senderAvatar: messageData.profiles?.avatar_url
    };
  }

  async markMessagesAsRead(conversationId: string, userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId)
      .is('read_at', null);

    if (error) throw error;
  }

  async getUnreadCount(userId: string): Promise<number> {
    const supabase = getSupabaseClient();

    // First, get all space IDs where user is the owner
    const { data: spaces, error: spaceError } = await supabase
      .from('spaces')
      .select('id')
      .eq('created_by', userId);

    if (spaceError) throw spaceError;

    // Then, get all request IDs where user is the sender
    const { data: requestsData, error: requestError } = await supabase
      .from('requests')
      .select('id')
      .eq('sender_user_id', userId);

    if (requestError) throw requestError;

    const spaceIds = spaces?.map((s: any) => s.id) || [];
    const requestIds = requestsData?.map((r: any) => r.id) || [];

    let ownedSpaceRequestIds: string[] = [];
    if (spaceIds.length > 0) {
      const { data: ownedRequests, error: ownedRequestsError } = await supabase
        .from('requests')
        .select('id')
        .in('space_id', spaceIds)
        .neq('status', 'cancelled')
        .neq('status', 'rejected');

      if (ownedRequestsError) throw ownedRequestsError;
      ownedSpaceRequestIds = ownedRequests?.map((r: any) => r.id) || [];
    }

    const participantRequestIds = Array.from(new Set([...requestIds, ...ownedSpaceRequestIds]));

    if (spaceIds.length === 0 && participantRequestIds.length === 0) return 0;

    // Build OR filter for conversations
    const orFilters = [];
    if (spaceIds.length > 0) {
      orFilters.push(`space_id.in.(${spaceIds.map((id: string) => `"${id}"`).join(',')})`);
    }
    if (participantRequestIds.length > 0) {
      orFilters.push(`request_id.in.(${participantRequestIds.map((id: string) => `"${id}"`).join(',')})`);
    }

    const { data: conversations, error: convError } = await supabase
      .from('conversations')
      .select('id')
      .or(orFilters.join(','));

    if (convError) throw convError;

    if (!conversations || conversations.length === 0) return 0;

    const conversationIds = conversations.map((c: any) => c.id);

    // Count unread messages in those conversations
    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .in('conversation_id', conversationIds)
      .neq('sender_id', userId)
      .is('read_at', null);

    if (error) throw error;

    return count || 0;
  }

  subscribeToMessages(conversationId: string, callback: (message: Message) => void): () => void {
    const supabase = getSupabaseClient();

    const subscription = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload: any) => {
          // Get the full message with profile info
          const { data: messageData, error } = await supabase
            .from('messages')
            .select(`
              *,
              profiles!sender_id(display_name, avatar_url)
            `)
            .eq('id', payload.new.id)
            .single();

          if (!error && messageData) {
            const message: Message = {
              id: messageData.id,
              conversationId: messageData.conversation_id,
              senderId: messageData.sender_id,
              content: messageData.content,
              createdAt: messageData.created_at,
              readAt: messageData.read_at,
              senderName: messageData.profiles?.display_name || 'Unknown',
              senderAvatar: messageData.profiles?.avatar_url
            };
            callback(message);
          }
        }
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      supabase.removeChannel(subscription);
    };
  }

  subscribeToConversations(userId: string, callback: (conversation: Conversation) => void): () => void {
    const supabase = getSupabaseClient();

    const subscription = supabase
      .channel(`conversations:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
        },
        async (payload: any) => {
          // Check if this conversation is relevant to the user
          const conversationId = payload.new.id;
          const conversation = await this.getConversationById(conversationId);
          if (conversation) {
            callback(conversation);
          }
        }
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      supabase.removeChannel(subscription);
    };
  }
}

export const supabaseChatService = new SupabaseChatService();