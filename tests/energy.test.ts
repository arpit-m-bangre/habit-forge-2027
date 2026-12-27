import { describe, expect, it } from 'vitest';
import {
  computeEnergyStats,
  computeLiveStreakSeconds,
  createDefaultEnergyState,
  formatCompactDuration,
  formatDateTimeAmPm,
  formatDurationParts,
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
});
