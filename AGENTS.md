# Habit Forge 2027 — Antigravity Agent Boot Context

> **Auto-Boot Notice:** This file lives inside `d:\tracker` (`https://github.com/arpit-m-bangre/habit-forge-2027`). Any fresh Antigravity instance opening this repo reads this file first for 100% context continuity with zero amnesia.

## 1. Project Identity & Live URLs

- **App Name:** Habit Forge 2027 (v6 — Matcha Kyoto Calm Floating Ceramic & Midnight Forest)
- **Live Web & Installable PWA:** `https://arpit-m-bangre.github.io/habit-forge-2027/`
- **GitHub Repository:** `https://github.com/arpit-m-bangre/habit-forge-2027` (`main` = source, `gh-pages` = built `dist/`)
- **Supabase Project ID:** `monvmhzttsetmlgxswin` (`https://monvmhzttsetmlgxswin.supabase.co`, APAC/Mumbai free tier)
- **Supabase SQL Editor:** `https://supabase.com/dashboard/project/monvmhzttsetmlgxswin/sql/new`
- **Primary Devices:** Web Desktop (`1440×900`), Tablet (`768×1024`), and **Xiaomi 11 Lite NE 5G** (`393×873` CSS px, `20:9` AMOLED standalone PWA)
- **Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Dexie 4 (IndexedDB), Zod, Lucide React, `@supabase/supabase-js`, `vite-plugin-pwa`

## 2. Active Sections & Domain Rules

- **Core Study Plan (Unchanged & Isolated):** `Daily 6-Hour Study Plan` (`6.0 hrs/day` total). **`Workday · 3.0h` and `<PresetSwitcher />` were intentionally removed** in v3 (`seeded_v3` archives legacy `preset_wfh_*` rows while keeping all historical logs and custom habits intact).
- **Exact 6 Default Study Habits (`src/domain/presets.ts`):**
  1. `1. SQL + Unix + ELT` — `1.0 hr` (`25-day → 15-day → 7-day` cycle stage tracker)
  2. `2. Python + Pandas` — `1.0 hr` (`25-day → 15-day → 7-day` cycle stage tracker)
  3. `3. Live Class` — `1.0 hr`
  4. `4. Notes + Practice` — `1.5 hrs`
  5. `5. Reading Notes` — `1.0 hr`
  6. `6. SQL 650 Code Bank` — `0.5 hr` (`30 min`)
- **Clean v5 Navigation & Section Isolation (`0` SQL Migration):**
  - **Desktop Left Sidebar + Mobile 5-Tab Bottom Pill Dock (`TopNav.tsx`):** Clean navigation across `Today` • `24 hr` • `2027 Ledger` • `Energy` • `Vault & Habits`.
  - **Pure `Today` Cockpit (`TodayView.tsx`):** Strictly shows the `Daily 6-Hour Study Plan` (`6` study habits) + right column stack (`9`-Character Study Buddy + separate `Focus Timer` + discreet `EnergySideCard`).
  - **Dedicated `24 hr` Tab (`src/components/routine/Routine24hView.tsx`):** Hosts the `15` collapsible `AM/PM` Anti-Fog routine rows (`routine_24h`, `unit: 'done'`) AND the separate `2.5 hr Fiverr Work` (`3`-card numeric track) completely separated from `Today`.
  - **Discreet `Energy` Tab (`src/domain/energy.ts`, `src/components/energy/EnergyView.tsx`, `EnergyVisuals.tsx`, `EnergySideCard.tsx`):** Stored under `hf_settings` key `energy_tracker_v1` with optional 4-digit `SHA-256` PIN lock (also hides numbers discreetly on `EnergySideCard`) + auto-lock on tab hide + `Esc` quick hide, live `Days / Hours / Min / Sec` clean-streak clock, `90s` smooth-paced breath rescue (`4s` in / `6s` out, zero holds), `MilestoneRing`, `CleanHeatmap30d`, `HourlyRiskRadar` (`AM/PM`), `TrendChart14d` (`Avg/Longest Gap`), `Today state` mood pills, `7` milestone fill bars, `5`-section practical guide, and filtered `AM/PM` Activity History.
