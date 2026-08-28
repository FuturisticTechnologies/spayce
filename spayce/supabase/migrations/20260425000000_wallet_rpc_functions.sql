-- Wallet RPC functions for Spayce billing
-- Handles wallet state queries, credit consumption, and admin adjustments

-- Return type for wallet state
create type public.wallet_state as (
  spaces_credit int,
  requests_credit int,
  spaces_free_remaining int,
  requests_free_remaining int,
  free_allowance_enabled boolean
);

-- Get current wallet state for a user
-- Returns: paid credits, remaining free allowance for current month
create or replace function public.get_wallet_state(user_id uuid)
returns public.wallet_state
language plpgsql
security definer
set search_path = public
as $$
declare
  v_config billing_config;
  v_wallet user_wallets;
  v_this_month date;
  v_usage user_monthly_allowance_usage;
  v_spaces_free_remaining int;
  v_requests_free_remaining int;
begin
  -- Get config
  select * into v_config from billing_config limit 1;
  if not found then
    raise exception 'Billing config not found';
  end if;

  -- Get wallet (create if not exists)
  select * into v_wallet from user_wallets where user_wallets.user_id = get_wallet_state.user_id;
  if not found then
    insert into user_wallets (user_id) values (get_wallet_state.user_id);
    select * into v_wallet from user_wallets where user_wallets.user_id = get_wallet_state.user_id;
  end if;

  -- Get this month (first day)
  v_this_month := date_trunc('month', now())::date;

  -- Get monthly usage for this month
  select * into v_usage
  from user_monthly_allowance_usage
  where user_monthly_allowance_usage.user_id = get_wallet_state.user_id
    and user_monthly_allowance_usage.month = v_this_month;

  if not found then
    v_usage.spaces_used := 0;
    v_usage.requests_used := 0;
  end if;

  -- Calculate remaining free allowance
  if v_config.free_allowance_enabled then
    v_spaces_free_remaining := greatest(0, v_config.free_spaces_per_month - coalesce(v_usage.spaces_used, 0));
    v_requests_free_remaining := greatest(0, v_config.free_requests_per_month - coalesce(v_usage.requests_used, 0));
  else
    v_spaces_free_remaining := 0;
    v_requests_free_remaining := 0;
  end if;

  return (
    v_wallet.spaces_credit,
    v_wallet.requests_credit,
    v_spaces_free_remaining,
    v_requests_free_remaining,
    v_config.free_allowance_enabled
  )::public.wallet_state;
end;
$$;

-- Consume space credit (free first, then paid)
-- Returns current wallet state after consumption
create or replace function public.consume_space_credit(user_id uuid)
returns public.wallet_state
language plpgsql
security definer
set search_path = public
as $$
declare
  v_config billing_config;
  v_wallet user_wallets;
  v_this_month date;
  v_usage user_monthly_allowance_usage;
  v_spaces_free_remaining int;
begin
  -- Get config
  select * into v_config from billing_config limit 1;
  if not found then
    raise exception 'Billing config not found';
  end if;

  -- Get wallet (create if not exists)
  select * into v_wallet from user_wallets uw where uw.user_id = consume_space_credit.user_id for update;
  if not found then
    insert into user_wallets (user_id) values (consume_space_credit.user_id);
    select * into v_wallet from user_wallets uw where uw.user_id = consume_space_credit.user_id for update;
  end if;

  -- Get this month
  v_this_month := date_trunc('month', now())::date;

  -- Get or create monthly usage
  select * into v_usage
  from user_monthly_allowance_usage umu
  where umu.user_id = consume_space_credit.user_id
    and umu.month = v_this_month
  for update;

  if not found then
    insert into user_monthly_allowance_usage (user_id, month) values (consume_space_credit.user_id, v_this_month);
    select * into v_usage
    from user_monthly_allowance_usage umu
    where umu.user_id = consume_space_credit.user_id
      and umu.month = v_this_month
    for update;
  end if;

  -- Check if free allowance available
  if v_config.free_allowance_enabled then
    v_spaces_free_remaining := v_config.free_spaces_per_month - coalesce(v_usage.spaces_used, 0);
    if v_spaces_free_remaining > 0 then
      -- Use free allowance
      update user_monthly_allowance_usage umu
      set spaces_used = spaces_used + 1, updated_at = now()
      where umu.user_id = consume_space_credit.user_id and umu.month = v_this_month;

      -- Log to ledger
      insert into wallet_ledger (user_id, action, spaces_delta, reason)
      values (consume_space_credit.user_id, 'consumption'::ledger_action, -1, 'free_allowance');

      return public.get_wallet_state(consume_space_credit.user_id);
    end if;
  end if;

  -- No free allowance remaining, check paid credits
  if v_wallet.spaces_credit > 0 then
    -- Consume paid credit
    update user_wallets uw
    set spaces_credit = spaces_credit - 1, updated_at = now()
    where uw.user_id = consume_space_credit.user_id;

    -- Log to ledger
    insert into wallet_ledger (user_id, action, spaces_delta, reason)
    values (consume_space_credit.user_id, 'consumption'::ledger_action, -1, 'paid_credit');

    return public.get_wallet_state(consume_space_credit.user_id);
  end if;

  raise exception 'Insufficient space credits';
