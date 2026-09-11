# Billing API - Test Guide

## Overview

This guide provides instructions and curl examples for testing the Billing API Edge Functions.

### Endpoints

- `GET /billing/wallet` – Get user's current wallet state
- `GET /billing/products` – Get available billing products
- `POST /admin/billing/adjust` – Admin endpoint to adjust user wallet (grant/revoke credits)

## Prerequisites

1. Supabase project running locally or deployed
2. Users created in auth system with profiles
3. At least one admin user (profile.role = 'admin')
4. Auth tokens for testing

## Setup Test Users

Before testing, create test users via Supabase auth or use existing ones.

**For local testing**, you can create users via Supabase dashboard or use the Supabase CLI:

```bash
# Create a regular user (via Supabase dashboard)
# Email: user@test.com, Password: TestPass123!

# Create an admin user (via Supabase dashboard)
# Email: admin@test.com, Password: TestPass123!
# Then update the profile: UPDATE profiles SET role = 'admin' WHERE id = <admin_id>
```

## Getting Auth Tokens

### Via Supabase Client (TypeScript/JavaScript)

```javascript
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const { data, error } = await supabase.auth.signInWithPassword({
  email: "user@test.com",
  password: "TestPass123!",
});

const token = data.session.access_token; // Use this in Authorization header
```

### Via Supabase Dashboard

1. Go to Auth > Users
2. Select a user
3. Click "Copy User ID" – can use in URLs if needed

For quick testing, you can generate a test JWT manually using online tools (jwt.io), but it's safer to use the client library or dashboard.

## Test: GET /billing/wallet

Retrieve the authenticated user's wallet state.

**Request:**

```bash
curl -X GET http://localhost:54321/functions/v1/billing/wallet \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "Content-Type: application/json"
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "spaces_credit": 2,
    "requests_credit": 7,
    "spaces_free_remaining": 1,
    "requests_free_remaining": 3,
    "free_allowance_enabled": true
  }
}
```

**Error Response (401):**

```json
{
  "success": false,
  "error": "Unauthorized: invalid token"
}
```

## Test: GET /billing/products

Retrieve the product catalog.

**Request:**

```bash
curl -X GET http://localhost:54321/functions/v1/billing/products \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "Content-Type: application/json"
```

**Success Response (200):**

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid-1",
      "pack_type": "space",
      "quantity": 1,
      "apple_product_id": "space_pack_1_apple",
      "google_product_id": "space_pack_1_google",
      "created_at": "2026-04-24T00:00:00Z",
      "updated_at": "2026-04-24T00:00:00Z"
    },
    {
      "id": "uuid-2",
      "pack_type": "space",
      "quantity": 5,
      "apple_product_id": "space_pack_5_apple",
      "google_product_id": "space_pack_5_google",
      "created_at": "2026-04-24T00:00:00Z",
      "updated_at": "2026-04-24T00:00:00Z"
    },
    {
      "id": "uuid-3",
      "pack_type": "request",
      "quantity": 5,
      "apple_product_id": "request_pack_5_apple",
      "google_product_id": "request_pack_5_google",
      "created_at": "2026-04-24T00:00:00Z",
      "updated_at": "2026-04-24T00:00:00Z"
    },
    {
      "id": "uuid-4",
      "pack_type": "request",
      "quantity": 10,
      "apple_product_id": "request_pack_10_apple",
      "google_product_id": "request_pack_10_google",
      "created_at": "2026-04-24T00:00:00Z",
      "updated_at": "2026-04-24T00:00:00Z"
    }
  ]
}
```

## Test: POST /admin/billing/adjust

Admin endpoint to grant or revoke credits. **Requires admin role.**

**Request:**

```bash
curl -X POST http://localhost:54321/functions/v1/admin/billing-adjust \
  -H "Authorization: Bearer ADMIN_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "target_user_id": "TARGET_USER_ID_UUID",
    "spaces_adjust": 10,
    "requests_adjust": 5,
    "reason": "Refund for issue #123"
  }'
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "adjusted": true
  }
}
```

**Error Response (403) – Not Admin:**

```json
{
  "success": false,
  "error": "Forbidden: only admins can adjust wallets"
}
```

**Error Response (400) – Invalid Input:**

```json
{
  "success": false,
  "error": "reason is required and must be a non-empty string"
}
```

## Full Test Script (Bash)

Save as `test_billing_api.sh`:

```bash
#!/bin/bash

