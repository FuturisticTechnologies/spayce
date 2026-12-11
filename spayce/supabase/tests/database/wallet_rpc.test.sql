begin;
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'user@test.local');
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@test.local', '{"role":"admin"}');

-- Free allowance (1 space/month) is consumed first
select lives_ok($$select public.consume_space_credit('00000000-0000-0000-0000-0000000000a1')$$, 'consume free space');
select is((select reason from public.wallet_ledger where user_id = '00000000-0000-0000-0000-0000000000a1' and action = 'consumption'), 'free_allowance', 'free allowance used first');
select throws_ok($$select public.consume_space_credit('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'Insufficient space credits', 'no credits left');

-- Purchased credits
select is((select spaces_credit from public.grant_space_credits('00000000-0000-0000-0000-0000000000a1', 2)), 2, 'grant adds credits');
select lives_ok($$select public.consume_space_credit('00000000-0000-0000-0000-0000000000a1')$$, 'consume paid space');
select is((select count(*)::int from public.wallet_ledger where user_id = '00000000-0000-0000-0000-0000000000a1' and reason = 'paid_credit'), 1, 'paid consumption logged');

-- Admin adjustments
select throws_ok($$select public.admin_adjust_wallet('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', 1, 0, 'x')$$, 'P0001', 'Only admins can adjust wallets', 'non-admin rejected');
select lives_ok($$select public.admin_adjust_wallet('00000000-0000-0000-0000-0000000000ad', '00000000-0000-0000-0000-0000000000a1', 3, 0, 'test')$$, 'admin adjusts wallet');
select is((select count(*)::int from public.billing_admin_actions where target_user_id = '00000000-0000-0000-0000-0000000000a1'), 1, 'admin action logged');

-- Ledger integrity: wallet balance == sum of non-free-allowance ledger deltas
select is(
  (select spaces_credit from public.user_wallets where user_id = '00000000-0000-0000-0000-0000000000a1'),
  (select sum(spaces_delta)::int from public.wallet_ledger where user_id = '00000000-0000-0000-0000-0000000000a1' and reason is distinct from 'free_allowance'),
  'wallet matches ledger'
);

select * from finish();
rollback;
