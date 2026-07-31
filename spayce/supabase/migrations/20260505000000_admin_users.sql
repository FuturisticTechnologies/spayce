-- Admin users table for web-admin panel
-- Roles: super_admin, support_admin, operations_admin
-- RBAC is enforced server-side in Next.js middleware, not just UI

create type admin_role as enum ('super_admin', 'support_admin', 'operations_admin');

create table admin_users (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         admin_role not null,
  is_active    boolean not null default true,
  created_by   uuid references auth.users(id),
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table admin_users enable row level security;

-- Only the service role (used by web-admin backend) can read/write this table
-- No RLS policies = no access from anon or authenticated client keys

-- Admin action audit log
create table admin_audit_log (
  id           bigint generated always as identity primary key,
  admin_id     uuid not null references auth.users(id),
  action       text not null,
  target_type  text,            -- 'user', 'space', 'request', 'wallet', 'config', etc.
  target_id    text,
  payload      jsonb,
  ip_address   inet,
  created_at   timestamptz not null default now()
);

alter table admin_audit_log enable row level security;

-- Seed first super admin by email (safe: no-op if not signed up yet)
do $$
declare
  v_user_id uuid;
begin
  select id into v_user_id from auth.users where email = 'rajeshgubba1984@gmail.com';
  if v_user_id is not null then
    insert into admin_users (id, role, created_by)
    values (v_user_id, 'super_admin', v_user_id)
    on conflict (id) do nothing;
  end if;
end $$;
