# Phase 1: Billing and Wallet Schema

This migration adds the database schema for the Spayce billing and wallet system.

## Tables Created

- `billing_products`: Product catalog for packs
- `billing_config`: Configuration for free monthly allowances
- `user_wallets`: User credit balances
- `user_monthly_allowance_usage`: Monthly free allowance usage tracking
- `billing_transactions`: Verified purchase transactions
- `wallet_ledger`: Audit trail for wallet changes
- `billing_admin_actions`: Admin adjustments and refunds

## Features

- Row Level Security (RLS) policies for data protection
- Indexes for performance
- Updated_at triggers
- Constraints for data integrity
- Seed data for config and products

## Test Steps

1. **Apply Migration**:
   ```bash
   supabase db reset
   ```
   Or apply the specific migration if using incremental.

2. **Verify Tables Created**:
   - Check Supabase dashboard or run:
   ```sql
   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
   ```
   Should include all new tables.

3. **Verify Seed Data**:
   - `billing_config`: Should have 1 row with free_spaces_per_month=1, free_requests_per_month=5, enabled=true
   - `billing_products`: Should have 4 rows for the packs

4. **Test RLS Policies**:
   - Create a test user (non-admin) and admin user
   - As test user: Should be able to select own wallet/transactions (empty initially)
   - As admin: Should be able to select all wallets/transactions
   - As test user: Should not be able to select admin actions
   - As admin: Should be able to select/insert admin actions

5. **Test Constraints**:
   - Try inserting negative credits in user_wallets (should fail)
   - Try inserting duplicate transaction_id in billing_transactions (should fail if unique, but not enforced yet)

6. **Test Triggers**:
   - Update a record and check updated_at changes

## Next Steps

Proceed to Phase 2: Wallet logic and APIs.