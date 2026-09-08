# Billing API - Quick Reference

## Endpoints Summary

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/billing/wallet` | Required | Any | Get user's wallet state |
| GET | `/billing/products` | Required | Any | Get product catalog |
| POST | `/admin/billing/adjust` | Required | Admin | Adjust user wallet (grant/revoke) |

## Quick Curl Examples

### Get Wallet
```bash
curl -X GET http://localhost:54321/functions/v1/billing/wallet \
  -H "Authorization: Bearer $TOKEN"
```

### Get Products
```bash
curl -X GET http://localhost:54321/functions/v1/billing/products \
  -H "Authorization: Bearer $TOKEN"
```

### Admin Grant Credits
```bash
curl -X POST http://localhost:54321/functions/v1/admin/billing-adjust \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "target_user_id": "uuid",
    "spaces_adjust": 10,
    "requests_adjust": 5,
    "reason": "Refund"
  }'
```

### Admin Revoke Credits
```bash
curl -X POST http://localhost:54321/functions/v1/admin/billing-adjust \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "target_user_id": "uuid",
    "spaces_adjust": -5,
    "requests_adjust": -2,
    "reason": "Refund reversal"
  }'
```

## Response Format

All endpoints return structured JSON:

### Success (2xx)
```json
{
  "success": true,
  "data": { /* endpoint-specific */ }
}
```

### Error (4xx/5xx)
```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK – Request succeeded |
| 400 | Bad Request – Invalid input |
| 401 | Unauthorized – Missing/invalid token |
| 403 | Forbidden – Insufficient permissions |
| 405 | Method Not Allowed – Wrong HTTP method |
| 500 | Server Error – Backend issue |

## Environment Variables

These are set automatically in Supabase Edge Functions:
- `SUPABASE_URL` – Your Supabase project URL
- `SUPABASE_ANON_KEY` – Public anon key

No additional configuration needed.

## Testing Checklist

- [ ] GET /billing/wallet returns user's wallet
- [ ] GET /billing/products returns 4 products
- [ ] POST /admin/billing/adjust requires admin role
- [ ] POST /admin/billing/adjust validates input (non-empty reason, at least one adjust)
- [ ] Non-admin user gets 403 on POST /admin/billing/adjust
- [ ] Invalid token gets 401
- [ ] Admin can grant credits
- [ ] Admin can revoke credits
- [ ] Wallet audit trail (wallet_ledger) is created
- [ ] Admin actions audit trail (billing_admin_actions) is created