# Configuration
BASE_URL="http://localhost:54321/functions/v1"
USER_TOKEN="YOUR_USER_AUTH_TOKEN"
ADMIN_TOKEN="YOUR_ADMIN_AUTH_TOKEN"
TARGET_USER_ID="UUID_OF_TARGET_USER"

echo "=== Testing Billing API ==="

# Test 1: Get wallet
echo -e "\n1. GET /billing/wallet"
curl -X GET "$BASE_URL/billing/wallet" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" | jq .

# Test 2: Get products
echo -e "\n2. GET /billing/products"
curl -X GET "$BASE_URL/billing/products" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" | jq .

# Test 3: Admin adjust wallet (grant)
echo -e "\n3. POST /admin/billing-adjust (grant)"
curl -X POST "$BASE_URL/admin/billing-adjust" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"target_user_id\": \"$TARGET_USER_ID\",
    \"spaces_adjust\": 5,
    \"requests_adjust\": 10,
    \"reason\": \"Test grant\"
  }" | jq .

# Test 4: Admin adjust wallet (revoke)
echo -e "\n4. POST /admin/billing-adjust (revoke)"
curl -X POST "$BASE_URL/admin/billing-adjust" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"target_user_id\": \"$TARGET_USER_ID\",
    \"spaces_adjust\": -2,
    \"requests_adjust\": -3,
    \"reason\": \"Test revoke\"
  }" | jq .

# Test 5: Non-admin tries to adjust (should fail)
echo -e "\n5. POST /admin/billing-adjust (non-admin, should fail)"
curl -X POST "$BASE_URL/admin/billing-adjust" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"target_user_id\": \"$TARGET_USER_ID\",
    \"spaces_adjust\": 5,
    \"requests_adjust\": 0,
    \"reason\": \"This should fail\"
  }" | jq .

echo -e "\n=== Tests Complete ==="
```

Run it:

```bash
chmod +x test_billing_api.sh
./test_billing_api.sh
```

## Test: Wallet Consumption

Once consumption functions are integrated into the app, you can test:

1. Call `/billing/wallet` to see initial state
2. User creates a space → app calls `consume_space_credit()` RPC
3. Call `/billing/wallet` again → see spaces_credit or spaces_free_remaining decreased
4. Admin adjusts via `/admin/billing/adjust`
5. Call `/billing/wallet` → see new balance

## Local Development

### Deploy Edge Functions

```bash
cd supabase/functions
supabase functions deploy billing/wallet
supabase functions deploy billing/products
supabase functions deploy admin/billing-adjust
```

### View Logs

```bash
supabase functions list
supabase functions download billing/wallet
# Check logs in Supabase dashboard under Functions > Logs
```

## Integration in Mobile App

In `mobile/src/services/supabase/supabaseBillingService.ts`:

```typescript
import { supabase } from './supabaseClient';

export async function getWallet() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const { data, error } = await supabase.functions.invoke('billing/wallet', {
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (error) throw error;
  return data;
}

export async function getProducts() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const { data, error } = await supabase.functions.invoke('billing/products', {
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (error) throw error;
  return data;
}
```

## Common Issues

| Issue | Solution |
|-------|----------|
| 401 Unauthorized | Check token is valid and not expired. Regenerate if needed. |
| 403 Forbidden | Verify admin user has role='admin' in profiles table. |
| 400 Bad Request | Check JSON format, required fields, and field types. |
| 500 Server Error | Check Edge Function logs in Supabase dashboard. |
| CORS Error | Ensure Supabase project allows your domain. |

## Next Steps

- Integrate Apple verification (Phase 4)
- Integrate Google Play verification (Phase 5)
- Build mobile UI for wallet and shop
- Set up webhook for purchase notifications
