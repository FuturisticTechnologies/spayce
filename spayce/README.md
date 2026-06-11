# Spayce — P2P parcel delivery marketplace (MVP)

Cross-platform mobile app (Expo) with a Supabase backend: senders post parcel requests, travelers post trips, users match and chat.

## Prerequisites

- Node.js 20+ and npm
- [Expo CLI](https://docs.expo.dev/) (`npx expo start` from `mobile/`)
- A [Supabase](https://supabase.com/) project (URL + anon key)

## Quick start

```bash
cd mobile
npm install
copy .env.example .env
```

Edit `mobile/.env`: use your real **Project URL** and **anon public** key from [Supabase Dashboard](https://supabase.com/dashboard) → **Project Settings** → **API**. If the URL still contains `YOUR_PROJECT` or `your_project`, signup will fail with `ERR_NAME_NOT_RESOLVED`.

Restart Expo after changing `.env` (`Ctrl+C`, then `npx expo start`).

```bash
npx expo start
```

## Testing without real emails

**Option A — Dummy mode (no Supabase needed)**  
In `mobile/.env` set:

`EXPO_PUBLIC_USE_MOCK_AUTH=true`

Restart Expo. On **Sign in**, use **Test as sender** or **Test as traveler**. No inbox, no API keys required for auth (Supabase env can stay empty). Use this only for layout and navigation; data APIs will not match a real user id.

**Option B — Anonymous users (real Supabase)**  
Keep mock auth off. In Supabase: **Authentication → Providers → Anonymous** → enable. On **Sign in**, use **Continue anonymously**. A real `auth.users` row and your `profiles` trigger still apply.

**Option C — Fake addresses**  
Turn off **Confirm email** (Auth → Providers → Email) for your dev project, then sign up with any syntactically valid address (for example `sender1@test.local`); no real inbox required unless you enable confirmations again.

## Repo layout

| Path | Purpose |
|------|---------|
| `mobile/` | Expo (React Native) app |
| `mobile/src/services/contracts/` | Backend interfaces (`IAuthService`, `IProfileService`) |
| `mobile/src/services/registry.ts` | Wire implementations (swap here to migrate off Supabase) |
| `mobile/src/services/supabase/` | Current Supabase-only adapters + client |
| `supabase/migrations/` | SQL migrations for Postgres + RLS (includes `spaces`, `requests`, `notifications` for the dashboard) |

## Documentation

Architecture, screens, data models, and phased delivery are summarized in the project root plan (see initial PR / team docs). Types live in `mobile/src/types/`.
