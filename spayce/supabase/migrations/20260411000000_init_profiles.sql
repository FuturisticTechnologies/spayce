-- Profiles mirror auth.users; row created on signup from user metadata.

create type public.user_role as enum ('sender', 'traveler', 'admin');

create type public.verification_status as enum (
  'unverified',
  'pending',
  'verified',
  'rejected'
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null default 'sender',
  display_name text,
  phone text,
  city text,
  avatar_url text,
  verification_status public.verification_status not null default 'unverified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.user_role;
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  r := case meta->>'role'
    when 'traveler' then 'traveler'::public.user_role
    when 'admin' then 'admin'::public.user_role
    else 'sender'::public.user_role
  end;

  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    r,
    nullif(trim(meta->>'display_name'), '')
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);
