import { afterEach, describe, expect, it } from 'vitest';
import {
  archiveHabit,
  ensureSeeded,
  exportBackupJson,
  exportLogsCsv,
  HabitForgeDB,
  importBackupJson,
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
  it('seeds Daily 6-Hour Study Plan idempotently even when called concurrently', async () => {
    const testDb = createTestDb();
    await Promise.all([ensureSeeded(testDb), ensureSeeded(testDb)]);
    const allHabits = await testDb.habits.toArray();
    const active = allHabits.filter((h) => !h.archivedAt);
    expect(active).toHaveLength(6);
    const totalHours = active.reduce((acc, h) => acc + h.target, 0);
    expect(totalHours).toBe(6.0);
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
    expect(activeAfter).toHaveLength(6);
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
});
