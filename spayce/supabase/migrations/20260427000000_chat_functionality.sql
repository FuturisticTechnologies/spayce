-- Chat functionality: conversations and messages tables
-- Create new migration file for chat schema

-- Conversations table: links to spaces or requests
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid references public.spaces(id) on delete cascade,
  request_id uuid references public.requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Ensure only one conversation per space or request
  constraint conversations_unique_link check (
    (space_id is not null and request_id is null) or
    (space_id is null and request_id is not null)
  ),
  -- Status tracks if conversation is active (space/request is active)
  status text not null default 'active' check (status in ('active', 'closed'))
);

-- Messages table
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (length(content) <= 500), -- Allow up to 500 chars, but UI will limit to 30
  created_at timestamptz not null default now(),
  read_at timestamptz -- null if unread
);

-- Indexes for performance
create index conversations_space_id_idx on public.conversations(space_id);
create index conversations_request_id_idx on public.conversations(request_id);
create index conversations_status_idx on public.conversations(status);
create index messages_conversation_id_idx on public.messages(conversation_id);
create index messages_sender_id_idx on public.messages(sender_id);
create index messages_created_at_idx on public.messages(created_at);
create index messages_unread_idx on public.messages(conversation_id) where read_at is null;

-- Triggers for updated_at
create trigger conversations_set_updated_at
  before update on public.conversations
  for each row
  execute function public.set_profiles_updated_at();

-- Enable RLS
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- RLS Policies for conversations
-- Users can see conversations where they are the space owner or request sender
create policy "conversations_select_participants"
  on public.conversations for select
  using (
    -- Space owner can see conversations for their spaces
    space_id in (select id from public.spaces where created_by = auth.uid()) or
    -- Request sender can see conversations for their requests
    request_id in (select id from public.requests where sender_user_id = auth.uid())
  );

create policy "conversations_insert_participants"
  on public.conversations for insert
  with check (
    -- Space owner can create conversations for their spaces
    space_id in (select id from public.spaces where created_by = auth.uid()) or
    -- Request sender can create conversations for their requests
    request_id in (select id from public.requests where sender_user_id = auth.uid())
  );

create policy "conversations_update_participants"
  on public.conversations for update
  using (
    -- Space owner can update conversations for their spaces
    space_id in (select id from public.spaces where created_by = auth.uid()) or
    -- Request sender can update conversations for their requests
    request_id in (select id from public.requests where sender_user_id = auth.uid())
  )
  with check (
    -- Space owner can update conversations for their spaces
    space_id in (select id from public.spaces where created_by = auth.uid()) or
    -- Request sender can update conversations for their requests
    request_id in (select id from public.requests where sender_user_id = auth.uid())
  );

-- RLS Policies for messages
-- Users can see messages in conversations they participate in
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

create policy "messages_insert_participants"
  on public.messages for insert
  with check (
    sender_id = auth.uid() and
    conversation_id in (
      select c.id from public.conversations c
      where
        -- Space owner conversations
        c.space_id in (select s.id from public.spaces s where s.created_by = auth.uid()) or
        -- Request sender conversations
        c.request_id in (select r.id from public.requests r where r.sender_user_id = auth.uid())
    )
  );

create policy "messages_update_participants"
  on public.messages for update
  using (
    -- Users can mark their own received messages as read
    sender_id != auth.uid() and
    conversation_id in (
      select c.id from public.conversations c
      where
        -- Space owner conversations
        c.space_id in (select s.id from public.spaces s where s.created_by = auth.uid()) or
        -- Request sender conversations
        c.request_id in (select r.id from public.requests r where r.sender_user_id = auth.uid())
    )
  )
  with check (
    -- Users can mark their own received messages as read
    sender_id != auth.uid() and
    conversation_id in (
      select c.id from public.conversations c
      where
        -- Space owner conversations
        c.space_id in (select s.id from public.spaces s where s.created_by = auth.uid()) or
        -- Request sender conversations
        c.request_id in (select r.id from public.requests r where r.sender_user_id = auth.uid())
    )
  );

-- Function to automatically create conversation when request is accepted
create or replace function public.create_conversation_on_request_accept()
returns trigger as $$
begin
  -- Only create conversation if status changed to 'accepted'
  if new.status = 'accepted' and old.status != 'accepted' then
    insert into public.conversations (request_id, status)
    values (new.id, 'active');
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create conversation when request is accepted
create trigger create_conversation_on_request_accept_trigger
  after update on public.requests
  for each row
  execute function public.create_conversation_on_request_accept();

-- Function to close conversations when spaces or requests become inactive
create or replace function public.close_conversations_on_inactive()
returns trigger as $$
begin
  -- Close conversations for closed/cancelled spaces
  if new.status in ('closed', 'cancelled') and old.status not in ('closed', 'cancelled') then
    update public.conversations
    set status = 'closed', updated_at = now()
    where space_id = new.id;
  end if;

  -- Close conversations for closed/cancelled requests
  if new.status in ('closed', 'cancelled') and old.status not in ('closed', 'cancelled') then
    update public.conversations
    set status = 'closed', updated_at = now()
    where request_id = new.id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- Triggers to close conversations when spaces/requests become inactive
create trigger close_conversations_on_space_inactive
  after update on public.spaces
  for each row
  execute function public.close_conversations_on_inactive();

create trigger close_conversations_on_request_inactive
  after update on public.requests
  for each row
  execute function public.close_conversations_on_inactive();