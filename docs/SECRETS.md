# Secrets Management

## Rules
- Never commit real secrets. `.env*` files are git-ignored at any depth; only `.env.example` is tracked.
- The Supabase service-role key is **server-only**. It must never be in a `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` variable or the mobile app (enforced by `.github/scripts/check-service-key-exposure.sh`).
- `EXPO_PUBLIC_*` and `NEXT_PUBLIC_*` values are shipped to clients: only public values (URL, anon key).
- PR CI uses dummy values only (safe for fork PRs).

## Inventory

| Secret | Scope | Used for | Rotation |
|---|---|---|---|
| `SUPABASE_ACCESS_TOKEN` | GitHub environment secret: staging, production | Supabase CLI deploys (`deploy-supabase.yml`) | Every 90 days or on offboarding |
| `SUPABASE_DB_PASSWORD` | GitHub environment secret: staging, production | `supabase link` / `db push` | Every 90 days; reset in Supabase dashboard |
| `EXPO_TOKEN` | GitHub environment secret: staging, production | EAS updates (`deploy-mobile.yml`) | Every 90 days |
| Hosting token (e.g. Vercel) | GitHub environment secret: production | web-admin deploy | Every 90 days; use OIDC if supported |
| `SUPABASE_SERVICE_ROLE_KEY` | **Hosting runtime env only (never GitHub)** | web-admin server-side only | On suspected leak; regenerate JWT secret in Supabase |

Non-secret environment **variables** (per environment): `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`.

The service-role key is **not** stored in GitHub at all, so no CI job (trusted or untrusted) can read it. `service-key-guard` fails the build if any workflow references a `secrets.*SERVICE_ROLE*` value.

## GitHub Environments
`staging` and `production` are created with `.github/scripts/setup-github-environments.sh` (repo admin + `gh` CLI):

```
REVIEWER_IDS="<github-user-id>,<github-user-id>" bash .github/scripts/setup-github-environments.sh <owner>/spayce
gh secret set SUPABASE_ACCESS_TOKEN --env staging --repo <owner>/spayce   # repeat per secret/environment
gh variable set SUPABASE_PROJECT_REF --env staging --repo <owner>/spayce
```

- `staging`: deployment branches limited to `main`; no approval.
- `production`: **required reviewers** (self-approval disabled), deployment branches limited to `main`.
- Secrets are **environment secrets**, not repository secrets. Deploy jobs set `environment:` so secrets only reach jobs that passed the environment's protection rules.
- Deploy workflows run only on `push` to `main` / `workflow_dispatch`, never on `pull_request`, so untrusted (fork/PR) code never receives environment secrets. PR CI uses dummy values only.

## OIDC / short-lived credentials
- Preferred wherever the target supports it: add `permissions: id-token: write` to the deploy job and exchange the GitHub OIDC token for cloud credentials (e.g. `aws-actions/configure-aws-credentials`, `google-github-actions/auth`), trusting only `repo:<owner>/spayce:environment:production|staging` in the provider's trust policy.
- Current targets: Supabase CLI and EAS do not support OIDC, so they use static tokens scoped to the environment with a 90-day rotation. Revisit if the providers add OIDC; the hosting provider should use OIDC when available (replace the hosting token and remove it from the inventory).

## Rotation procedure
1. Generate the new value at the provider.
2. Update the environment secret in GitHub: `gh secret set <NAME> --env <env>` (service-role key: hosting runtime env only).
3. Re-run the latest deploy to verify.
4. Revoke the old value.
5. If a leak is suspected, rotate immediately and review provider audit logs.

## Repository settings (manual, required for acceptance criteria)
- Enable **Secret scanning** and **Push protection** (Settings → Code security).
- Branch protection on `main`: require status checks **Secret Scan / gitleaks**, **CodeQL / analyze**, **Dependency Audit / npm-audit**, **Service Key Guard / check**.
- Code scanning: set merge protection to block on high-severity alerts.
