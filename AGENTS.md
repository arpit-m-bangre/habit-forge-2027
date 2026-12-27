# Habit Forge 2027 — Antigravity Agent Boot Context

> **Auto-Boot Notice:** This file lives inside `d:\tracker` (`https://github.com/arpit-m-bangre/habit-forge-2027`). Any fresh Antigravity instance opening this repo reads this file first for 100% context continuity with zero amnesia.

## 1. Project Identity & Live URLs

- **App Name:** Habit Forge 2027 (v4 — Obsidian Calm & Ember Glow)
- **Live Web & Installable PWA:** `https://arpit-m-bangre.github.io/habit-forge-2027/`
- **GitHub Repository:** `https://github.com/arpit-m-bangre/habit-forge-2027` (`main` = source, `gh-pages` = built `dist/`)
- **Supabase Project ID:** `monvmhzttsetmlgxswin` (`https://monvmhzttsetmlgxswin.supabase.co`, APAC/Mumbai free tier)
- **Supabase SQL Editor:** `https://supabase.com/dashboard/project/monvmhzttsetmlgxswin/sql/new`
- **Primary Devices:** Web Desktop (`1440×900`), Tablet (`768×1024`), and **Xiaomi 11 Lite NE 5G** (`393×873` CSS px, `20:9` AMOLED standalone PWA)
- **Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Dexie 4 (IndexedDB), Zod, Lucide React, `@supabase/supabase-js`, `vite-plugin-pwa`

## 2. Active Sections & Domain Rules

- **Core Study Plan (Unchanged & Isolated):** `Daily 6-Hour Study Plan` (`6.0 hrs/day` total). **`Workday · 3.0h` and `<PresetSwitcher />` were intentionally removed** in v3 (`seeded_v3` archives legacy `preset_wfh_*` rows while keeping all historical logs and custom habits intact).
- **Exact 6 Default Study Habits (`src/domain/presets.ts`):**
  1. `1. SQL + Unix + ELT` — `1.0 hr` (`30-day → 15-day → 7-day` cycle stage tracker)
  2. `2. Python + Pandas` — `1.0 hr` (`30-day → 15-day → 7-day` cycle stage tracker)
  3. `3. Live Class` — `1.0 hr`
  4. `4. Notes + Practice` — `1.5 hrs`
  5. `5. Reading Notes` — `1.0 hr`
  6. `6. SQL 650 Code Bank` — `0.5 hr` (`30 min`)
- **Additional Non-Destructive v4 Sections (`seeded_v4` — Zero SQL Migration):**
  - **`24 hr` (`src/components/today/Routine24hSection.tsx`):** `15` collapsible `AM/PM` check-off routine rows (`routine_24h`, `unit: 'done'`) keeping `Study hours` isolated at `0.0 / 6.0 hrs`.
  - **`2.5 hr Fiverr Work`:** Separate collapsible `3`-card numeric track (`fiverr_2_5h`: `1.5 + 0.5 + 0.5 = 2.5 hrs`) reusing `NumericHabitCard` with full Focus Timer and streak support.
  - **Discreet `Energy` Tab (`src/domain/energy.ts`, `src/components/energy/EnergyView.tsx`, `EnergyVisuals.tsx`):** Stored under `hf_settings` key `energy_tracker_v1` with optional 4-digit `SHA-256` PIN lock + auto-lock on tab hide + `Esc` quick hide, live `Days / Hours / Min / Sec` clean-streak clock, `90s` smooth-paced breath rescue (`4s` in / `6s` out, zero holds), `MilestoneRing`, `CleanHeatmap30d`, `HourlyRiskRadar` (`AM/PM`), `TrendChart14d` (`Avg/Longest Gap`), `Today state` mood pills, `7` milestone fill bars, `5`-section practical guide, and filtered `AM/PM` Activity History.
- **Core Features Preserved:**
  - `"Kavi"` interactive SVG study buddy (`src/components/buddy/StudyBuddyPod.tsx`, `src/domain/buddyFsm.ts`, 7-state FSM + `atan2` eye-tracking).
  - Timestamp-persisted Live Focus Timer (`hf2027_focus_timer_v1` in `localStorage`) logging directly to IndexedDB.
  - `14`-day dynamic `DateRibbon`, `2/mo` Grace Shields, `5s` Undo archive toast, `2027 Execution Grid` (`53×7` SVG heatmap with `Jan..Dec` & `Mon/Wed/Fri` labels), Weekday Consistency bars, Habit Breakdown table with section badges (`Study` / `24 hr` / `Fiverr`), and `Zod`-validated JSON/CSV Data Vault.

