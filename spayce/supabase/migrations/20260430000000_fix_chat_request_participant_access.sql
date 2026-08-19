-- Fix chat RLS policies so request-based conversations are accessible to both request senders and the linked space owner

DROP POLICY IF EXISTS "conversations_select_participants" ON public.conversations;
DROP POLICY IF EXISTS "conversations_insert_participants" ON public.conversations;
DROP POLICY IF EXISTS "conversations_update_participants" ON public.conversations;
DROP POLICY IF EXISTS "messages_select_participants" ON public.messages;
DROP POLICY IF EXISTS "messages_insert_participants" ON public.messages;
DROP POLICY IF EXISTS "messages_update_participants" ON public.messages;

CREATE POLICY "conversations_select_participants"
  ON public.conversations FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND (
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.space_id IN (
          SELECT id FROM public.spaces WHERE created_by = auth.uid()
        )
      ))
    )
  );

CREATE POLICY "conversations_insert_participants"
  ON public.conversations FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.space_id IN (
          SELECT id FROM public.spaces WHERE created_by = auth.uid()
        )
      ))
    )
  );

CREATE POLICY "conversations_update_participants"
  ON public.conversations FOR UPDATE
  USING (
    auth.uid() IS NOT NULL AND (
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.space_id IN (
          SELECT id FROM public.spaces WHERE created_by = auth.uid()
        )
      ))
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      (space_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.spaces s WHERE s.id = conversations.space_id AND s.created_by = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.sender_user_id = auth.uid()
      )) OR
      (request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = conversations.request_id AND r.space_id IN (
          SELECT id FROM public.spaces WHERE created_by = auth.uid()
        )
      ))
    )
  );

CREATE POLICY "messages_select_participants"
  ON public.messages FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.space_id IN (
            SELECT id FROM public.spaces WHERE created_by = auth.uid()
          )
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
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.space_id IN (
            SELECT id FROM public.spaces WHERE created_by = auth.uid()
          )
        ))
    )
  );

CREATE POLICY "messages_update_participants"
  ON public.messages FOR UPDATE
  USING (
    auth.uid() IS NOT NULL AND
    sender_id != auth.uid() AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.space_id IN (
            SELECT id FROM public.spaces WHERE created_by = auth.uid()
          )
        ))
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    sender_id != auth.uid() AND
    conversation_id IN (
      SELECT c.id FROM public.conversations c WHERE
        (c.space_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.spaces s WHERE s.id = c.space_id AND s.created_by = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.sender_user_id = auth.uid()
        )) OR
        (c.request_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.requests r WHERE r.id = c.request_id AND r.space_id IN (
            SELECT id FROM public.spaces WHERE created_by = auth.uid()
          )
        ))
    )
  );
