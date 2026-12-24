# Habit Forge 2027

Offline-first, zero-bloat daily execution and 365-day habit ledger built with React 19, TypeScript, Tailwind CSS v4, Dexie (IndexedDB), and Zod.

## Key Capabilities

- **Local-First Persistence:** Instant `< 5ms` IndexedDB storage via Dexie 4 with atomic seeding and zero server dependency.
- **1-Tap Routine Modes:** Switch between `Bridge · 4.0h`, `Sprint · 6.0h`, and `Workday · 3.0h`, or build custom habits (`Check-off`, `Build-up Counter`, `Body / Metric Log`).
- **Streak & Grace Shield Engine:** Local-calendar date keys (zero UTC midnight drift), automatic off-day bridging, and `2/month` Grace Shields.
- **2027 Execution Grid:** Interactive `53×7` SVG contribution heatmap, weekday consistency bars, and per-habit streak breakdown.
- **Data Vault:** `Zod`-validated JSON backup/restore (with dry-run merge or replace preview) and CSV log export.
- **Installable PWA:** Works offline on desktop and mobile with light (`Mineral Paper`) and dark (`Mineral Obsidian`) themes.

## Local Development & Verification

```bash
npm install
npx tsc --noEmit
npm run lint
npm test -- --run
npm run build
```
