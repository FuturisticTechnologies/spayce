-- Billing and wallet schema for Spayce app
-- Includes product catalog, user wallets, transactions, ledger, and admin actions

-- Enums
create type public.pack_type as enum ('space', 'request');
create type public.store_type as enum ('apple', 'google');
create type public.ledger_action as enum ('purchase', 'consumption', 'admin_grant', 'admin_revoke');
create type public.admin_action as enum ('grant', 'revoke');

-- Billing products catalog
create table public.billing_products (
  id uuid primary key default gen_random_uuid(),
  pack_type public.pack_type not null,
  quantity int not null check (quantity > 0),
  apple_product_id text unique,
  google_product_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Billing configuration for free allowances
create table public.billing_config (
  id uuid primary key default gen_random_uuid(),
  free_spaces_per_month int not null default 0 check (free_spaces_per_month >= 0),
  free_requests_per_month int not null default 0 check (free_requests_per_month >= 0),
  free_allowance_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- User wallets
create table public.user_wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  spaces_credit int not null default 0 check (spaces_credit >= 0),
  requests_credit int not null default 0 check (requests_credit >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- User monthly allowance usage
create table public.user_monthly_allowance_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  month date not null, -- first day of month
  spaces_used int not null default 0 check (spaces_used >= 0),
  requests_used int not null default 0 check (requests_used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

-- Billing transactions (verified purchases)
create table public.billing_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  transaction_id text not null, -- store-specific transaction ID
  store public.store_type not null,
  product_id uuid not null references public.billing_products (id),
  pack_type public.pack_type not null,
  quantity_granted int not null check (quantity_granted > 0),
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Wallet ledger for audit trail
create table public.wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  action public.ledger_action not null,
  spaces_delta int not null default 0,
  requests_delta int not null default 0,
  transaction_id uuid references public.billing_transactions (id),
  reason text,
  created_at timestamptz not null default now()
);

-- Billing admin actions for adjustments/refunds
create table public.billing_admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  action public.admin_action not null,
  spaces_adjust int not null default 0,
  requests_adjust int not null default 0,
  reason text not null,
  created_at timestamptz not null default now()
);

-- Updated at triggers
create trigger billing_products_set_updated_at
  before update on public.billing_products
  for each row
  execute function public.set_profiles_updated_at();

create trigger billing_config_set_updated_at
  before update on public.billing_config
  for each row
  execute function public.set_profiles_updated_at();

create trigger user_wallets_set_updated_at
  before update on public.user_wallets
  for each row
  execute function public.set_profiles_updated_at();

create trigger user_monthly_allowance_usage_set_updated_at
  before update on public.user_monthly_allowance_usage
  for each row
  execute function public.set_profiles_updated_at();

-- Indexes
create index billing_products_pack_type_idx on public.billing_products (pack_type);
create index billing_transactions_user_id_idx on public.billing_transactions (user_id);
create index billing_transactions_transaction_id_idx on public.billing_transactions (transaction_id);
create index wallet_ledger_user_id_idx on public.wallet_ledger (user_id);
create index wallet_ledger_transaction_id_idx on public.wallet_ledger (transaction_id);
create index billing_admin_actions_admin_user_id_idx on public.billing_admin_actions (admin_user_id);
create index billing_admin_actions_target_user_id_idx on public.billing_admin_actions (target_user_id);
create index user_monthly_allowance_usage_user_id_idx on public.user_monthly_allowance_usage (user_id);

-- RLS
alter table public.billing_products enable row level security;
alter table public.billing_config enable row level security;
alter table public.user_wallets enable row level security;
alter table public.user_monthly_allowance_usage enable row level security;
alter table public.billing_transactions enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.billing_admin_actions enable row level security;

-- Policies for billing_products: public read
create policy "billing_products_select_all"
  on public.billing_products for select
  using (true);

-- Policies for billing_config: public read
create policy "billing_config_select_all"
  on public.billing_config for select
  using (true);

-- Policies for user_wallets: own read, admin all
create policy "user_wallets_select_own"
  on public.user_wallets for select
  using (auth.uid() = user_id);

create policy "user_wallets_select_admin"
  on public.user_wallets for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "user_wallets_insert_admin"
  on public.user_wallets for insert
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "user_wallets_update_admin"
  on public.user_wallets for update
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Policies for user_monthly_allowance_usage: own read, admin all
create policy "user_monthly_allowance_usage_select_own"
  on public.user_monthly_allowance_usage for select
  using (auth.uid() = user_id);

create policy "user_monthly_allowance_usage_select_admin"
  on public.user_monthly_allowance_usage for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "user_monthly_allowance_usage_insert_admin"
  on public.user_monthly_allowance_usage for insert
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "user_monthly_allowance_usage_update_admin"
  on public.user_monthly_allowance_usage for update
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Policies for billing_transactions: own read, admin all
create policy "billing_transactions_select_own"
  on public.billing_transactions for select
  using (auth.uid() = user_id);

create policy "billing_transactions_select_admin"
  on public.billing_transactions for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "billing_transactions_insert_admin"
  on public.billing_transactions for insert
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Policies for wallet_ledger: own read, admin all
create policy "wallet_ledger_select_own"
  on public.wallet_ledger for select
  using (auth.uid() = user_id);

create policy "wallet_ledger_select_admin"
  on public.wallet_ledger for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "wallet_ledger_insert_admin"
  on public.wallet_ledger for insert
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Policies for billing_admin_actions: admin only
create policy "billing_admin_actions_select_admin"
  on public.billing_admin_actions for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "billing_admin_actions_insert_admin"
  on public.billing_admin_actions for insert
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Seed data
-- Billing config
insert into public.billing_config (free_spaces_per_month, free_requests_per_month, free_allowance_enabled)
values (1, 5, true);

-- Billing products
insert into public.billing_products (pack_type, quantity, apple_product_id, google_product_id) values
('space', 1, 'space_pack_1_apple', 'space_pack_1_google'),
('space', 5, 'space_pack_5_apple', 'space_pack_5_google'),
('request', 5, 'request_pack_5_apple', 'request_pack_5_google'),
('request', 10, 'request_pack_10_apple', 'request_pack_10_google');