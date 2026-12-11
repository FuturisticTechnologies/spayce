begin;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'u1@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'u2@test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'u3@test.local');
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@test.local', '{"role":"admin"}');

insert into public.user_wallets (user_id) values
  ('00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000a2');
insert into public.billing_admin_actions (admin_user_id, target_user_id, action, spaces_adjust, reason)
values ('00000000-0000-0000-0000-0000000000ad', '00000000-0000-0000-0000-0000000000a1', 'grant', 1, 'seed');

-- Negative-credit constraints
select throws_ok($$update public.user_wallets set spaces_credit = -1 where user_id = '00000000-0000-0000-0000-0000000000a1'$$, '23514', null, 'spaces_credit cannot go negative');
select throws_ok($$update public.user_wallets set requests_credit = -1 where user_id = '00000000-0000-0000-0000-0000000000a1'$$, '23514', null, 'requests_credit cannot go negative');

-- RLS as a regular user
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select is((select count(*)::int from public.user_wallets), 1, 'user sees only own wallet');
select is((select count(*)::int from public.billing_admin_actions), 0, 'user cannot read billing_admin_actions');
select throws_ok($$insert into public.user_wallets (user_id) values ('00000000-0000-0000-0000-0000000000a3')$$, '42501', null, 'user cannot insert wallets');

-- RLS as admin
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);

select is((select count(*)::int from public.billing_admin_actions), 1, 'admin reads billing_admin_actions');
select is((select count(*)::int from public.user_wallets), 2, 'admin reads all wallets');

select * from finish();
rollback;
