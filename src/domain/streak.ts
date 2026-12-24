import type { DailyLog, Habit } from '../db/schema.ts';
import { addDays, getMonthPrefix, isScheduledOn } from './date.ts';

export type HabitDayStatus = 'done' | 'pending' | 'frozen' | 'off' | 'missed';

export interface StreakResult {
  current: number;
  longest: number;
  statusToday: HabitDayStatus;
}

export const MAX_MONTHLY_FREEZES = 2;

export function isHabitCompletedForLog(habit: Pick<Habit, 'kind' | 'target'>, log: DailyLog | undefined): boolean {
  if (!log) return false;
  if (habit.kind === 'metric') {
    return log.value > 0 && log.completed;
  }
  return log.completed || log.value >= log.targetSnapshot;
}

/**
 * Computes current & longest streak for a single habit up to `referenceTodayKey`.
 * - Off-days (not in scheduleDays) are bridged without resetting streak.
 * - Grace Shield days (freezesSet) bridge scheduled days without adding to completion count.
 * - Pending today keeps yesterday's streak alive until the day ends.
 */
export function computeHabitStreak(
  habit: Habit,
  logsByDate: ReadonlyMap<string, DailyLog>,
  freezesSet: ReadonlySet<string>,
  referenceTodayKey: string,
  lookbackDays = 400,
): StreakResult {
  const todayScheduled = isScheduledOn(habit.scheduleDays, referenceTodayKey);
  const todayLog = logsByDate.get(referenceTodayKey);
  const todayDone = isHabitCompletedForLog(habit, todayLog);
  const todayFrozen = freezesSet.has(referenceTodayKey);

  let statusToday: HabitDayStatus;
  if (todayDone) {
    statusToday = 'done';
  } else if (todayFrozen) {
    statusToday = 'frozen';
  } else if (!todayScheduled) {
    statusToday = 'off';
  } else {
    statusToday = 'pending';
  }

  let current = 0;
  let cursor = referenceTodayKey;

  if (todayDone) {
    current += 1;
    cursor = addDays(cursor, -1);
  } else {
    cursor = addDays(cursor, -1);
  }

  for (let i = 0; i < lookbackDays; i++) {
    const log = logsByDate.get(cursor);
    const done = isHabitCompletedForLog(habit, log);
    const frozen = freezesSet.has(cursor);
    const scheduled = isScheduledOn(habit.scheduleDays, cursor);

    if (done) {
      current += 1;
      cursor = addDays(cursor, -1);
      continue;
    }

    if (frozen || !scheduled) {
      cursor = addDays(cursor, -1);
      continue;
    }

    break;
  }

  // Longest streak scan across recorded logs & lookback window
  let longest = current;
  let running = 0;
  const startScan = addDays(referenceTodayKey, -lookbackDays);
  for (let offset = 0; offset <= lookbackDays; offset++) {
    const key = addDays(startScan, offset);
    const log = logsByDate.get(key);
    const done = isHabitCompletedForLog(habit, log);
    const frozen = freezesSet.has(key);
    const scheduled = isScheduledOn(habit.scheduleDays, key);

    if (done) {
      running += 1;
      if (running > longest) longest = running;
    } else if (frozen || !scheduled) {
      // bridge without resetting
    } else if (key !== referenceTodayKey) {
      running = 0;
    }
  }

  return { current, longest, statusToday };
}

/**
 * Computes overall daily execution streak (>= 80% of scheduled habits completed, or Grace Shield).
 */
export function computeOverallStreak(
  activeHabits: Habit[],
  logsByDateAndHabit: ReadonlyMap<string, DailyLog>,
  freezesSet: ReadonlySet<string>,
  referenceTodayKey: string,
  lookbackDays = 400,
): number {
  if (activeHabits.length === 0) return 0;

  const isDaySuccessful = (dateKey: string): 'done' | 'freeze' | 'off' | 'miss' => {
    if (freezesSet.has(dateKey)) return 'freeze';
    const scheduled = activeHabits.filter((h) => isScheduledOn(h.scheduleDays, dateKey));
    if (scheduled.length === 0) return 'off';

    let completedCount = 0;
    for (const habit of scheduled) {
      const log = logsByDateAndHabit.get(`${dateKey}:${habit.id}`);
      if (isHabitCompletedForLog(habit, log)) {
        completedCount += 1;
      }
    }
    const ratio = completedCount / scheduled.length;
    return ratio >= 0.8 ? 'done' : 'miss';
  };

  let streak = 0;
  const todayState = isDaySuccessful(referenceTodayKey);
  let cursor = addDays(referenceTodayKey, -1);

  if (todayState === 'done') {
    streak += 1;
  }

  for (let i = 0; i < lookbackDays; i++) {
    const state = isDaySuccessful(cursor);
    if (state === 'done') {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    if (state === 'freeze' || state === 'off') {
      cursor = addDays(cursor, -1);
      continue;
    }
    break;
  }

  return streak;
}

export function countMonthlyFreezesUsed(freezesSet: ReadonlySet<string>, dateKey: string): number {
  const prefix = getMonthPrefix(dateKey);
  let count = 0;
  for (const key of freezesSet) {
    if (key.startsWith(prefix)) count += 1;
  }
  return count;
}
