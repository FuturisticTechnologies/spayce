-- Wallet ledger history retrieval function
-- Returns the most recent wallet ledger entries for a user, with configurable limit.

create or replace function public.get_wallet_ledger_entries(user_id uuid, max_entries int default 10)
returns table (
  id uuid,
  action public.ledger_action,
  spaces_delta int,
  requests_delta int,
  transaction_id uuid,
  reason text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
    select id, action, spaces_delta, requests_delta, transaction_id, reason, created_at
    from public.wallet_ledger
    where wallet_ledger.user_id = get_wallet_ledger_entries.user_id
    order by created_at desc
    limit greatest(1, least(get_wallet_ledger_entries.max_entries, 100));
end;
$$;
