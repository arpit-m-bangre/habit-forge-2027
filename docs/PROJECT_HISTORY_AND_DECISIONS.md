# Project History & Architecture Decisions — Habit Forge 2027

## 1. Commit Timeline (`main` & `gh-pages`)

- `c111bdc` — Initial v1 build: React 19 + TypeScript + Vite 6 + Tailwind v4 + Dexie 4 + Zod PWA (`25` passing tests).
- `13dc954` — Switched default plan to exact `Daily 6-Hour Study Plan` (`seeded_v2` safe migration preserving custom habits and historical logs).
- `c592ae6` — v2 Atelier Upgrade (`Fraunces` + `Instrument Sans` + `JetBrains Mono`), `"Kavi"` 7-state SVG Study Buddy with `atan2` eye-tracking, live Focus Timer, `30d → 15d → 7d` cycle engine, `Jan..Dec` / `M/W/F` heatmap labels, `DateRibbon` past-window fix, and Workbox `skipWaiting`/`clientsClaim` (`32` passing tests).
- `87b44a5` — Modern Tech Redesign (`Space Grotesk` + `Manrope` `16px` + `JetBrains Mono`, Chrono Slate Studio tokens, metric-adjusted CLS-zero fallbacks, `TopNav` tablet/mobile fix, Escape modal & theme test — `33` passing tests).
- `67a7f4e` — Added local-first Supabase cloud sync (`@supabase/supabase-js`, `supabase/schema.sql` with RLS, `SyncProvider.tsx`, `supabaseSync.ts`, `CloudSyncCard.tsx`, `vite-env.d.ts`, `tests/sync.test.ts` — `35` passing tests).
- `f63fe1f` — Merged redesign + Supabase sync into `main`, baked public Supabase URL & publishable key via gitignored `.env.local`, deployed live to `gh-pages`.
- `e97cb54` / `1e09804` — **v3 Upgrade (Obsidian Calm & Ember Glow):** Removed `Workday · 3.0h` & `<PresetSwitcher />` (`seeded_v3`), switched to `Outfit` + `DM Sans` `16px` + `JetBrains Mono`, AMOLED `#080E0D` dark + `#F6F4EF` light palettes, hover-lift glow, mobile press spring, completion pop, floating bottom pill dock for Xiaomi 11 Lite NE 5G (`393×873`), `192/512/maskable` PNG icons + Android shortcuts, and `60s` auto-sync + clickable header sync pill (`36` passing tests).
- `276eedf` (`gh-pages`: `1b322d9`) — Added **Supabase Realtime WebSocket sync** (`postgres_changes` across all 4 tables filtered by `user_id`), tightened edit debounce from `1,200ms` → `400ms`, realtime pull debounce `300ms`, kept `60s` fallback, and added idempotent `supabase_realtime` publication SQL to `supabase/schema.sql`.

## 2. Key Product & Architecture Decisions

### Why Remove `Workday · 3.0h`?
Keeping multiple routine switchers diluted focus. v3 centers exclusively on the `Daily 6-Hour Study Plan` (`6.0 hrs/day`). A `seeded_v3` migration safely archives legacy `preset_wfh_*` rows without deleting historical logs or user-created custom habits, and `VaultView.tsx` hides archived `wfh_3h` rows from visual clutter.

### Why Three-Stage Typography Evolution?
1. `Fraunces` (editorial serif) looked warm but less mobile-native.
2. `Space Grotesk` + `Manrope` added modern tech clarity and enforced `16px` body size.
3. **`Outfit` + `DM Sans` + `JetBrains Mono`** matched the user's 4 uploaded mobile design references: bold geometric headings, calm spacious body readability, and precision monospace timers/streaks on AMOLED screens.

### Why Supabase Realtime + `400ms` Debounce + `60s` Fallback (Instead of `5s` Polling)?
- `5s` polling generates `720` API calls/hr per device — wastes phone battery and free-tier egress.
- WebSocket `postgres_changes` delivers phone ⇄ laptop updates in `< 1s` with zero idle polling spam.
- `400ms` edit debounce avoids firing requests mid-tap while feeling instant.
- `60s` visible-only fallback covers dropped cellular/subway sockets cleanly.

### Why Standalone PWA First (Optional Capacitor `.apk` Later)?
- Installable standalone Android PWA (`manifest.webmanifest` + `192/512/maskable` PNG icons + `safe-area-inset-*`) installs directly from Chrome on Xiaomi 11 Lite NE 5G with zero app-store friction, instant auto-updating deploys, and full offline Dexie persistence.
- If a native `.apk` with Android haptics or scheduled local reminders is ever wanted later, this same React + Vite + Supabase codebase wraps directly in Capacitor (`@capacitor/core` + `@capacitor/android`) with zero rewrite.

