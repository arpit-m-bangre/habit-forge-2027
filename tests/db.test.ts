import { afterEach, describe, expect, it } from 'vitest';
import {
  adjustDailyLogValue,
  archiveHabit,
  ensureSeeded,
  exportBackupJson,
  exportLogsCsv,
  HabitForgeDB,
  importBackupJson,
  purgePre2027Data,
  restoreHabit,
  saveHabit,
  toggleGraceShield,
  upsertDailyLog,
} from '../src/db/database.ts';
import { parseBackupJson } from '../src/db/schema.ts';

const createdDbs: HabitForgeDB[] = [];

function createTestDb(): HabitForgeDB {
  const instance = new HabitForgeDB(`test_db_${crypto.randomUUID()}`);
  createdDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop();
    if (db) await db.delete();
  }
});

describe('db/database', () => {
  it('seeds Daily 6-Hour Study Plan, 24 hr AM/PM routine, and 2.5 hr Fiverr Work idempotently', async () => {
    const testDb = createTestDb();
    await Promise.all([ensureSeeded(testDb), ensureSeeded(testDb)]);
    const allHabits = await testDb.habits.toArray();
    const active = allHabits.filter((h) => !h.archivedAt);
    expect(active).toHaveLength(24);

    const study = active.filter((h) => h.presetGroup === 'daily_6h');
    const routine24h = active.filter((h) => h.presetGroup === 'routine_24h');
    const fiverr = active.filter((h) => h.presetGroup === 'fiverr_2_5h');

    expect(study).toHaveLength(6);
    expect(study.reduce((acc, h) => acc + h.target, 0)).toBe(6.0);
    expect(routine24h).toHaveLength(15);
    expect(fiverr).toHaveLength(3);
    expect(fiverr.reduce((acc, h) => acc + h.target, 0)).toBe(2.5);
  });

  it('migrates seeded_v3 DB to seeded_v4 non-destructively preserving logs and custom habits', async () => {
    const testDb = createTestDb();
    await testDb.settings.bulkPut([
      { key: 'seeded_v1', value: 'true' },
      { key: 'seeded_v2', value: 'true' },
      { key: 'seeded_v3', value: 'true' },
      { key: 'active_preset', value: 'daily_6h' },
    ]);
    await testDb.habits.put({
      id: 'plan6h_1_sql_unix_elt',
      title: '1. SQL + Unix + ELT',
      category: 'code',
      kind: 'numeric',
      target: 1.0,
      step: 0.5,
      unit: 'hrs',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      presetGroup: 'daily_6h',
      sortOrder: 1,
    });
    await testDb.habits.put({
      id: 'custom_keep',
      title: 'Keep Me',
      category: 'mind',
      kind: 'boolean',
      target: 1,
      step: 1,
      unit: 'done',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      presetGroup: 'custom',
      sortOrder: 50,
    });
    await testDb.dailyLogs.put({
      id: '2027-01-04:plan6h_1_sql_unix_elt',
      dateKey: '2027-01-04',
      habitId: 'plan6h_1_sql_unix_elt',
      value: 1,
      targetSnapshot: 1,
      completed: true,
      updatedAt: '2027-01-04T10:00:00.000Z',
    });

    await ensureSeeded(testDb);
    const active = (await testDb.habits.toArray()).filter((h) => !h.archivedAt);
    expect(active.some((h) => h.id === 'custom_keep')).toBe(true);
    expect(active.some((h) => h.id === 'r24_01_fresh_up')).toBe(true);
    expect(active.some((h) => h.id === 'fiverr_1_client_work')).toBe(true);
    expect((await testDb.dailyLogs.get('2027-01-04:plan6h_1_sql_unix_elt'))?.completed).toBe(true);
    expect((await testDb.settings.get('seeded_v4'))?.value).toBe('true');
  });

  it('migrates legacy seeded_v1 DB to seeded_v2 while preserving custom habits', async () => {
    const testDb = createTestDb();
    await testDb.settings.put({ key: 'seeded_v1', value: 'true' });
    await testDb.habits.put({
      id: 'custom_1',
      title: 'My Custom Habit',
      category: 'mind',
      kind: 'boolean',
      target: 1,
      step: 1,
      unit: 'done',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      presetGroup: 'custom',
      sortOrder: 99,
    });

    await ensureSeeded(testDb);
    const active = (await testDb.habits.toArray()).filter((h) => !h.archivedAt);
    expect(active.some((h) => h.id === 'plan6h_1_sql_unix_elt')).toBe(true);
    expect(active.some((h) => h.id === 'custom_1')).toBe(true);
  });

  it('preserves historical targetSnapshot when habit target is edited later', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    const sqlHabit = await testDb.habits.get('plan6h_1_sql_unix_elt');
    expect(sqlHabit).toBeDefined();

    await upsertDailyLog(sqlHabit!, '2027-01-04', 1.0, testDb);
    await saveHabit({ ...sqlHabit!, target: 2.0 }, testDb);

    const updatedHabit = await testDb.habits.get('plan6h_1_sql_unix_elt');
    await upsertDailyLog(updatedHabit!, '2027-01-05', 1.0, testDb);

    const pastLog = await testDb.dailyLogs.get('2027-01-04:plan6h_1_sql_unix_elt');
    const newLog = await testDb.dailyLogs.get('2027-01-05:plan6h_1_sql_unix_elt');
    expect(pastLog?.targetSnapshot).toBe(1.0);
    expect(pastLog?.completed).toBe(true);
    expect(newLog?.targetSnapshot).toBe(2.0);
    expect(newLog?.completed).toBe(false);
  });

  it('migrates legacy wfh_3h preset cleanly back to Daily 6-Hour Study Plan', async () => {
    const testDb = createTestDb();
    await testDb.settings.put({ key: 'seeded_v2', value: 'true' });
    await testDb.settings.put({ key: 'active_preset', value: 'wfh_3h' });
    await testDb.habits.put({
      id: 'preset_wfh_delivery',
      title: 'Workday Delivery & Clean Handoff',
      category: 'career',
      kind: 'boolean',
      target: 1,
      step: 1,
      unit: 'done',
      scheduleDays: [1, 2, 3, 4, 5],
      presetGroup: 'wfh_3h',
      sortOrder: 1,
    });
    await testDb.dailyLogs.put({
      id: '2027-01-04:preset_wfh_delivery',
      dateKey: '2027-01-04',
      habitId: 'preset_wfh_delivery',
      value: 1,
      targetSnapshot: 1,
      completed: true,
      updatedAt: '2027-01-04T10:00:00.000Z',
    });

    await ensureSeeded(testDb);
    const activeAfter = (await testDb.habits.toArray()).filter((h) => !h.archivedAt);
    expect(activeAfter.filter((h) => h.presetGroup === 'daily_6h')).toHaveLength(6);
    expect(activeAfter.filter((h) => h.presetGroup === 'routine_24h')).toHaveLength(15);
    expect(activeAfter.filter((h) => h.presetGroup === 'fiverr_2_5h')).toHaveLength(3);
    expect(activeAfter.some((h) => h.id === 'plan6h_1_sql_unix_elt')).toBe(true);
    expect(activeAfter.some((h) => h.id === 'preset_wfh_delivery')).toBe(false);

    const preservedLog = await testDb.dailyLogs.get('2027-01-04:preset_wfh_delivery');
    expect(preservedLog?.value).toBe(1);
  });

  it('enforces max 2 Grace Shields per month', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);

    const r1 = await toggleGraceShield('2027-01-05', 'Sick', testDb);
    const r2 = await toggleGraceShield('2027-01-12', 'Travel', testDb);
    const r3 = await toggleGraceShield('2027-01-20', 'Extra', testDb);

    expect(r1.active).toBe(true);
    expect(r2.active).toBe(true);
    expect(r3.active).toBe(false);
    expect(r3.error).toContain('2/2');

    const rOff = await toggleGraceShield('2027-01-05', 'Sick', testDb);
    expect(rOff.active).toBe(false);
  });

  it('archives and restores a habit cleanly', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    await archiveHabit('plan6h_6_sql_650', testDb);
    const archived = await testDb.habits.get('plan6h_6_sql_650');
    expect(archived?.archivedAt).toBeDefined();

    await restoreHabit('plan6h_6_sql_650', testDb);
    const restored = await testDb.habits.get('plan6h_6_sql_650');
    expect(restored?.archivedAt).toBeUndefined();
  });

  it('validates JSON backup via Zod and rejects corrupt files safely', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    const habit = await testDb.habits.get('plan6h_1_sql_unix_elt');
    await upsertDailyLog(habit!, '2027-01-04', 1, testDb);

    const payload = await exportBackupJson(testDb);
    const parsedOk = parseBackupJson(JSON.stringify(payload));
    expect(parsedOk.ok).toBe(true);
    if (parsedOk.ok) {
      expect(parsedOk.summary.logsCount).toBe(1);
    }

    const badJson = parseBackupJson('{"version": 99, "habits": []}');
    expect(badJson.ok).toBe(false);

    const secondDb = createTestDb();
    if (parsedOk.ok) {
      await importBackupJson(parsedOk.payload, 'replace', secondDb);
    }
    const importedLog = await secondDb.dailyLogs.get('2027-01-04:plan6h_1_sql_unix_elt');
    expect(importedLog?.completed).toBe(true);

    const csv = await exportLogsCsv(secondDb);
    expect(csv).toContain('2027-01-04,plan6h_1_sql_unix_elt');
  });

  it('purges all 2026 logs, freezes, and Energy history while keeping 2027 data and PIN intact', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    const habit = (await testDb.habits.get('plan6h_1_sql_unix_elt'))!;

    await upsertDailyLog(habit, '2026-12-28', 1, testDb);
    await upsertDailyLog(habit, '2026-12-31', 0.5, testDb);
    await upsertDailyLog(habit, '2027-01-01', 1, testDb);
    await toggleGraceShield('2026-12-29', 'Old', testDb);
    await toggleGraceShield('2027-01-05', 'Keep', testDb);
    await testDb.settings.put({
      key: 'energy_tracker_v1',
      value: JSON.stringify({
        streakStartIso: '2026-12-25T07:00:00.000Z',
        bestStreakSec: 86400,
        events: [
          { id: 'old1', timestampIso: '2026-12-27T10:00:00.000Z', kind: 'urge_surfed' },
          { id: 'new1', timestampIso: '2027-01-02T10:00:00.000Z', kind: 'urge_surfed' },
        ],
        privacyLockEnabled: true,
        pinHash: 'sample_hash_1234',
        dailyPledgeDates: ['2026-12-31', '2027-01-01'],
        dailyStates: { '2026-12-31': 'calm', '2027-01-01': 'steady' },
      }),
      updatedAt: '2027-01-02T10:00:00.000Z',
    });

    const result = await purgePre2027Data(testDb);
    expect(result.logsRemoved).toBe(2);
    expect(result.freezesRemoved).toBe(1);
    expect(result.energyCleaned).toBe(true);

    const remainingLogs = await testDb.dailyLogs.toArray();
    expect(remainingLogs.map((l) => l.dateKey)).toEqual(['2027-01-01']);

    const remainingFreezes = await testDb.freezes.toArray();
    expect(remainingFreezes.map((f) => f.dateKey)).toEqual(['2027-01-05']);

    const energyAfter = JSON.parse((await testDb.settings.get('energy_tracker_v1'))!.value) as {
      streakStartIso: string | null;
      privacyLockEnabled: boolean;
      pinHash: string;
      events: { id: string }[];
      dailyPledgeDates: string[];
      dailyStates: Record<string, string>;
    };
    expect(energyAfter.streakStartIso).toBeNull();
    expect(energyAfter.privacyLockEnabled).toBe(true);
    expect(energyAfter.pinHash).toBe('sample_hash_1234');
    expect(energyAfter.events.map((e) => e.id)).toEqual(['new1']);
    expect(energyAfter.dailyPledgeDates).toEqual(['2027-01-01']);
    expect(energyAfter.dailyStates).toEqual({ '2027-01-01': 'steady' });
  });

  it('still purges local 2026 data on mobile boot even if purged_pre_2027_v1 was synced from desktop', async () => {
    const mobileDb = createTestDb();
    await ensureSeeded(mobileDb);
    const habit = (await mobileDb.habits.get('plan6h_1_sql_unix_elt'))!;
    await upsertDailyLog(habit, '2026-12-30', 1, mobileDb);
    await mobileDb.settings.put({
      key: 'purged_pre_2027_v1',
      value: 'true',
      updatedAt: '2026-12-31T14:00:00.000Z',
    });

    await ensureSeeded(mobileDb);
    const remaining = await mobileDb.dailyLogs.toArray();
    expect(remaining).toHaveLength(0);
  });

  it('handles rapid concurrent + step taps atomically without losing increments or rolling back', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    const habit = (await testDb.habits.get('plan6h_1_sql_unix_elt'))!;

    await Promise.all([
      adjustDailyLogValue(habit, '2027-01-01', 0.5, testDb),
      adjustDailyLogValue(habit, '2027-01-01', 0.5, testDb),
      adjustDailyLogValue(habit, '2027-01-01', 0.5, testDb),
    ]);

    const finalLog = await testDb.dailyLogs.get('2027-01-01:plan6h_1_sql_unix_elt');
    expect(finalLog?.value).toBe(1.5);
    expect(finalLog?.completed).toBe(true);
  });
});
