# Habit Forge 2027

Offline-first, cloud-synced daily execution tracker and 365-day habit ledger built with React 19, TypeScript, Tailwind CSS v4, Dexie 4 (IndexedDB), Zod, and Supabase Realtime.

**Live App:** [https://arpit-m-bangre.github.io/habit-forge-2027/](https://arpit-m-bangre.github.io/habit-forge-2027/)

## Key Features

- **Focused Daily 6-Hour Study Plan:** Single uncluttered workflow covering `1. SQL + Unix + ELT` (`1h`), `2. Python + Pandas` (`1h`), `3. Live Class` (`1h`), `4. Notes + Practice` (`1.5h`), `5. Reading Notes` (`1h`), and `6. SQL 650 Code Bank` (`30 min`) with live `30d → 15d → 7d` cycle stage tracking.
- **Obsidian Calm & Ember Glow UI:** AMOLED-first dark theme (`#080E0D`) and warm alabaster light theme (`#F6F4EF`) pairing `Outfit`, `DM Sans` (`16px` body), and `JetBrains Mono` (`tabular-nums`), with desktop hover-lift glow, mobile press springs, completion pulse, and reduced-motion safety.
- **Mobile App Experience (Android / Xiaomi PWA):** Floating thumb-zone bottom pill dock (`Today` • `Ledger` • `+` • `Energy` • `Vault`), safe-area support, `192/512/maskable` PNG icons, and home-screen shortcuts (`display: standalone`, `orientation: portrait`).
- **`24 hr` Daily Routine & `2.5 hr Fiverr Work` Tracks:** Collapsible `AM/PM` daily routine check-off timeline (`15` blocks) and a separate `2.5 hr` numeric work track (`1.5 + 0.5 + 0.5`) keeping the `6.0h` Study Plan score isolated.
- **Discreet `Energy` Tab (Focus & Discipline Monitor):** Optional 4-digit `SHA-256` PIN lock with auto-lock on tab hide, live clean-streak clock, `90s` smooth-paced breath rescue, Next-Milestone SVG ring, `30`-day consistency map, `24`-hour `AM/PM` risk radar, `14`-day trend & gap stats, `7` milestone fill bars, expandable guide, and filtered `AM/PM` history log.
- **Kavi Study Companion & Focus Timer:** Interactive 7-state SVG owl buddy with eye-tracking, study cues, circular `6.0h` progress ring, and persistent live focus timer that logs straight into IndexedDB.
- **Local-First + Supabase Realtime Sync:** Instant offline IndexedDB writes synced across phone and laptop via Supabase WebSockets (`400ms` edit debounce, `300ms` pull debounce, `60s` safety fallback) with Row Level Security (`auth.uid() = user_id`).
- **2027 Execution Grid & Data Vault:** Interactive `53×7` SVG heatmap (`Jan..Dec` and `Mon/Wed/Fri` labels), `2/mo` Grace Shields, weekday consistency bars, and `Zod`-validated JSON/CSV backup & restore.

## Install On Android / Xiaomi

1. Open [https://arpit-m-bangre.github.io/habit-forge-2027/](https://arpit-m-bangre.github.io/habit-forge-2027/) in Chrome.
2. Tap **⋮ Menu → Install app** to add the standalone AMOLED icon to your home screen.
3. Open **Vault → Sign In** with your account to sync live with your laptop.

## Local Development & Verification

```bash
npm install
cp .env.example .env.local   # fill public VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
npm run dev

# Verification gate
npx tsc --noEmit
npm run lint
npm test -- --run
npm run build
```

## Documentation

- [AGENTS.md](AGENTS.md) — Auto-boot context for Antigravity sessions
- [docs/PROJECT_HISTORY_AND_DECISIONS.md](docs/PROJECT_HISTORY_AND_DECISIONS.md) — Architecture, design evolution & bug fixes
- [docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md](docs/SUPABASE_AND_DEPLOYMENT_RUNBOOK.md) — Postgres schema, Realtime setup & `gh-pages` deploy guide
