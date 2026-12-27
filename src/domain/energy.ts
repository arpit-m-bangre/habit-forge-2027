import { z } from 'zod';
import { addDays, getMonthPrefix, toLocalDateKey } from './date.ts';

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

export type DailyEnergyMood = 'calm' | 'steady' | 'tense';

export interface EnergyTrackerState {
  streakStartIso: string | null;
  bestStreakSec: number;
  events: EnergyEvent[];
  privacyLockEnabled: boolean;
  pinHash?: string;
  dailyPledgeDates: string[];
  dailyStates?: Record<string, DailyEnergyMood>;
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
  dailyStates: z.record(z.string(), z.enum(['calm', 'steady', 'tense'])).optional(),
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

export interface NextMilestoneInfo {
  targetDays: number;
  title: string;
  progressPct: number;
  remainingSec: number;
  allReached: boolean;
}

export function getNextMilestoneProgress(liveSec: number): NextMilestoneInfo {
  const safe = Math.max(0, liveSec);
  for (const m of ENERGY_MILESTONES) {
    const targetSec = m.days * 86_400;
    if (safe < targetSec) {
      return {
        targetDays: m.days,
        title: m.title,
        progressPct: Math.min(100, Math.round((safe / targetSec) * 100)),
        remainingSec: targetSec - safe,
        allReached: false,
      };
    }
  }
  return {
    targetDays: 90,
    title: 'Day 90+',
    progressPct: 100,
    remainingSec: 0,
    allReached: true,
  };
}

export type HeatmapDayLevel = 'untracked' | 'clean' | 'strong' | 'reset';

export interface Heatmap30DayCell {
  dateKey: string;
  shortLabel: string;
  level: HeatmapDayLevel;
  resets: number;
  urgesWon: number;
  pledged: boolean;
  mood?: DailyEnergyMood;
}

export function build30DayHeatmap(
  state: EnergyTrackerState,
  todayKey = toLocalDateKey(),
): { cells: Heatmap30DayCell[]; cleanDays: number; trackedDays: number } {
  const pledgeSet = new Set(state.dailyPledgeDates);
  const startDateKey = state.streakStartIso
    ? (() => {
        const dt = new Date(state.streakStartIso);
        return Number.isNaN(dt.getTime()) ? null : toLocalDateKey(dt);
      })()
    : null;

  const resetsByDate = new Map<string, number>();
  const urgesByDate = new Map<string, number>();
  for (const ev of state.events) {
    const dt = new Date(ev.timestampIso);
    if (Number.isNaN(dt.getTime())) continue;
    const dk = toLocalDateKey(dt);
    if (ev.kind === 'reset') {
      resetsByDate.set(dk, (resetsByDate.get(dk) ?? 0) + 1);
    } else {
      urgesByDate.set(dk, (urgesByDate.get(dk) ?? 0) + 1);
    }
  }

  let earliestEventDate: string | null = null;
  for (const dk of [...resetsByDate.keys(), ...urgesByDate.keys(), ...pledgeSet]) {
    if (!earliestEventDate || dk < earliestEventDate) earliestEventDate = dk;
  }
  const activeStart =
    startDateKey && earliestEventDate
      ? startDateKey < earliestEventDate
        ? startDateKey
        : earliestEventDate
      : startDateKey ?? earliestEventDate;

  const cells: Heatmap30DayCell[] = [];
  let cleanDays = 0;
  let trackedDays = 0;

  for (let offset = 29; offset >= 0; offset--) {
    const dateKey = addDays(todayKey, -offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const labelDate = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
    const shortLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
      labelDate,
    );

    const resets = resetsByDate.get(dateKey) ?? 0;
    const urgesWon = urgesByDate.get(dateKey) ?? 0;
    const pledged = pledgeSet.has(dateKey);
    const mood = state.dailyStates?.[dateKey];

    const isTracked =
      resets > 0 ||
      urgesWon > 0 ||
      pledged ||
      Boolean(mood) ||
      Boolean(activeStart && dateKey >= activeStart && dateKey <= todayKey);

    let level: HeatmapDayLevel = 'untracked';
    if (resets > 0) {
      level = 'reset';
    } else if (isTracked) {
      level = pledged || urgesWon > 0 ? 'strong' : 'clean';
      cleanDays += 1;
    }
    if (isTracked) trackedDays += 1;

    cells.push({
      dateKey,
      shortLabel,
      level,
      resets,
      urgesWon,
      pledged,
      mood,
    });
  }

  return { cells, cleanDays, trackedDays };
}

export interface HourlyRadarBucket {
  hour: number;
  label: string;
  resets: number;
  urgesWon: number;
}

export function formatHourAmPm(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

export function build24HourRadar(
  events: EnergyEvent[],
): { buckets: HourlyRadarBucket[]; peakResetHour: number | null; peakResetCount: number } {
  const buckets: HourlyRadarBucket[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourAmPm(hour),
    resets: 0,
    urgesWon: 0,
  }));

