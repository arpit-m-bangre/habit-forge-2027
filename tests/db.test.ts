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
  switchPresetMode,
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
  it('seeds idempotently even when called concurrently', async () => {
    const testDb = createTestDb();
    await Promise.all([ensureSeeded(testDb), ensureSeeded(testDb)]);
    const allHabits = await testDb.habits.toArray();
    const active = allHabits.filter((h) => !h.archivedAt);
    expect(active).toHaveLength(5);
    expect(allHabits.length).toBeGreaterThan(10);
  });

  it('preserves historical targetSnapshot when habit target is edited later', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    const codeHabit = await testDb.habits.get('preset_bridge_code');
    expect(codeHabit).toBeDefined();

    await upsertDailyLog(codeHabit!, '2027-01-04', 2.0, testDb);
    await saveHabit({ ...codeHabit!, target: 4.0 }, testDb);

    const updatedHabit = await testDb.habits.get('preset_bridge_code');
    await upsertDailyLog(updatedHabit!, '2027-01-05', 2.0, testDb);

    const pastLog = await testDb.dailyLogs.get('2027-01-04:preset_bridge_code');
    const newLog = await testDb.dailyLogs.get('2027-01-05:preset_bridge_code');
    expect(pastLog?.targetSnapshot).toBe(2.0);
    expect(pastLog?.completed).toBe(true);
    expect(newLog?.targetSnapshot).toBe(4.0);
    expect(newLog?.completed).toBe(false);
  });

  it('switches preset modes without deleting historical logs', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb, 'bridge_4h');
    const bridgeCode = await testDb.habits.get('preset_bridge_code');
    await upsertDailyLog(bridgeCode!, '2027-01-04', 2.0, testDb);

    await switchPresetMode('full_6h', testDb);
    const activeAfter = (await testDb.habits.toArray()).filter((h) => !h.archivedAt);
    expect(activeAfter).toHaveLength(6);

    const preservedLog = await testDb.dailyLogs.get('2027-01-04:preset_bridge_code');
    expect(preservedLog?.value).toBe(2.0);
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

    // Can toggle off an existing shield
    const rOff = await toggleGraceShield('2027-01-05', 'Sick', testDb);
    expect(rOff.active).toBe(false);
  });

  it('archives and restores a habit cleanly', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    await archiveHabit('preset_bridge_skincare', testDb);
    const archived = await testDb.habits.get('preset_bridge_skincare');
    expect(archived?.archivedAt).toBeDefined();

    await restoreHabit('preset_bridge_skincare', testDb);
    const restored = await testDb.habits.get('preset_bridge_skincare');
    expect(restored?.archivedAt).toBeUndefined();
  });

  it('validates JSON backup via Zod and rejects corrupt files safely', async () => {
    const testDb = createTestDb();
    await ensureSeeded(testDb);
    const habit = await testDb.habits.get('preset_bridge_skincare');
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
    const importedLog = await secondDb.dailyLogs.get('2027-01-04:preset_bridge_skincare');
    expect(importedLog?.completed).toBe(true);

    const csv = await exportLogsCsv(secondDb);
    expect(csv).toContain('2027-01-04,preset_bridge_skincare');
  });
});
