# Secrets Management

## Rules
- Never commit real secrets. `.env*` files are git-ignored at any depth; only `.env.example` is tracked.
- The Supabase service-role key is **server-only**. It must never be in a `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` variable or the mobile app (enforced by `.github/scripts/check-service-key-exposure.sh`).
- `EXPO_PUBLIC_*` and `NEXT_PUBLIC_*` values are shipped to clients: only public values (URL, anon key).
- PR CI uses dummy values only (safe for fork PRs).

## Inventory

| Secret | Scope | Used for | Rotation |
|---|---|---|---|
| `SUPABASE_ACCESS_TOKEN` | Environment: staging, production | Supabase CLI deploys (functions, migrations) | Every 90 days or on offboarding |
| `SUPABASE_DB_PASSWORD` | Environment: staging, production | `supabase db push` / link | Every 90 days; reset in Supabase dashboard |
| `SUPABASE_SERVICE_ROLE_KEY` | Environment: staging, production (and hosting runtime env) | web-admin server-side only | On suspected leak; regenerate JWT secret in Supabase |
| `EXPO_TOKEN` | Environment: staging, production | EAS builds/updates | Every 90 days |
| Hosting token (e.g. Vercel) | Environment: production | web-admin deploy | Every 90 days; prefer OIDC if supported |

## GitHub Environments
Create `staging` and `production` (Settings → Environments). For each:
- Store the secrets above as **environment secrets**, not repository secrets.
- `production`: required reviewers, deployment branches limited to `main`.
- Deploy jobs reference the environment (`environment: production`) so secrets are only exposed to protected runs.
- Prefer OIDC (short-lived credentials) over static tokens where the provider supports it.

## Rotation procedure
1. Generate the new value at the provider.
2. Update the environment secret in GitHub (and hosting runtime env).
3. Re-run the latest deploy to verify.
4. Revoke the old value.
5. If a leak is suspected, rotate immediately and review provider audit logs.

## Repository settings (manual, required for acceptance criteria)
- Enable **Secret scanning** and **Push protection** (Settings → Code security).
- Branch protection on `main`: require status checks **Secret Scan / gitleaks**, **CodeQL / analyze**, **Dependency Audit / npm-audit**, **Service Key Guard / check**.
- Code scanning: set merge protection to block on high-severity alerts.
