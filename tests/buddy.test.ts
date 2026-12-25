import { describe, expect, it } from 'vitest';
import { computePupilOffset, deriveBuddyState } from '../src/domain/buddyFsm.ts';
import { computeStudyCycleStage } from '../src/domain/cycle.ts';
import {
  elapsedToHabitIncrement,
  formatTimerClock,
  getElapsedSeconds,
  INITIAL_TIMER_STATE,
  pauseTimer,
  resetTimer,
  startTimer,
} from '../src/domain/timer.ts';

describe('domain/cycle', () => {
  it('graduates Habits 1 & 2 across 30-Day -> 15-Day -> 7-Day -> Mastery stages', () => {
    expect(computeStudyCycleStage('plan6h_1_sql_unix_elt', 0).stageLabel).toBe('30-Day Plan · Day 0/30');
    expect(computeStudyCycleStage('plan6h_1_sql_unix_elt', 30).stageLabel).toBe('30-Day Plan · Day 30/30');
    expect(computeStudyCycleStage('plan6h_1_sql_unix_elt', 31).stageLabel).toBe('15-Day Plan · Day 1/15');
    expect(computeStudyCycleStage('plan6h_2_python_pandas', 45).stageLabel).toBe('15-Day Plan · Day 15/15');
    expect(computeStudyCycleStage('plan6h_2_python_pandas', 46).stageLabel).toBe('7-Day Plan · Day 1/7');
    expect(computeStudyCycleStage('plan6h_2_python_pandas', 52).stageLabel).toBe('7-Day Plan · Day 7/7');
    expect(computeStudyCycleStage('plan6h_2_python_pandas', 55).stageLabel).toBe('Mastery Loop · 55d Total');
    expect(computeStudyCycleStage('plan6h_3_live_class', 10).hasCycle).toBe(false);
  });
});

describe('domain/timer', () => {
  it('tracks elapsed seconds across start/pause/resume and formats clock', () => {
    const t1 = startTimer(INITIAL_TIMER_STATE, 'plan6h_1_sql_unix_elt', 10_000);
    expect(getElapsedSeconds(t1, 75_000)).toBe(65);
    expect(formatTimerClock(65)).toBe('01:05');

    const t2 = pauseTimer(t1, 75_000);
    expect(t2.running).toBe(false);
    expect(t2.accumulatedSec).toBe(65);

    const t3 = startTimer(t2, 'plan6h_1_sql_unix_elt', 100_000);
    expect(getElapsedSeconds(t3, 125_000)).toBe(90);
    expect(formatTimerClock(3665)).toBe('1:01:05');

    expect(resetTimer()).toEqual(INITIAL_TIMER_STATE);
  });

  it('converts elapsed seconds cleanly into habit increments', () => {
    expect(elapsedToHabitIncrement(1800, 'hrs', 0.5)).toBe(0.5);
    expect(elapsedToHabitIncrement(900, 'hrs', 0.25)).toBe(0.25);
    expect(elapsedToHabitIncrement(360, 'hrs', 0.5)).toBe(0.25);
    expect(elapsedToHabitIncrement(60, 'hrs', 0.5)).toBe(0);
    expect(elapsedToHabitIncrement(1800, 'min', 10)).toBe(30);
  });
});

describe('domain/buddyFsm', () => {
  const base = {
    isTimerRunning: false,
    activeTimerHabitTitle: null,
    recentCheerMessage: null,
    loggedHours: 0,
    targetHours: 6,
    isDayFrozen: false,
    currentHourLocal: 14,
    tipRequested: false,
    tipIndex: 0,
    remainingHabitTitles: ['1. SQL + Unix + ELT'],
  };

  it('transitions across all 7 deterministic states accurately', () => {
    expect(deriveBuddyState(base).mood).toBe('WATCHING');
    expect(deriveBuddyState({ ...base, recentCheerMessage: 'Nice!' }).mood).toBe('CHEERING');
    expect(
      deriveBuddyState({ ...base, isTimerRunning: true, activeTimerHabitTitle: '1. SQL + Unix + ELT' }).mood,
    ).toBe('FOCUSING');
    expect(deriveBuddyState({ ...base, loggedHours: 6.0 }).mood).toBe('VICTORY_6H');
    expect(deriveBuddyState({ ...base, tipRequested: true }).mood).toBe('COACHING_TIP');
    expect(deriveBuddyState({ ...base, isDayFrozen: true }).mood).toBe('SHIELDED');
    expect(deriveBuddyState({ ...base, currentHourLocal: 23 }).mood).toBe('RESTING');
  });

  it('clamps pupil offset within maxRadius', () => {
    expect(computePupilOffset(100, 100, 100, 100)).toEqual({ x: 0, y: 0 });
    const far = computePupilOffset(100, 100, 1000, 100, 4.0);
    expect(far.x).toBe(4);
    expect(far.y).toBe(0);
  });
});
