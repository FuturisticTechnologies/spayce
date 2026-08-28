-- Grant credits functions for purchases
-- Adds credits to user wallets after successful purchases

-- Grant space credits (for purchases)
-- Returns current wallet state after granting
create or replace function public.grant_space_credits(user_id uuid, amount int)
returns public.wallet_state
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wallet user_wallets;
begin
  -- Get wallet (create if not exists)
  select * into v_wallet from user_wallets uw where uw.user_id = grant_space_credits.user_id for update;
  if not found then
    insert into user_wallets (user_id) values (grant_space_credits.user_id);
    select * into v_wallet from user_wallets uw where uw.user_id = grant_space_credits.user_id for update;
  end if;

  -- Grant credits
  update user_wallets uw
  set spaces_credit = spaces_credit + grant_space_credits.amount, updated_at = now()
  where uw.user_id = grant_space_credits.user_id;

  -- Log to ledger
  insert into wallet_ledger (user_id, action, spaces_delta, reason)
  values (grant_space_credits.user_id, 'purchase'::ledger_action, grant_space_credits.amount, 'in_app_purchase');

  return public.get_wallet_state(grant_space_credits.user_id);
end;
$$;

-- Grant request credits (for purchases)
-- Returns current wallet state after granting
create or replace function public.grant_request_credits(user_id uuid, amount int)
returns public.wallet_state
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wallet user_wallets;
begin
  -- Get wallet (create if not exists)
  select * into v_wallet from user_wallets uw where uw.user_id = grant_request_credits.user_id for update;
  if not found then
    insert into user_wallets (user_id) values (grant_request_credits.user_id);
    select * into v_wallet from user_wallets uw where uw.user_id = grant_request_credits.user_id for update;
  end if;

  -- Grant credits
  update user_wallets uw
  set requests_credit = requests_credit + grant_request_credits.amount, updated_at = now()
  where uw.user_id = grant_request_credits.user_id;

  -- Log to ledger
  insert into wallet_ledger (user_id, action, requests_delta, reason)
  values (grant_request_credits.user_id, 'purchase'::ledger_action, grant_request_credits.amount, 'in_app_purchase');

  return public.get_wallet_state(grant_request_credits.user_id);
end;
$$;