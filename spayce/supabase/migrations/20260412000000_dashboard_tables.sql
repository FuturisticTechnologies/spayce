-- Spaces, outbound requests, and in-app notifications for dashboard counts.

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled space',
  description text,
  status text not null default 'draft' check (status in ('draft', 'active', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger spaces_set_updated_at
  before update on public.spaces
  for each row
  execute function public.set_profiles_updated_at();

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Request',
  body text,
  status text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger requests_set_updated_at
  before update on public.requests
  for each row
  execute function public.set_profiles_updated_at();

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'system',
  title text not null,
  body text,
  data jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_unread_idx
  on public.notifications (user_id)
  where read_at is null;

alter table public.spaces enable row level security;
alter table public.requests enable row level security;
alter table public.notifications enable row level security;

create policy "spaces_select_own"
  on public.spaces for select
  using (created_by = auth.uid());

create policy "spaces_insert_own"
  on public.spaces for insert
  with check (created_by = auth.uid());

create policy "spaces_update_own"
  on public.spaces for update
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "spaces_delete_own"
  on public.spaces for delete
  using (created_by = auth.uid());

create policy "requests_select_own_sent"
  on public.requests for select
  using (sender_user_id = auth.uid());

create policy "requests_insert_own"
  on public.requests for insert
  with check (sender_user_id = auth.uid());

create policy "requests_update_own"
  on public.requests for update
  using (sender_user_id = auth.uid())
  with check (sender_user_id = auth.uid());

create policy "requests_delete_own"
  on public.requests for delete
  using (sender_user_id = auth.uid());

create policy "notifications_select_own"
  on public.notifications for select
  using (user_id = auth.uid());

create policy "notifications_update_own"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
