import { z } from 'zod';
import { getMonthPrefix, toLocalDateKey } from './date.ts';

export const ENERGY_SETTING_KEY = 'energy_tracker_v1';

export type EnergyEventKind = 'reset' | 'urge_surfed';
export type EnergyTrigger =
  | 'late_night'
  | 'scrolling'
  | 'boredom'
  | 'stress'
  | 'alone'
  | 'fatigue'
  | 'other';

export interface EnergyEvent {
  id: string;
  timestampIso: string;
  kind: EnergyEventKind;
  trigger?: EnergyTrigger;
  note?: string;
}

export interface EnergyTrackerState {
  streakStartIso: string | null;
  bestStreakSec: number;
  events: EnergyEvent[];
  privacyLockEnabled: boolean;
  pinHash?: string;
  dailyPledgeDates: string[];
}

export const TRIGGER_OPTIONS: { key: EnergyTrigger; label: string }[] = [
  { key: 'late_night', label: 'Late Night' },
  { key: 'scrolling', label: 'Scrolling' },
  { key: 'boredom', label: 'Boredom' },
  { key: 'stress', label: 'Stress' },
  { key: 'alone', label: 'Alone' },
  { key: 'fatigue', label: 'Fatigue' },
  { key: 'other', label: 'Other' },
];

export const ENERGY_MILESTONES: { days: number; title: string; subtitle: string }[] = [
  { days: 1, title: 'Day 1', subtitle: 'Clean start locked' },
  { days: 3, title: 'Day 3', subtitle: 'First wave cleared' },
  { days: 7, title: 'Day 7', subtitle: 'One calm week' },
  { days: 14, title: 'Day 14', subtitle: 'Two weeks steady' },
  { days: 30, title: 'Day 30', subtitle: 'Full monthly reset' },
  { days: 60, title: 'Day 60', subtitle: 'Deep self-command' },
  { days: 90, title: 'Day 90+', subtitle: 'New baseline built' },
];

export interface GuideSection {
  id: string;
  title: string;
  summary: string;
  points: string[];
}

export const ENERGY_GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'foundation',
    title: '1. Foundation & Benefits',
    summary: 'Calm dopamine baseline, sharper attention, and steadier daily drive.',
    points: [
      'Over-stimulation trains the brain to chase quick spikes instead of slow meaningful effort.',
      'Stepping back restores sensitivity to ordinary wins: deep work, calm evenings, good sleep, and real conversations.',
      'Track facts calmly without self-judgment — steady energy comes from awareness, not guilt.',
    ],
  },
  {
    id: 'environment',
    title: '2. Daily Environment Rules',
    summary: 'Win before the urge arrives by removing easy friction-free traps.',
    points: [
      'Keep your phone outside arm’s reach by 11:00 PM — never scroll in bed.',
      'Trim triggering social feeds, thumbnails, and late-night autoplay loops.',
      'Anchor mornings with sunlight, water, movement, and a protein-rich breakfast.',
      'Replace unstructured idle hours with clear blocks: walk, read, create, or rest.',
    ],
  },
  {
    id: 'playbook',
    title: '3. 5-Step Urge Playbook',
    summary: 'Most urges peak and dissolve within minutes when you break the loop early.',
    points: [
      'Step 1 — Notice it objectively: "This is just a temporary wave, not a command."',
      'Step 2 — Change rooms immediately: stand up, open a door, step away from the screen.',
      'Step 3 — Run the 90s calm breath reset: 4s gentle inhale, 6s slow exhale (zero holds).',
      'Step 4 — Physical shift: rinse face with cool water, drink lukewarm water, or do 10 slow squats.',
      'Step 5 — Redirect for 10 minutes into a real task, short walk, or family conversation.',
    ],
  },
  {
    id: 'risk_windows',
    title: '4. Night & Weekend Shield',
    summary: 'Protect the hours where tired willpower meets unstructured privacy.',
    points: [
      'Late Night (10:00 PM – 6:00 AM) and idle afternoons drive most avoidable slips.',
      'Use the Risk Window chart above to spot your personal highest-frequency time slot.',
      'On low-energy days, reduce screen time early and sleep on schedule instead of bargaining with exhaustion.',
    ],
  },
  {
    id: 'reset_rule',
    title: '5. Zero-Shame Reset Rule',
    summary: 'Break the chaser effect immediately — one slip must never become a spiral.',
    points: [
      'If a reset happens, log the exact AM/PM time and trigger objectively within a minute.',
      'Drop "day ruined" thinking — that mindset triggers repeat back-to-back slips.',
      'Fix one upstream habit (bedtime phone spot, trigger feed, or evening boredom) and restart the clock calmly.',
    ],
  },
];

export const RESCUE_CHECKLIST: string[] = [
  'Stand up and leave the room',
  'Put phone out of reach',
  'Drink lukewarm water or rinse face',
  'Do 10 slow bodyweight squats',
  'Switch to Today plan or short walk',
];

const EnergyEventSchema = z.object({
  id: z.string().min(1),
  timestampIso: z.string().min(1),
  kind: z.enum(['reset', 'urge_surfed']),
  trigger: z
    .enum(['late_night', 'scrolling', 'boredom', 'stress', 'alone', 'fatigue', 'other'])
    .optional(),
  note: z.string().max(240).optional(),
});

const EnergyStateSchema = z.object({
  streakStartIso: z.string().nullable(),
  bestStreakSec: z.number().finite().min(0),
  events: z.array(EnergyEventSchema),
  privacyLockEnabled: z.boolean(),
  pinHash: z.string().optional(),
  dailyPledgeDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
});

