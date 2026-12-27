import Dexie, { type Table } from 'dexie';
import { FIVERR_2_5H_HABITS, ROUTINE_24H_HABITS, SEED_HABITS } from '../domain/presets.ts';
import { roundDecimal } from '../domain/decimal.ts';
import { countMonthlyFreezesUsed, MAX_MONTHLY_FREEZES } from '../domain/streak.ts';
import type {
  AppSettings,
  BackupPayload,
  DailyLog,
  Habit,
  PresetKey,
  StreakFreeze,
} from './schema.ts';

export class HabitForgeDB extends Dexie {
  habits!: Table<Habit, string>;
  dailyLogs!: Table<DailyLog, string>;
  freezes!: Table<StreakFreeze, string>;
  settings!: Table<AppSettings, string>;

  constructor(name = 'habit_forge_2027_db') {
    super(name);
    this.version(1).stores({
      habits: 'id, presetGroup, sortOrder, archivedAt',
      dailyLogs: 'id, dateKey, habitId, [dateKey+habitId]',
      freezes: 'dateKey',
      settings: 'key',
    });
  }
}

export const db = new HabitForgeDB();

export async function ensureSeeded(
  targetDb: HabitForgeDB = db,
  initialPreset: PresetKey = 'daily_6h',
): Promise<void> {
  await targetDb.transaction('rw', targetDb.habits, targetDb.settings, async () => {
    const seededV3 = await targetDb.settings.get('seeded_v3');
    const seededV4 = await targetDb.settings.get('seeded_v4');
    if (seededV3?.value === 'true' && seededV4?.value === 'true') {
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = await targetDb.habits.toArray();
    const existingIds = new Set(existing.map((h) => h.id));

    if (seededV3?.value !== 'true') {
      const protectedGroups = new Set(['custom', 'routine_24h', 'fiverr_2_5h']);
      const seedIds = new Set(SEED_HABITS.map((h) => h.id));
      for (const h of existing) {
        if (!protectedGroups.has(h.presetGroup) && !seedIds.has(h.id) && !h.archivedAt) {
          await targetDb.habits.update(h.id, { archivedAt: nowIso, updatedAt: nowIso });
        }
      }

      // Ensure all 6 Daily 6-Hour Study Plan habits exist without overwriting user-edited targets or logs
      const toAdd: Habit[] = SEED_HABITS.filter((h) => !existingIds.has(h.id)).map((h) => ({
        ...h,
        archivedAt: h.presetGroup === initialPreset ? undefined : nowIso,
        updatedAt: nowIso,
      }));

      if (toAdd.length > 0) {
        await targetDb.habits.bulkPut(toAdd);
        for (const h of toAdd) existingIds.add(h.id);
      }

      // Ensure Daily 6-Hour habits are active if user migrated from removed wfh_3h preset
      const currentPreset = await targetDb.settings.get('active_preset');
      if (currentPreset?.value === 'wfh_3h' || !currentPreset) {
        for (const h of SEED_HABITS) {
          const match = existing.find((e) => e.id === h.id);
          if (match?.archivedAt) {
            await targetDb.habits.update(h.id, { archivedAt: undefined, updatedAt: nowIso });
          }
        }
      }

      await targetDb.settings.bulkPut([
        { key: 'seeded_v1', value: 'true', updatedAt: nowIso },
        { key: 'seeded_v2', value: 'true', updatedAt: nowIso },
        { key: 'seeded_v3', value: 'true', updatedAt: nowIso },
        { key: 'active_preset', value: initialPreset, updatedAt: nowIso },
      ]);
    }

    // seeded_v4: non-destructively add "24 hr" AM/PM routine (15 rows) + "2.5 hr Fiverr Work" (3 rows)
    if (seededV4?.value !== 'true') {
      const extraToAdd: Habit[] = [...ROUTINE_24H_HABITS, ...FIVERR_2_5H_HABITS]
        .filter((h) => !existingIds.has(h.id))
        .map((h) => ({
          ...h,
          updatedAt: nowIso,
        }));

      if (extraToAdd.length > 0) {
        await targetDb.habits.bulkPut(extraToAdd);
      }

      await targetDb.settings.put({ key: 'seeded_v4', value: 'true', updatedAt: nowIso });
    }
  });
}

export async function switchPresetMode(
  presetKey: PresetKey,
  targetDb: HabitForgeDB = db,
): Promise<void> {
  const nowIso = new Date().toISOString();
  await targetDb.transaction('rw', targetDb.habits, targetDb.settings, async () => {
    const allHabits = await targetDb.habits.toArray();
    const updates: Habit[] = [];

    for (const habit of allHabits) {
      if (
        habit.presetGroup === 'custom' ||
        habit.presetGroup === 'routine_24h' ||
        habit.presetGroup === 'fiverr_2_5h'
      ) {
        continue;
      }
      if (habit.presetGroup === presetKey && habit.archivedAt) {
        updates.push({ ...habit, archivedAt: undefined, updatedAt: nowIso });
      } else if (habit.presetGroup !== presetKey && !habit.archivedAt) {
        updates.push({ ...habit, archivedAt: nowIso, updatedAt: nowIso });
      }
    }

    if (updates.length > 0) {
      await targetDb.habits.bulkPut(updates);
    }
    await targetDb.settings.put({ key: 'active_preset', value: presetKey, updatedAt: nowIso });
  });
}

export async function upsertDailyLog(
  habit: Habit,
  dateKey: string,
  nextValue: number,
  targetDb: HabitForgeDB = db,
): Promise<DailyLog> {
  const cleanValue = Math.max(0, roundDecimal(nextValue, 2));
  const id = `${dateKey}:${habit.id}`;
  const existing = await targetDb.dailyLogs.get(id);
  const targetSnapshot = existing?.targetSnapshot ?? habit.target;

  const completed =
    habit.kind === 'metric'
      ? cleanValue > 0
      : cleanValue >= targetSnapshot;

  const log: DailyLog = {
    id,
    dateKey,
    habitId: habit.id,
    value: cleanValue,
    targetSnapshot,
    completed,
    updatedAt: new Date().toISOString(),
  };

  await targetDb.dailyLogs.put(log);
  return log;
}

export async function toggleGraceShield(
  dateKey: string,
  reason = 'Protected recovery day',
  targetDb: HabitForgeDB = db,
): Promise<{ active: boolean; error?: string }> {
  return targetDb.transaction('rw', targetDb.freezes, async () => {
    const existing = await targetDb.freezes.get(dateKey);
    if (existing) {
      await targetDb.freezes.delete(dateKey);
      return { active: false };
    }

    const allFreezes = await targetDb.freezes.toArray();
    const freezesSet = new Set(allFreezes.map((f) => f.dateKey));
    const usedThisMonth = countMonthlyFreezesUsed(freezesSet, dateKey);
    if (usedThisMonth >= MAX_MONTHLY_FREEZES) {
      return {
        active: false,
        error: `Monthly Grace Shield limit reached (${MAX_MONTHLY_FREEZES}/${MAX_MONTHLY_FREEZES} used).`,
      };
    }

    await targetDb.freezes.put({ dateKey, reason, updatedAt: new Date().toISOString() });
    return { active: true };
  });
}

export async function saveHabit(
  habitInput: Omit<Habit, 'id' | 'sortOrder'> & { id?: string; sortOrder?: number },
  targetDb: HabitForgeDB = db,
): Promise<Habit> {
  const id = habitInput.id ?? `custom_${crypto.randomUUID().slice(0, 8)}`;
  let sortOrder = habitInput.sortOrder;
  if (sortOrder === undefined) {
    const count = await targetDb.habits.count();
    sortOrder = count + 1;
  }
  const habit: Habit = {
    ...habitInput,
    id,
    sortOrder,
    updatedAt: new Date().toISOString(),
  };
  await targetDb.habits.put(habit);
  return habit;
}

export async function archiveHabit(habitId: string, targetDb: HabitForgeDB = db): Promise<void> {
  const nowIso = new Date().toISOString();
  await targetDb.habits.update(habitId, { archivedAt: nowIso, updatedAt: nowIso });
}

export async function restoreHabit(habitId: string, targetDb: HabitForgeDB = db): Promise<void> {
  await targetDb.habits.update(habitId, { archivedAt: undefined, updatedAt: new Date().toISOString() });
}

export async function deleteHabitPermanently(habitId: string, targetDb: HabitForgeDB = db): Promise<void> {
  await targetDb.transaction('rw', targetDb.habits, targetDb.dailyLogs, async () => {
    await targetDb.habits.delete(habitId);
    await targetDb.dailyLogs.where('habitId').equals(habitId).delete();
  });
}

export async function reorderHabits(orderedIds: string[], targetDb: HabitForgeDB = db): Promise<void> {
  const nowIso = new Date().toISOString();
  await targetDb.transaction('rw', targetDb.habits, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i];
      if (id) {
        await targetDb.habits.update(id, { sortOrder: i + 1, updatedAt: nowIso });
      }
    }
  });
}

