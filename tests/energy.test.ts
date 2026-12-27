import { describe, expect, it } from 'vitest';
import {
  build14DayTrend,
  build24HourRadar,
  build30DayHeatmap,
  computeEnergyStats,
  computeLiveStreakSeconds,
  computeResetGapStats,
  createDefaultEnergyState,
  formatCompactDuration,
  formatDateTimeAmPm,
  formatDurationParts,
  formatHourAmPm,
  getNextMilestoneProgress,
  getTimeWindowForHour,
  hashPin,
  parseEnergyState,
  serializeEnergyState,
  type EnergyEvent,
} from '../src/domain/energy.ts';

describe('domain/energy', () => {
  it('parses valid serialized state and safely falls back on invalid JSON', () => {
    const base = createDefaultEnergyState();
    base.streakStartIso = '2026-12-20T07:00:00.000Z';
    base.bestStreakSec = 86_400;
    base.dailyPledgeDates = ['2026-12-27'];
    const roundtrip = parseEnergyState(serializeEnergyState(base));
    expect(roundtrip.streakStartIso).toBe('2026-12-20T07:00:00.000Z');
    expect(roundtrip.bestStreakSec).toBe(86_400);
    expect(roundtrip.dailyPledgeDates).toEqual(['2026-12-27']);

    expect(parseEnergyState('{broken')).toEqual(createDefaultEnergyState());
    expect(parseEnergyState('{"streakStartIso":123}')).toEqual(createDefaultEnergyState());
  });

  it('computes live streak seconds and human-readable duration parts', () => {
    const start = Date.parse('2026-12-25T10:00:00.000Z');
    const now = start + (2 * 86_400 + 3 * 3600 + 15 * 60 + 42) * 1000;
    const sec = computeLiveStreakSeconds(new Date(start).toISOString(), now);
    expect(formatDurationParts(sec)).toEqual({
      days: 2,
      hours: 3,
      minutes: 15,
      seconds: 42,
    });
    expect(formatCompactDuration(sec)).toBe('2d 3h');
    expect(computeLiveStreakSeconds(new Date(now + 1000).toISOString(), now)).toBe(0);
    expect(computeLiveStreakSeconds(null, now)).toBe(0);
  });

  it('classifies AM/PM time windows accurately across 24 hours', () => {
    expect(getTimeWindowForHour(6)).toBe('morning');
    expect(getTimeWindowForHour(11)).toBe('morning');
    expect(getTimeWindowForHour(12)).toBe('afternoon');
    expect(getTimeWindowForHour(17)).toBe('afternoon');
    expect(getTimeWindowForHour(18)).toBe('evening');
    expect(getTimeWindowForHour(21)).toBe('evening');
    expect(getTimeWindowForHour(22)).toBe('late_night');
    expect(getTimeWindowForHour(2)).toBe('late_night');
    expect(getTimeWindowForHour(5)).toBe('late_night');
  });

  it('computes reset counts, urge win rate, time buckets, and top triggers', () => {
    const refDt = new Date(2026, 11, 27, 10, 0, 0);
    const events: EnergyEvent[] = [
      { id: '1', timestampIso: new Date(2026, 11, 27, 1, 30).toISOString(), kind: 'reset', trigger: 'late_night' },
      { id: '2', timestampIso: new Date(2026, 11, 24, 23, 15).toISOString(), kind: 'reset', trigger: 'late_night' },
      { id: '3', timestampIso: new Date(2026, 11, 10, 14, 0).toISOString(), kind: 'reset', trigger: 'scrolling' },
      { id: '4', timestampIso: new Date(2026, 11, 26, 20, 0).toISOString(), kind: 'urge_surfed', trigger: 'scrolling' },
      { id: '5', timestampIso: new Date(2026, 11, 27, 9, 0).toISOString(), kind: 'urge_surfed', trigger: 'boredom' },
      { id: '6', timestampIso: new Date(2026, 11, 27, 9, 30).toISOString(), kind: 'urge_surfed', trigger: 'boredom' },
    ];

    const stats = computeEnergyStats(events, '2026-12-27', refDt.getTime());
    expect(stats.resetsToday).toBe(1);
    expect(stats.resets7d).toBe(2);
    expect(stats.resetsMonth).toBe(3);
    expect(stats.resetsAll).toBe(3);
    expect(stats.urgesAll).toBe(3);
    expect(stats.winRatePct).toBe(50);
    expect(stats.windows.find((w) => w.key === 'late_night')?.count).toBe(2);
    expect(stats.windows.find((w) => w.key === 'afternoon')?.count).toBe(1);
    expect(stats.topTriggers[0]).toEqual({ key: 'late_night', label: 'Late Night', count: 2 });
    expect(formatDateTimeAmPm(events[0]!.timestampIso)).toMatch(/AM/i);
  });

  it('hashes 4-digit PIN deterministically without storing plaintext', async () => {
    const h1 = await hashPin('1234');
    const h2 = await hashPin('1234');
    const h3 = await hashPin('4321');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain('1234');
  });

  it('computes next milestone ring progress cleanly across stages', () => {
    const m1 = getNextMilestoneProgress(12 * 3600);
    expect(m1.title).toBe('Day 1');
    expect(m1.progressPct).toBe(50);
    expect(m1.remainingSec).toBe(12 * 3600);
    expect(m1.allReached).toBe(false);

    const m2 = getNextMilestoneProgress(2 * 86_400);
    expect(m2.title).toBe('Day 3');
    expect(m2.progressPct).toBe(67);

    const done = getNextMilestoneProgress(100 * 86_400);
    expect(done.allReached).toBe(true);
    expect(done.progressPct).toBe(100);
  });

  it('builds 30-day heatmap, 24-hour AM/PM radar, 14-day trend, and reset gap stats', () => {
    const state = createDefaultEnergyState();
    state.streakStartIso = new Date(2026, 11, 20, 0, 0).toISOString();
    state.dailyPledgeDates = ['2026-12-27'];
    state.dailyStates = { '2026-12-27': 'calm' };
    state.events = [
      { id: 'r1', timestampIso: new Date(2026, 11, 21, 23, 10).toISOString(), kind: 'reset', trigger: 'late_night' },
      { id: 'r2', timestampIso: new Date(2026, 11, 23, 23, 45).toISOString(), kind: 'reset', trigger: 'late_night' },
      { id: 'u1', timestampIso: new Date(2026, 11, 27, 9, 15).toISOString(), kind: 'urge_surfed', trigger: 'scrolling' },
    ];

    const heat = build30DayHeatmap(state, '2026-12-27');
    expect(heat.cells).toHaveLength(30);
    expect(heat.cells.find((c) => c.dateKey === '2026-12-27')?.level).toBe('strong');
    expect(heat.cells.find((c) => c.dateKey === '2026-12-27')?.mood).toBe('calm');
    expect(heat.cells.find((c) => c.dateKey === '2026-12-21')?.level).toBe('reset');
    expect(heat.cleanDays).toBeGreaterThanOrEqual(5);

    const radar = build24HourRadar(state.events);
    expect(radar.buckets).toHaveLength(24);
    expect(radar.peakResetHour).toBe(23);
    expect(radar.peakResetCount).toBe(2);
    expect(formatHourAmPm(23)).toBe('11 PM');
    expect(formatHourAmPm(0)).toBe('12 AM');
    expect(formatHourAmPm(12)).toBe('12 PM');

    const trend = build14DayTrend(state, '2026-12-27');
    expect(trend).toHaveLength(14);
    expect(trend[13]?.urgesWon).toBe(1);
    expect(trend[13]?.pledged).toBe(true);

    const gaps = computeResetGapStats(state.events);
    expect(gaps.avgGapSec).toBeGreaterThan(48 * 3600);
    expect(gaps.longestGapSec).toBe(gaps.avgGapSec);

    // Backward-compat parse without dailyStates field
    const legacy = JSON.stringify({
      streakStartIso: null,
      bestStreakSec: 0,
      events: [],
      privacyLockEnabled: false,
      dailyPledgeDates: [],
    });
    expect(parseEnergyState(legacy).dailyStates).toBeUndefined();
  });
});
