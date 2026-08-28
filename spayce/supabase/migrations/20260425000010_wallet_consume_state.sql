-- Update wallet consumption RPCs to return current wallet state after successful consumption.

drop function if exists public.consume_space_credit(uuid);
drop function if exists public.consume_request_credit(uuid);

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
  select * into v_config from billing_config limit 1;
  if not found then
    raise exception 'Billing config not found';
  end if;

  select * into v_wallet from user_wallets uw where uw.user_id = consume_space_credit.user_id for update;
  if not found then
    insert into user_wallets (user_id) values (consume_space_credit.user_id);
    select * into v_wallet from user_wallets uw where uw.user_id = consume_space_credit.user_id for update;
  end if;

  v_this_month := date_trunc('month', now())::date;

  select * into v_usage
  from user_monthly_allowance_usage umu
  where umu.user_id = consume_space_credit.user_id
    and umu.month = v_this_month
  for update;

  if not found then
    insert into user_monthly_allowance_usage (user_id, month) values (consume_space_credit.user_id, v_this_month);
    select * into v_usage
    from user_monthly_allowance_usage
    where user_monthly_allowance_usage.user_id = consume_space_credit.user_id
      and user_monthly_allowance_usage.month = v_this_month
    for update;
  end if;

  if v_config.free_allowance_enabled then
    v_spaces_free_remaining := v_config.free_spaces_per_month - coalesce(v_usage.spaces_used, 0);
    if v_spaces_free_remaining > 0 then
      update user_monthly_allowance_usage umu
      set spaces_used = spaces_used + 1, updated_at = now()
      where umu.user_id = consume_space_credit.user_id and umu.month = v_this_month;

      insert into wallet_ledger (user_id, action, spaces_delta, reason)
      values (consume_space_credit.user_id, 'consumption'::ledger_action, -1, 'free_allowance');

      return public.get_wallet_state(consume_space_credit.user_id);
    end if;
  end if;

  if v_wallet.spaces_credit > 0 then
    update user_wallets uw
    set spaces_credit = spaces_credit - 1, updated_at = now()
    where uw.user_id = consume_space_credit.user_id;

    insert into wallet_ledger (user_id, action, spaces_delta, reason)
    values (consume_space_credit.user_id, 'consumption'::ledger_action, -1, 'paid_credit');

    return public.get_wallet_state(consume_space_credit.user_id);
  end if;

  raise exception 'Insufficient space credits';
end;
$$;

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
  select * into v_config from billing_config limit 1;
  if not found then
    raise exception 'Billing config not found';
  end if;

  select * into v_wallet from user_wallets uw where uw.user_id = consume_request_credit.user_id for update;
  if not found then
    insert into user_wallets (user_id) values (consume_request_credit.user_id);
    select * into v_wallet from user_wallets uw where uw.user_id = consume_request_credit.user_id for update;
  end if;

  v_this_month := date_trunc('month', now())::date;

  select * into v_usage
  from user_monthly_allowance_usage umu
  where umu.user_id = consume_request_credit.user_id
    and umu.month = v_this_month
  for update;

  if not found then
    insert into user_monthly_allowance_usage (user_id, month) values (consume_request_credit.user_id, v_this_month);
    select * into v_usage
    from user_monthly_allowance_usage
    where user_monthly_allowance_usage.user_id = consume_request_credit.user_id
      and user_monthly_allowance_usage.month = v_this_month
    for update;
  end if;

  if v_config.free_allowance_enabled then
    v_requests_free_remaining := v_config.free_requests_per_month - coalesce(v_usage.requests_used, 0);
    if v_requests_free_remaining > 0 then
      update user_monthly_allowance_usage umu
      set requests_used = requests_used + 1, updated_at = now()
      where umu.user_id = consume_request_credit.user_id and umu.month = v_this_month;

      insert into wallet_ledger (user_id, action, requests_delta, reason)
      values (consume_request_credit.user_id, 'consumption'::ledger_action, -1, 'free_allowance');

      return public.get_wallet_state(consume_request_credit.user_id);
    end if;
  end if;

  if v_wallet.requests_credit > 0 then
    update user_wallets uw
    set requests_credit = requests_credit - 1, updated_at = now()
    where uw.user_id = consume_request_credit.user_id;

    insert into wallet_ledger (user_id, action, requests_delta, reason)
    values (consume_request_credit.user_id, 'consumption'::ledger_action, -1, 'paid_credit');

    return public.get_wallet_state(consume_request_credit.user_id);
  end if;

  raise exception 'Insufficient request credits';
end;
$$;
