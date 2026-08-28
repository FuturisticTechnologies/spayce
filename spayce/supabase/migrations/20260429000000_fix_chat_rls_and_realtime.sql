-- Fix chat RLS policies and add real-time support
-- Create new migration file for chat fixes

-- Drop existing problematic RLS policies
DROP POLICY IF EXISTS "conversations_select_participants" ON public.conversations;
DROP POLICY IF EXISTS "conversations_insert_participants" ON public.conversations;
DROP POLICY IF EXISTS "conversations_update_participants" ON public.conversations;
DROP POLICY IF EXISTS "messages_select_participants" ON public.messages;
DROP POLICY IF EXISTS "messages_insert_participants" ON public.messages;
DROP POLICY IF EXISTS "messages_update_participants" ON public.messages;

-- Create simpler, more efficient RLS policies
-- Allow users to see conversations where they are participants
CREATE POLICY "conversations_select_participants"
  ON public.conversations FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND (
      -- User owns the space
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      -- User sent the request
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "conversations_insert_participants"
  ON public.conversations FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      -- User owns the space
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      -- User sent the request
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "conversations_update_participants"
  ON public.conversations FOR UPDATE
  USING (
    auth.uid() IS NOT NULL AND (
      -- User owns the space
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      -- User sent the request
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      ))
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      -- User owns the space
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      -- User sent the request
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      ))
    )
  );

-- Messages policies
CREATE POLICY "messages_select_participants"
  ON public.messages FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        -- User owns the space
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        -- User sent the request
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        ))
    )
  );

CREATE POLICY "messages_insert_participants"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    sender_id = auth.uid() AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        -- User owns the space
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        -- User sent the request
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        ))
    )
  );

CREATE POLICY "messages_update_participants"
  ON public.messages FOR UPDATE
  USING (
    auth.uid() IS NOT NULL AND
    -- Users can only mark messages as read if they're not the sender
    sender_id != auth.uid() AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        -- User owns the space
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        -- User sent the request
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        ))
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    -- Users can only mark messages as read if they're not the sender
    sender_id != auth.uid() AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        -- User owns the space
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        -- User sent the request
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        ))
    )
  );

-- Enable real-time for conversations and messages
-- Note: This assumes the supabase_realtime publication exists
-- If it doesn't exist, these commands will be ignored
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;