export function createDefaultEnergyState(): EnergyTrackerState {
  return {
    streakStartIso: null,
    bestStreakSec: 0,
    events: [],
    privacyLockEnabled: false,
    dailyPledgeDates: [],
  };
}

export function parseEnergyState(raw?: string | null): EnergyTrackerState {
  if (!raw) return createDefaultEnergyState();
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = EnergyStateSchema.safeParse(parsed);
    if (!result.success) return createDefaultEnergyState();
    return result.data;
  } catch {
    return createDefaultEnergyState();
  }
}

export function serializeEnergyState(state: EnergyTrackerState): string {
  return JSON.stringify(state);
}

export function computeLiveStreakSeconds(
  streakStartIso: string | null,
  nowMs = Date.now(),
): number {
  if (!streakStartIso) return 0;
  const startMs = Date.parse(streakStartIso);
  if (Number.isNaN(startMs) || startMs >= nowMs) return 0;
  return Math.floor((nowMs - startMs) / 1000);
}

export interface DurationParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function formatDurationParts(totalSec: number): DurationParts {
  const safe = Math.max(0, Math.floor(totalSec));
  const days = Math.floor(safe / 86_400);
  const hours = Math.floor((safe % 86_400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return { days, hours, minutes, seconds };
}

export function formatCompactDuration(totalSec: number): string {
  const { days, hours, minutes } = formatDurationParts(totalSec);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatDateTimeAmPm(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(dt);
}

export function toLocalDateTimeInputValue(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type TimeWindowKey = 'morning' | 'afternoon' | 'evening' | 'late_night';

export interface TimeWindowBucket {
  key: TimeWindowKey;
  label: string;
  range: string;
  count: number;
}

export function getTimeWindowForHour(hour24: number): TimeWindowKey {
  if (hour24 >= 6 && hour24 < 12) return 'morning';
  if (hour24 >= 12 && hour24 < 18) return 'afternoon';
  if (hour24 >= 18 && hour24 < 22) return 'evening';
  return 'late_night';
}

export interface EnergyStats {
  resetsToday: number;
  resets7d: number;
  resetsMonth: number;
  resetsAll: number;
  urgesAll: number;
  winRatePct: number;
  windows: TimeWindowBucket[];
  topTriggers: { key: EnergyTrigger; label: string; count: number }[];
}

export function computeEnergyStats(
  events: EnergyEvent[],
  referenceDateKey = toLocalDateKey(),
  nowMs = Date.now(),
): EnergyStats {
  const monthPrefix = getMonthPrefix(referenceDateKey);
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;

  let resetsToday = 0;
  let resets7d = 0;
  let resetsMonth = 0;
  let resetsAll = 0;
  let urgesAll = 0;

  const windowCounts: Record<TimeWindowKey, number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
    late_night: 0,
  };
  const triggerCounts = new Map<EnergyTrigger, number>();

  for (const ev of events) {
    const dt = new Date(ev.timestampIso);
    const ms = dt.getTime();
    const evDateKey = Number.isNaN(ms) ? '' : toLocalDateKey(dt);

    if (ev.kind === 'urge_surfed') {
      urgesAll += 1;
      continue;
    }

    resetsAll += 1;
    if (evDateKey === referenceDateKey) resetsToday += 1;
    if (!Number.isNaN(ms) && ms >= sevenDaysAgoMs && ms <= nowMs + 60_000) resets7d += 1;
    if (evDateKey.startsWith(monthPrefix)) resetsMonth += 1;

    if (!Number.isNaN(ms)) {
      windowCounts[getTimeWindowForHour(dt.getHours())] += 1;
    }
    if (ev.trigger) {
      triggerCounts.set(ev.trigger, (triggerCounts.get(ev.trigger) ?? 0) + 1);
    }
  }

  const totalActions = resetsAll + urgesAll;
  const winRatePct = totalActions > 0 ? Math.round((urgesAll / totalActions) * 100) : 100;

  const windows: TimeWindowBucket[] = [
    { key: 'morning', label: 'Morning', range: '6:00 AM – 12:00 PM', count: windowCounts.morning },
    { key: 'afternoon', label: 'Afternoon', range: '12:00 PM – 6:00 PM', count: windowCounts.afternoon },
    { key: 'evening', label: 'Evening', range: '6:00 PM – 10:00 PM', count: windowCounts.evening },
    { key: 'late_night', label: 'Late Night', range: '10:00 PM – 6:00 AM', count: windowCounts.late_night },
  ];

  const labelMap = new Map(TRIGGER_OPTIONS.map((t) => [t.key, t.label]));
  const topTriggers = [...triggerCounts.entries()]
    .map(([key, count]) => ({ key, label: labelMap.get(key) ?? key, count }))
    .sort((a, b) => b.count - a.count);

  return {
    resetsToday,
    resets7d,
    resetsMonth,
    resetsAll,
    urgesAll,
    winRatePct,
    windows,
    topTriggers,
  };
}

export function getBestStreakSeconds(state: EnergyTrackerState, liveSec: number): number {
  return Math.max(state.bestStreakSec, liveSec);
}

/**
 * Deterministic SHA-256 hex digest for optional 4-digit privacy lock PIN.
 */
export async function hashPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  const data = new TextEncoder().encode(`hf2027_energy_pin_v1:${normalized}`);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Safe deterministic fallback for minimal environments without SubtleCrypto
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i] ?? 0;
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16).padStart(8, '0')}`;
}
