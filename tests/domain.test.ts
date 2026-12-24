import { describe, expect, it } from 'vitest';
import type { DailyLog, Habit } from '../src/db/schema.ts';
import {
  addDays,
  buildDateRibbon,
  buildYearGrid,
  getDayOfWeek,
  isScheduledOn,
  toLocalDateKey,
} from '../src/domain/date.ts';
import { roundDecimal, stepDecimal } from '../src/domain/decimal.ts';
import {
  computeHabitStreak,
  computeOverallStreak,
  countMonthlyFreezesUsed,
} from '../src/domain/streak.ts';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    title: 'Cold Code',
    category: 'code',
    kind: 'numeric',
    target: 2,
    step: 0.5,
    unit: 'hrs',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
    presetGroup: 'bridge_4h',
    sortOrder: 1,
    ...overrides,
  };
}

function makeLog(dateKey: string, habitId: string, value: number, target = 2): DailyLog {
  return {
    id: `${dateKey}:${habitId}`,
    dateKey,
    habitId,
    value,
    targetSnapshot: target,
    completed: value >= target,
    updatedAt: '2027-01-05T10:00:00.000Z',
  };
}

describe('domain/date', () => {
  it('formats local calendar date without UTC shift', () => {
    const lateNightLocal = new Date(2026, 11, 31, 23, 55, 0);
    expect(toLocalDateKey(lateNightLocal)).toBe('2026-12-31');
  });

  it('handles 2026 to 2027 year boundary rollover cleanly', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('builds a 14-day ribbon ending on anchor date', () => {
    const ribbon = buildDateRibbon('2027-01-14', 14);
    expect(ribbon).toHaveLength(14);
    expect(ribbon[0]).toBe('2027-01-01');
    expect(ribbon[13]).toBe('2027-01-14');
  });

  it('builds a 53x7 year grid covering all 365 days of 2027', () => {
    const grid = buildYearGrid(2027);
    expect(grid).toHaveLength(53 * 7);
    const inYear = grid.filter((c) => c.inYear);
    expect(inYear).toHaveLength(365);
    expect(inYear[0]?.dateKey).toBe('2027-01-01');
    expect(inYear[inYear.length - 1]?.dateKey).toBe('2027-12-31');
  });

  it('respects weekday schedules (Mon-Sat vs Sunday)', () => {
    const monToSat = [1, 2, 3, 4, 5, 6];
    expect(getDayOfWeek('2027-01-03')).toBe(0); // Sunday
    expect(isScheduledOn(monToSat, '2027-01-03')).toBe(false);
    expect(isScheduledOn(monToSat, '2027-01-04')).toBe(true);
  });
});

describe('domain/decimal', () => {
  it('avoids IEEE-754 floating-point drift on 0.1 + 0.2', () => {
    expect(stepDecimal(0.1, 0.2)).toBe(0.3);
    expect(stepDecimal(74.0, -0.1)).toBe(73.9);
    expect(stepDecimal(0.5, -1.0, 0, 10)).toBe(0);
    expect(roundDecimal(1.005, 2)).toBe(1.01);
  });
});

describe('domain/streak', () => {
  it('keeps yesterday streak alive when today is pending', () => {
    const habit = makeHabit();
    const logs = new Map<string, DailyLog>([
      ['2027-01-03', makeLog('2027-01-03', 'h1', 2)],
      ['2027-01-04', makeLog('2027-01-04', 'h1', 2)],
    ]);
    const res = computeHabitStreak(habit, logs, new Set(), '2027-01-05');
    expect(res.current).toBe(2);
    expect(res.statusToday).toBe('pending');
  });

  it('increments streak when today is completed', () => {
    const habit = makeHabit();
    const logs = new Map<string, DailyLog>([
      ['2027-01-03', makeLog('2027-01-03', 'h1', 2)],
      ['2027-01-04', makeLog('2027-01-04', 'h1', 2)],
      ['2027-01-05', makeLog('2027-01-05', 'h1', 2)],
    ]);
    const res = computeHabitStreak(habit, logs, new Set(), '2027-01-05');
    expect(res.current).toBe(3);
    expect(res.longest).toBe(3);
    expect(res.statusToday).toBe('done');
  });

  it('bridges unscheduled Sunday off-days without breaking Mon-Sat streaks', () => {
    const habit = makeHabit({ scheduleDays: [1, 2, 3, 4, 5, 6] });
    const logs = new Map<string, DailyLog>([
      ['2027-01-02', makeLog('2027-01-02', 'h1', 2)], // Saturday
      ['2027-01-04', makeLog('2027-01-04', 'h1', 2)], // Monday
    ]);
    const res = computeHabitStreak(habit, logs, new Set(), '2027-01-04');
    expect(res.current).toBe(2);
  });

  it('bridges Grace Shield days without inflating completion count', () => {
    const habit = makeHabit();
    const logs = new Map<string, DailyLog>([
      ['2027-01-02', makeLog('2027-01-02', 'h1', 2)],
      ['2027-01-04', makeLog('2027-01-04', 'h1', 2)],
    ]);
    const freezes = new Set(['2027-01-03']);
    const res = computeHabitStreak(habit, logs, freezes, '2027-01-04');
    expect(res.current).toBe(2);
    expect(countMonthlyFreezesUsed(freezes, '2027-01-15')).toBe(1);
  });

  it('resets streak when a past scheduled day was missed without shield', () => {
    const habit = makeHabit();
    const logs = new Map<string, DailyLog>([
      ['2027-01-02', makeLog('2027-01-02', 'h1', 2)],
      ['2027-01-04', makeLog('2027-01-04', 'h1', 2)],
    ]);
    const res = computeHabitStreak(habit, logs, new Set(), '2027-01-04');
    expect(res.current).toBe(1);
    expect(res.longest).toBe(1);
  });

  it('computes overall streak at >= 80% daily completion', () => {
    const habits = [
      makeHabit({ id: 'h1', kind: 'boolean', target: 1 }),
      makeHabit({ id: 'h2', kind: 'boolean', target: 1 }),
      makeHabit({ id: 'h3', kind: 'boolean', target: 1 }),
      makeHabit({ id: 'h4', kind: 'boolean', target: 1 }),
      makeHabit({ id: 'h5', kind: 'boolean', target: 1 }),
    ];
    const logs = new Map<string, DailyLog>([
      ['2027-01-04:h1', makeLog('2027-01-04', 'h1', 1, 1)],
      ['2027-01-04:h2', makeLog('2027-01-04', 'h2', 1, 1)],
      ['2027-01-04:h3', makeLog('2027-01-04', 'h3', 1, 1)],
      ['2027-01-04:h4', makeLog('2027-01-04', 'h4', 1, 1)],
      ['2027-01-05:h1', makeLog('2027-01-05', 'h1', 1, 1)],
      ['2027-01-05:h2', makeLog('2027-01-05', 'h2', 1, 1)],
      ['2027-01-05:h3', makeLog('2027-01-05', 'h3', 1, 1)],
      ['2027-01-05:h4', makeLog('2027-01-05', 'h4', 1, 1)],
    ]);
    expect(computeOverallStreak(habits, logs, new Set(), '2027-01-05')).toBe(2);
  });

  it('returns 0 overall streak when activeHabits is empty', () => {
    expect(computeOverallStreak([], new Map(), new Set(), '2027-01-05')).toBe(0);
  });

  it('counts monthly Grace Shields scoped only to the target month', () => {
    const freezes = new Set(['2027-01-04', '2027-01-19', '2027-02-02']);
    expect(countMonthlyFreezesUsed(freezes, '2027-01-10')).toBe(2);
    expect(countMonthlyFreezesUsed(freezes, '2027-02-10')).toBe(1);
    expect(countMonthlyFreezesUsed(freezes, '2027-03-10')).toBe(0);
  });

  it('marks habit statusToday as off on unscheduled Sunday and frozen when shielded', () => {
    const monToSat = makeHabit({ scheduleDays: [1, 2, 3, 4, 5, 6] });
    const offRes = computeHabitStreak(monToSat, new Map(), new Set(), '2027-01-03');
    expect(offRes.statusToday).toBe('off');

    const frozenRes = computeHabitStreak(makeHabit(), new Map(), new Set(['2027-01-05']), '2027-01-05');
    expect(frozenRes.statusToday).toBe('frozen');
  });

  it('clamps stepDecimal within min and max bounds', () => {
    expect(stepDecimal(9.5, 1.0, 0, 10)).toBe(10);
    expect(stepDecimal(0.2, -0.5, 0, 10)).toBe(0);
  });
});
