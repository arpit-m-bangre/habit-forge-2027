import type { Habit, PresetKey } from '../db/schema.ts';

export interface PresetMeta {
  key: PresetKey;
  label: string;
  subtitle: string;
}

export const PRESET_META: PresetMeta[] = [
  {
    key: 'daily_6h',
    label: 'Daily 6-Hour Study Plan',
    subtitle: '6.0 hrs daily · 30d → 15d → 7d mastery loop',
  },
];

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

export const SEED_HABITS: Habit[] = [
  // Daily 6-Hour Study Plan (Single Active Focus)
  {
    id: 'plan6h_1_sql_unix_elt',
    title: '1. SQL + Unix + ELT',
    subtitle: '1 Hour · 30-day → 15-day → 7-day study plan',
    category: 'code',
    kind: 'numeric',
    target: 1.0,
    step: 0.5,
    unit: 'hrs',
    scheduleDays: EVERY_DAY,
    presetGroup: 'daily_6h',
    sortOrder: 1,
  },
  {
    id: 'plan6h_2_python_pandas',
    title: '2. Python + Pandas',
    subtitle: '1 Hour · 30-day → 15-day → 7-day study plan',
    category: 'code',
    kind: 'numeric',
    target: 1.0,
    step: 0.5,
    unit: 'hrs',
    scheduleDays: EVERY_DAY,
    presetGroup: 'daily_6h',
    sortOrder: 2,
  },
  {
    id: 'plan6h_3_live_class',
    title: '3. Live Class',
    subtitle: '1 Hour · Rewatch the live class recording',
    category: 'code',
    kind: 'numeric',
    target: 1.0,
    step: 0.5,
    unit: 'hrs',
    scheduleDays: EVERY_DAY,
    presetGroup: 'daily_6h',
    sortOrder: 3,
  },
  {
    id: 'plan6h_4_notes_practice',
    title: '4. Notes + Practice',
    subtitle: '1.5 Hours · Make detailed notes & practise/code along',
    category: 'code',
    kind: 'numeric',
    target: 1.5,
    step: 0.5,
    unit: 'hrs',
    scheduleDays: EVERY_DAY,
    presetGroup: 'daily_6h',
    sortOrder: 4,
  },
  {
    id: 'plan6h_5_reading_notes',
    title: '5. Reading Notes',
    subtitle: '1 Hour · Read all notes carefully and thoroughly',
    category: 'mind',
    kind: 'numeric',
    target: 1.0,
    step: 0.5,
    unit: 'hrs',
    scheduleDays: EVERY_DAY,
    presetGroup: 'daily_6h',
    sortOrder: 5,
  },
  {
    id: 'plan6h_6_sql_650',
    title: '6. SQL 650 Code Bank',
    subtitle: '30 Minutes · Write daily SQL queries from 650-code bank',
    category: 'code',
    kind: 'numeric',
    target: 0.5,
    step: 0.25,
    unit: 'hrs',
    scheduleDays: EVERY_DAY,
    presetGroup: 'daily_6h',
    sortOrder: 6,
  },
];
