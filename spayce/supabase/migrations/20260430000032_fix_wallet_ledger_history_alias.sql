-- Fix ambiguous column reference in wallet ledger history function by using table alias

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
    select wl.id, wl.action, wl.spaces_delta, wl.requests_delta, wl.transaction_id, wl.reason, wl.created_at
    from public.wallet_ledger wl
    where wl.user_id = get_wallet_ledger_entries.user_id
    order by wl.created_at desc
    limit greatest(1, least(get_wallet_ledger_entries.max_entries, 100));
end;
$$;