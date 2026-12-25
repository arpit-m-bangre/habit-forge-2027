# Supabase & GitHub Pages Deployment Runbook

## 1. Supabase Project Info (Public Metadata Only)

- **Project Name:** `habit-forge-2027`
- **Project URL:** `https://monvmhzttsetmlgxswin.supabase.co`
- **Region:** Asia-Pacific (APAC / Mumbai) — Free Tier
- **Auth Mode:** Email + Password (and optional Magic Link)
- **Security Rule:** ONLY use the **Publishable / anon key** (`sb_publishable_...`) in the browser alongside Row Level Security (`auth.uid() = user_id`). **NEVER** paste or commit `sb_secret_*` / `service_role` keys or database passwords.

## 2. One-Time Database & Realtime Setup

Run [supabase/schema.sql](../supabase/schema.sql) once in the [Supabase SQL Editor](https://supabase.com/dashboard/project/monvmhzttsetmlgxswin/sql/new). It creates:

- `public.hf_habits` (PK `(user_id, id)`)
- `public.hf_daily_logs` (PK `(user_id, id)`)
- `public.hf_freezes` (PK `(user_id, date_key)`)
- `public.hf_settings` (PK `(user_id, key)`)
- Indexes on `(user_id, date_key)` and `(user_id, sort_order)`
- Row Level Security policies (`auth.uid() = user_id`) on all 4 tables
- Idempotent `supabase_realtime` publication enrollment for all 4 tables (`do $$ ... end $$;`)

Expected SQL result: `Success. No rows returned`.

## 3. Local `.env.local` Setup (Gitignored)

`.gitignore` ignores `*.local`. Create `d:\tracker\.env.local` locally (never commit it):

```env
VITE_SUPABASE_URL=https://monvmhzttsetmlgxswin.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_YOUR_PUBLIC_KEY
```

When present during `npm run build`, Vite embeds those public browser values directly into `dist/`, so opening the live URL on any new phone or laptop skips manual key entry.

If `.env.local` is absent, users can paste Project URL + Publishable Key directly in **Vault & Habits → Cloud Sync** (`localStorage` key `hf2027_supabase_config`).

## 4. Safe Verification & Clean `gh-pages` Deploy (Windows PowerShell 5.1)

Note: The local GitHub PAT lacks `workflow` scope, so deploy `dist/` directly to the `gh-pages` branch instead of pushing `.github/workflows/deploy.yml`.

```powershell
# 1. Verify code quality & build dist/
Push-Location d:\tracker
npx tsc --noEmit
npm run lint
npm test -- --run
npm run build
Pop-Location

# 2. Push main
git -C d:\tracker push origin main

# 3. Clean orphan gh-pages deploy (prevents stale branch trap)
$tmp = Join-Path $env:TEMP 'hf2027-ghpages-deploy'
if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
git -C d:\tracker worktree prune
git -C d:\tracker branch -D gh-pages 2>$null
git -C d:\tracker worktree add --detach $tmp
Push-Location $tmp
git checkout --orphan gh-pages
Get-ChildItem -Force | Where-Object { $_.Name -ne '.git' } | Remove-Item -Recurse -Force
Copy-Item -Path 'd:\tracker\dist\*' -Destination $tmp -Recurse -Force
New-Item -ItemType File -Path (Join-Path $tmp '.nojekyll') -Force | Out-Null
git add -A
git commit -m "Deploy Habit Forge 2027"
git push origin gh-pages --force
Pop-Location
git -C d:\tracker worktree remove --force $tmp
```

Give GitHub Pages `~60 seconds` to propagate edge caches after pushing, then hard-refresh (`Ctrl + Shift + R`).

## 5. Quick Troubleshooting

- **"Create Account" button looks disabled:** Email and Password (`6+` chars) boxes are still showing empty placeholders — type real values to enable.
- **"For security purposes, you can only request this after 56 seconds":** Normal Supabase rate-limit after double-clicking `Create Account`. Check email inbox for confirmation, wait `60s` if needed, then click **Sign In**.
- **Phone not showing latest deploy:** Close the installed PWA completely and reopen twice (Workbox `skipWaiting` activates the fresh SW), or clear site cache in Chrome.
- **Realtime not firing instantly:** Confirm all 4 `hf_*` tables appear in `pg_publication_tables` for `pubname = 'supabase_realtime'`; `60s` fallback sync still protects data regardless.