end;
$$;

-- Consume request credit (free first, then paid)
-- Returns current wallet state after consumption
create or replace function public.consume_request_credit(user_id uuid)
returns public.wallet_state
language plpgsql
security definer
set search_path = public
as $$
declare
  v_config billing_config;
  v_wallet user_wallets;
  v_this_month date;
  v_usage user_monthly_allowance_usage;
  v_requests_free_remaining int;
begin
  -- Get config
  select * into v_config from billing_config limit 1;
  if not found then
    raise exception 'Billing config not found';
  end if;

  -- Get wallet (create if not exists)
  select * into v_wallet from user_wallets uw where uw.user_id = consume_request_credit.user_id for update;
  if not found then
    insert into user_wallets (user_id) values (consume_request_credit.user_id);
    select * into v_wallet from user_wallets uw where uw.user_id = consume_request_credit.user_id for update;
  end if;

  -- Get this month
  v_this_month := date_trunc('month', now())::date;

  -- Get or create monthly usage
  select * into v_usage
  from user_monthly_allowance_usage umu
  where umu.user_id = consume_request_credit.user_id
    and umu.month = v_this_month
  for update;

  if not found then
    insert into user_monthly_allowance_usage (user_id, month) values (consume_request_credit.user_id, v_this_month);
    select * into v_usage
    from user_monthly_allowance_usage umu
    where umu.user_id = consume_request_credit.user_id
      and umu.month = v_this_month
    for update;
  end if;

  -- Check if free allowance available
  if v_config.free_allowance_enabled then
    v_requests_free_remaining := v_config.free_requests_per_month - coalesce(v_usage.requests_used, 0);
    if v_requests_free_remaining > 0 then
      -- Use free allowance
      update user_monthly_allowance_usage umu
      set requests_used = requests_used + 1, updated_at = now()
      where umu.user_id = consume_request_credit.user_id and umu.month = v_this_month;

      -- Log to ledger
      insert into wallet_ledger (user_id, action, requests_delta, reason)
      values (consume_request_credit.user_id, 'consumption'::ledger_action, -1, 'free_allowance');

      return public.get_wallet_state(consume_request_credit.user_id);
    end if;
  end if;

  -- No free allowance remaining, check paid credits
  if v_wallet.requests_credit > 0 then
    -- Consume paid credit
    update user_wallets uw
    set requests_credit = requests_credit - 1, updated_at = now()
    where uw.user_id = consume_request_credit.user_id;

    -- Log to ledger
    insert into wallet_ledger (user_id, action, requests_delta, reason)
    values (consume_request_credit.user_id, 'consumption'::ledger_action, -1, 'paid_credit');

    return public.get_wallet_state(consume_request_credit.user_id);
  end if;

  raise exception 'Insufficient request credits';
end;
$$;

-- Admin adjust wallet (grant or revoke)
-- Returns: success (true/false)
create or replace function public.admin_adjust_wallet(
  p_admin_user_id uuid,
  p_target_user_id uuid,
  p_spaces_adjust int,
  p_requests_adjust int,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_role public.user_role;
  v_wallet user_wallets;
begin
  -- Verify admin role
  select role into v_admin_role from profiles where id = p_admin_user_id;
  if v_admin_role != 'admin' then
    raise exception 'Only admins can adjust wallets';
  end if;

  -- Get wallet (create if not exists)
  select * into v_wallet from user_wallets where user_wallets.user_id = p_target_user_id for update;
  if not found then
    insert into user_wallets (user_id) values (p_target_user_id);
    select * into v_wallet from user_wallets where user_wallets.user_id = p_target_user_id for update;
  end if;

  -- Adjust wallet
  update user_wallets
  set
    spaces_credit = greatest(0, spaces_credit + p_spaces_adjust),
    requests_credit = greatest(0, requests_credit + p_requests_adjust),
    updated_at = now()
  where user_id = p_target_user_id;

  -- Log to ledger
  if p_spaces_adjust != 0 or p_requests_adjust != 0 then
    insert into wallet_ledger (user_id, action, spaces_delta, requests_delta, reason)
    values (
      p_target_user_id,
      case when p_spaces_adjust > 0 or p_requests_adjust > 0 then 'admin_grant'::ledger_action else 'admin_revoke'::ledger_action end,
      p_spaces_adjust,
      p_requests_adjust,
      p_reason
    );
  end if;

  -- Log admin action
  insert into billing_admin_actions (admin_user_id, target_user_id, action, spaces_adjust, requests_adjust, reason)
  values (
    p_admin_user_id,
    p_target_user_id,
    case when p_spaces_adjust > 0 or p_requests_adjust > 0 then 'grant'::admin_action else 'revoke'::admin_action end,
    p_spaces_adjust,
    p_requests_adjust,
    p_reason
  );

  return true;
end;
$$;