## 3. Design System (`Obsidian Calm & Ember Glow`)

- **Tokens:** Single source of truth in `src/styles/tokens.css` (zero hardcoded `#` hex literals allowed in `src/**/*.ts` or `src/**/*.tsx`).
- **Fonts (`index.html` + `src/styles/base.css` with metric-matched fallbacks for zero CLS):**
  - Headings & Hero Numbers: `Outfit` (`500`, `600`, `700`)
  - Body & UI Controls: `DM Sans` (`400`, `500`, `600`, `700`, **body `>= 16px`**)
  - Timers, Streaks & Counters: `JetBrains Mono` (`500`, `600`, `tabular-nums`)
- **Dual Palettes (`WCAG 2.2 AA` verified `4.90:1` to `17.98:1`):**
  - **AMOLED Dark (`#080E0D` canvas, `#111918` surface):** Emerald-Mint completion `#34D399` + Ember-Amber focus/streak `#FF8A4C` + Gold shield `#FBBF24`.
  - **Warm Alabaster Light (`#F6F4EF` canvas, `#FFFFFF` surface):** Emerald `#0F7657` + Ember `#C2410C` + Shield `#9A550C`.
- **Effects & Mobile UX:** Hover lift & ambient glow (`@media (hover: hover)`), mobile tactile press (`active:scale-[0.96]`), completion pop pulse, radial hero spotlight, `prefers-reduced-motion: reduce` support, and a balanced **floating bottom pill dock** (`Today` • `Ledger` • `+` • `Energy` • `Vault`) for thumb-zone navigation on Xiaomi 11 Lite NE 5G.

## 4. Local-First + Supabase Realtime Sync

- **Primary Storage:** Browser IndexedDB `habit_forge_2027_db` via Dexie 4 (instant `< 5ms`, works fully offline).
- **Cloud Backend (`src/lib/supabaseSync.ts`, `src/context/SyncProvider.tsx`, `supabase/schema.sql`):**
  - 4 Postgres tables: `hf_habits`, `hf_daily_logs`, `hf_freezes`, `hf_settings`.
  - Row Level Security (`auth.uid() = user_id`) enabled on every table.
  - **Sync Speed:** `EDIT_DEBOUNCE_MS = 400`, `REALTIME_PULL_DEBOUNCE_MS = 300`, `AUTO_SYNC_INTERVAL_MS = 60_000` (safety fallback + pauses when hidden), plus immediate pull on `online` and `visibilitychange`.
  - **Merge Strategy:** Pure deterministic Last-Write-Wins (`mergeByUpdatedAt`) + soft deletes (`deleted_at`).
  - **Live Status Pill:** Always visible in `TopNav.tsx` (`Synced` / `Syncing` / `Offline` / `Retry`), clickable for instant sync.
  - **Realtime Broadcast:** All 4 tables added to `supabase_realtime` publication (idempotent `do $$ ... end $$;` block at bottom of `supabase/schema.sql`).
- **Config Loading:** Reads `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` from `.env.local` (gitignored via `*.local`) OR runtime `localStorage` (`hf2027_supabase_config`).

## 5. Deep-Dive Docs in This Repo

- Full history, architecture choices & bug fixes: [docs/PROJECT_HISTORY_AND_DECISIONS.md](docs/PROJECT_HISTORY_AND_DECISIONS.md)
- Supabase setup, `.env.local` & `gh-pages` deploy runbook: [docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md](docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md)
- Public user guide: [README.md](README.md)

## 6. Hard Safety & Verification Rules for Future Agents

1. **NEVER commit secrets:** Never commit `.env.local`, database passwords, user login passwords, or `sb_secret_*` / `service_role` keys. Only the public `sb_publishable_*` / `anon` key belongs in browser code with RLS enabled.
2. **Preserve OPSEC:** This is a **public GitHub repository**. Never write private personal, family, employer, salary, or mentor names into any file here.
3. **Always verify before deploy:**
   ```bash
   npx tsc --noEmit
   npm run lint
   npm test -- --run
   npm run build
   ```
   Baseline: `6` test files, `46 / 46` passing Vitest tests.
4. **Safe `gh-pages` deploy:** Always delete any stale local `gh-pages` branch before creating a fresh orphan worktree (`dist/*` + `.nojekyll`) — see [docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md](docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md).
5. **Do not push/deploy without explicit user approval.**