export async function exportBackupJson(targetDb: HabitForgeDB = db): Promise<BackupPayload> {
  const [habits, dailyLogs, freezes, settings] = await Promise.all([
    targetDb.habits.toArray(),
    targetDb.dailyLogs.toArray(),
    targetDb.freezes.toArray(),
    targetDb.settings.toArray(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    habits,
    dailyLogs,
    freezes,
    settings,
  };
}

export async function importBackupJson(
  payload: BackupPayload,
  mode: 'merge' | 'replace',
  targetDb: HabitForgeDB = db,
): Promise<void> {
  await targetDb.transaction(
    'rw',
    targetDb.habits,
    targetDb.dailyLogs,
    targetDb.freezes,
    targetDb.settings,
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          targetDb.habits.clear(),
          targetDb.dailyLogs.clear(),
          targetDb.freezes.clear(),
          targetDb.settings.clear(),
        ]);
      }

      if (payload.habits.length > 0) await targetDb.habits.bulkPut(payload.habits);
      if (payload.dailyLogs.length > 0) await targetDb.dailyLogs.bulkPut(payload.dailyLogs);
      if (payload.freezes.length > 0) await targetDb.freezes.bulkPut(payload.freezes);
      if (payload.settings.length > 0) await targetDb.settings.bulkPut(payload.settings);
      await targetDb.settings.put({ key: 'seeded_v1', value: 'true' });
      await targetDb.settings.put({ key: 'seeded_v2', value: 'true' });
    },
  );
}

export async function exportLogsCsv(targetDb: HabitForgeDB = db): Promise<string> {
  const [habits, logs] = await Promise.all([
    targetDb.habits.toArray(),
    targetDb.dailyLogs.toArray(),
  ]);
  const habitMap = new Map(habits.map((h) => [h.id, h]));
  const sortedLogs = [...logs].sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const header = 'date,habit_id,habit_title,category,kind,value,target_snapshot,unit,completed,updated_at';
  const rows = sortedLogs.map((log) => {
    const h = habitMap.get(log.habitId);
    const title = (h?.title ?? log.habitId).replace(/"/g, '""');
    return [
      log.dateKey,
      log.habitId,
      `"${title}"`,
      h?.category ?? 'custom',
      h?.kind ?? 'numeric',
      log.value,
      log.targetSnapshot,
      h?.unit ?? '',
      log.completed ? 'true' : 'false',
      log.updatedAt,
    ].join(',');
  });

  return [header, ...rows].join('\n');
}