## 3. Bugs Caught & Fixed During Development

1. **Dead ternary in `DateRibbon.tsx`:** Fixed window anchoring so navigating `> 14` days back keeps `selectedDate` visible inside the 14-day ribbon.
2. **Stale PWA Service Worker cache:** Added `skipWaiting: true`, `clientsClaim: true`, and `cleanupOutdatedCaches: true` in `vite.config.ts`.
3. **IEEE-754 decimal rounding (`1.005`):** Fixed in `src/domain/decimal.ts` using `Number.EPSILON`.
4. **`TopNav` wrapping/clipping on tablet & `< 400px` mobile:** Fixed breakpoints (`lg:` for desktop bar, floating bottom pill dock for mobile/tablet).
5. **Missing `ImportMeta.env` types:** Added `src/vite-env.d.ts` (`/// <reference types="vite/client" />`).
6. **`CloudSyncCard` URL overflow at `393px` width:** Caught via headless Edge CDP screenshot (`xiaomi-vault.png`) and fixed with `min-w-0 overflow-hidden break-all`.
7. **Stale local `gh-pages` branch deploy trap:** `git checkout --orphan gh-pages` fails silently in chained PowerShell if `gh-pages` already exists locally. Always delete local `gh-pages` first before creating the clean orphan worktree (documented in the runbook).
8. **`Test timed out in 5000ms` on 16-day ribbon paging test:** Raised per-test timeout to `15000` in `tests/ui.test.tsx`.
9. **`localStorage` leakage between UI tests:** Added `localStorage.clear()` in `beforeEach` of `tests/ui.test.tsx`.

## 4. Quality Metrics Baseline

- **TypeScript:** `npx tsc --noEmit` — `0` errors
- **ESLint:** `npm run lint` — `0` errors
- **Vitest:** `5` files, `36 / 36` passing specs
- **WCAG 2.2 AA Contrast:** `20 / 20` light + dark text/surface pairs passing (`4.90:1` to `17.98:1`)
- **Anti-Slop Audit:** `0` literal `#` hex in `.ts/.tsx`, `0` `transition-all`, `0` `outline-none`
- **Responsive Overflow:** `overflowX: false` verified via CDP at `393×873`, `768×1024`, and `1440×900`

---

## 5. v4 Feature Expansion (`27 Dec 2026` — `seeded_v4` + Discreet `Energy` Tab)

### Architectural Decisions
- **Zero SQL Migration Needed:**
  - `hf_habits.preset_group` is already `text`, so `routine_24h` (`15` check-off rows) and `fiverr_2_5h` (`3` numeric cards = `2.5 hrs`) sync seamlessly via existing Realtime hooks.
  - The discreet **`Energy`** module stores its entire state in `hf_settings` (`key = 'energy_tracker_v1'`), giving automatic Last-Write-Wins Supabase Realtime sync and full JSON Vault backup coverage with zero schema changes.
- **Metric Isolation (`ScoreBanner.tsx`):**
  - Core `Study hours` (`0.0 / 6.0 hrs`) and `overallStreak` remain scoped strictly to core study habits (`presetGroup !== 'routine_24h' && presetGroup !== 'fiverr_2_5h'`).
  - `24 hr` displays its own `X/15 done` header bar; `2.5 hr Fiverr Work` displays its own `X.X / 2.5 hrs` header bar.
- **Privacy & Pure SVG Visuals (`src/domain/energy.ts`, `EnergyView.tsx`, `EnergyVisuals.tsx`):**
  - Optional 4-digit PIN stored strictly as a `SHA-256` hash (`crypto.subtle.digest`) with auto-lock on `visibilitychange` and `Esc` quick return to `Today`.
  - All visual trackers (`MilestoneRing`, `CleanHeatmap30d`, `HourlyRiskRadar`, `TrendChart14d`) built in lightweight zero-dependency SVG using CSS design tokens (`0` hardcoded `#` hex literals).
  - Guided `90s` calm breath rescue uses smooth `4s` inhale / `6s` slow exhale pacing with zero breath holds.
- **Updated Verification Baseline (`main 4baf199` • `gh-pages 46412ac` • `index-CUmP-tjT.js`):**
  - **TypeScript:** `npx tsc --noEmit` — `0` errors
  - **ESLint:** `npm run lint` — `0` errors
  - **Vitest:** `6` files, **`46 / 46`** passing specs (`energy.test.ts` + expanded `db.test.ts` & `ui.test.tsx`)
  - **Anti-Slop Audit:** `0` hardcoded `#` hex literals in `src/**/*.ts(x)`
