-- Fix chat functionality data integrity issues
-- Create new migration file for database fixes

-- Clean up conversations that violate the unique link constraint
-- (should have either space_id or request_id, not both or neither)
delete from public.conversations
where (space_id is null and request_id is null)
   or (space_id is not null and request_id is not null);

-- Clean up conversations where the referenced space or request doesn't exist
delete from public.conversations
where space_id is not null and space_id not in (select id from public.spaces);

delete from public.conversations
where request_id is not null and request_id not in (select id from public.requests);

-- Ensure all conversations have the correct status based on their space/request status
update public.conversations
set status = 'closed', updated_at = now()
where status = 'active'
  and (
    (space_id is not null and space_id in (select id from public.spaces where status in ('closed', 'cancelled')))
    or (request_id is not null and request_id in (select id from public.requests where status in ('closed', 'cancelled')))
  );

-- Add index for better performance on conversation lookups
create index if not exists conversations_space_request_idx on public.conversations(space_id, request_id);

-- Ensure RLS policies are correctly applied
-- Drop and recreate the select policy to ensure it's correct
drop policy if exists "conversations_select_participants" on public.conversations;
create policy "conversations_select_participants"
  on public.conversations for select
  using (
    -- Space owner can see conversations for their spaces
    space_id in (select id from public.spaces where created_by = auth.uid()) or
    -- Request sender can see conversations for their requests
    request_id in (select id from public.requests where sender_user_id = auth.uid())
  );

-- Also ensure messages policies are correct
drop policy if exists "messages_select_participants" on public.messages;
create policy "messages_select_participants"
  on public.messages for select
  using (
    conversation_id in (
      select c.id from public.conversations c
      where
        -- Space owner conversations
        c.space_id in (select s.id from public.spaces s where s.created_by = auth.uid()) or
        -- Request sender conversations
        c.request_id in (select r.id from public.requests r where r.sender_user_id = auth.uid())
    )
  );