- **9-Character Study Buddy System (`src/domain/buddies.ts`, `src/components/buddy/StudyBuddyPod.tsx`):**
  - `7` matte ceramic-clay 3D `.webp` Kyoto buddies (`Yuzu` Capybara default, `Mochi` Shiba, `Taro` Cat, `Pipo` Red Panda, `Sora` Fox, `Bibo` Desk Bot, `Kero` Frog — `85.7 KB` total in `public/buddies/`, offline PWA cached) + `2` interactive SVG buddies (`Kavi Sprout` dynamic leaf-blooming forest spirit + classic eye-tracking `Kavi Owl`).
  - Saved in `hf_settings` (`buddy_character_v1`) for instant Supabase Realtime sync across desktop and mobile.
  - Timestamp-persisted Live Focus Timer (`hf2027_focus_timer_v1` in `localStorage`) logging directly to IndexedDB.
  - `14`-day dynamic `DateRibbon`, `2/mo` Grace Shields, `5s` Undo archive toast, `2027 Execution Grid` (`53×7` SVG heatmap with `Jan..Dec` & `Mon/Wed/Fri` labels), Weekday Consistency bars, Habit Breakdown table with section badges (`Study` / `24 hr` / `Fiverr`), and `Zod`-validated JSON/CSV Data Vault.

## 3. Design System (`Matcha Kyoto Calm` & `Midnight Forest`)

- **Tokens:** Single source of truth in `src/styles/tokens.css` (zero hardcoded `#` hex literals allowed in `src/**/*.ts` or `src/**/*.tsx`).
- **Fonts (`index.html` + `src/styles/base.css` with metric-matched fallbacks for zero CLS):**
  - Headings, Hero Numbers, Timers & Dates: `Plus Jakarta Sans` (`500`, `600`, `700`, `800`, `tabular-nums`, zero terminal slashed zeroes)
  - Body & UI Controls: `Inter` (`400`, `500`, `600`, `700`, **body `>= 16px`**)
- **Tactile 3D Clay Widgets (`src/components/ui/ClayWidgets.tsx`):**
  - `StreakCrestWidget` (3D terracotta ribbon flame crest), `ShieldCrestWidget` (3D golden Grace Shield crest), `EnergyOrb3D` (glowing 3D emerald orb), and `ClayNavIcon` (3D clay sidebar icons) — `100%` CSS-variable driven (`0` hardcoded hex).
- **Alive Eye-Blinking Buddies (`src/domain/buddies.ts` + `StudyBuddyPod.tsx`):**
  - Precision-calibrated SVG eyelid/visor blink overlays mapped to each 3D `.webp` character's exact eye coordinates (`Mochi`, `Taro`, `Pipo`, `Sora`, `Bibo`), serene breathing + rising matcha tea steam + focus lamp halo + tap-squish bounce across all `7` 3D clay buddies, plus live eye-tracking & blinking on `Kavi Sprout` and `Kavi Owl`.
- **Dual Palettes (`WCAG 2.2 AA` verified):**
  - **Matcha Kyoto Calm Light Default (`#F7F5EE` warm cream canvas, `#F2EFE6` sidebar, `#FFFFFF` cards):** Sage Matcha `#487958` + Terracotta Amber `#C26530` + Kyoto Gold `#9E6614`.
  - **Kyoto Night Dark (`#111614` warm obsidian canvas, `#1C2420` elevated dark ceramic cards):** Refined Kyoto Sage-Jade `#6BB88B` + Brushed Copper `#E5945C` + Champagne Gold `#E6BC5B` (zero harsh neon glare).
- **Effects & Mobile UX:** Hover lift & ambient glow (`@media (hover: hover)`), mobile tactile press (`active:scale-[0.96]`), gentle 3D buddy breathing & focus ring glow, `prefers-reduced-motion: reduce` support, desktop left sidebar, and balanced **5-tab floating bottom pill dock** (`Today` • `24 hr` • `Ledger` • `Energy` • `Vault`) for Xiaomi 11 Lite NE 5G.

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
   Baseline: `7` test files, `52 / 52` passing Vitest tests (atomic `+`/`-` transactions, LWW sync anti-rollback guard, SVG-locked 3D crests, strict `2027-01-01` calendar floor).
4. **Safe `gh-pages` deploy:** Always delete any stale local `gh-pages` branch before creating a fresh orphan worktree (`dist/*` + `.nojekyll`) — see [docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md](docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md).
5. **Do not push/deploy without explicit user approval.**