  for (const ev of events) {
    const dt = new Date(ev.timestampIso);
    if (Number.isNaN(dt.getTime())) continue;
    const bucket = buckets[dt.getHours()];
    if (!bucket) continue;
    if (ev.kind === 'reset') {
      bucket.resets += 1;
    } else {
      bucket.urgesWon += 1;
    }
  }

  let peakResetHour: number | null = null;
  let peakResetCount = 0;
  for (const b of buckets) {
    if (b.resets > peakResetCount) {
      peakResetCount = b.resets;
      peakResetHour = b.hour;
    }
  }

  return { buckets, peakResetHour, peakResetCount };
}

export interface Trend14DayPoint {
  dateKey: string;
  shortLabel: string;
  resets: number;
  urgesWon: number;
  pledged: boolean;
}

export function build14DayTrend(
  state: EnergyTrackerState,
  todayKey = toLocalDateKey(),
): Trend14DayPoint[] {
  const pledgeSet = new Set(state.dailyPledgeDates);
  const resetsByDate = new Map<string, number>();
  const urgesByDate = new Map<string, number>();

  for (const ev of state.events) {
    const dt = new Date(ev.timestampIso);
    if (Number.isNaN(dt.getTime())) continue;
    const dk = toLocalDateKey(dt);
    if (ev.kind === 'reset') {
      resetsByDate.set(dk, (resetsByDate.get(dk) ?? 0) + 1);
    } else {
      urgesByDate.set(dk, (urgesByDate.get(dk) ?? 0) + 1);
    }
  }

  const points: Trend14DayPoint[] = [];
  for (let offset = 13; offset >= 0; offset--) {
    const dateKey = addDays(todayKey, -offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const labelDate = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
    const shortLabel = String(labelDate.getDate());
    points.push({
      dateKey,
      shortLabel,
      resets: resetsByDate.get(dateKey) ?? 0,
      urgesWon: urgesByDate.get(dateKey) ?? 0,
      pledged: pledgeSet.has(dateKey),
    });
  }
  return points;
}

export interface ResetGapStats {
  avgGapSec: number | null;
  longestGapSec: number | null;
}

export function computeResetGapStats(events: EnergyEvent[]): ResetGapStats {
  const resetTimes = events
    .filter((ev) => ev.kind === 'reset')
    .map((ev) => Date.parse(ev.timestampIso))
    .filter((ms) => !Number.isNaN(ms))
    .sort((a, b) => a - b);

  if (resetTimes.length < 2) {
    return { avgGapSec: null, longestGapSec: null };
  }

  let totalGapSec = 0;
  let longestGapSec = 0;
  for (let i = 1; i < resetTimes.length; i++) {
    const gapSec = Math.max(0, Math.floor((resetTimes[i]! - resetTimes[i - 1]!) / 1000));
    totalGapSec += gapSec;
    if (gapSec > longestGapSec) longestGapSec = gapSec;
  }

  return {
    avgGapSec: Math.floor(totalGapSec / (resetTimes.length - 1)),
    longestGapSec,
  };
}
