import Dexie, { type Table } from 'dexie';
import { FIVERR_2_5H_HABITS, ROUTINE_24H_HABITS, SEED_HABITS } from '../domain/presets.ts';
import { roundDecimal } from '../domain/decimal.ts';
import {
  ENERGY_SETTING_KEY,
  parseEnergyState,
  serializeEnergyState,
} from '../domain/energy.ts';
import { countMonthlyFreezesUsed, MAX_MONTHLY_FREEZES } from '../domain/streak.ts';

export const LEDGER_MIN_DATE_KEY = '2027-01-01';
const LEDGER_MIN_EPOCH_MS = Date.parse('2027-01-01T00:00:00.000Z');

export function isDateIn2027OrLater(dateKey: string): boolean {
  return dateKey >= LEDGER_MIN_DATE_KEY;
}

export function sanitizeEnergyFor2027(rawValue: string): {
  changed: boolean;
  value: string;
} {
  const parsed = parseEnergyState(rawValue);
  let changed = false;

  const nextEvents = parsed.events.filter((ev) => {
    const ms = Date.parse(ev.timestampIso);
    const keep = !Number.isNaN(ms) && ms >= LEDGER_MIN_EPOCH_MS;
    if (!keep) changed = true;
    return keep;
  });

  const nextPledges = parsed.dailyPledgeDates.filter((d) => {
    const keep = isDateIn2027OrLater(d);
    if (!keep) changed = true;
    return keep;
  });

  let nextDailyStates = parsed.dailyStates;
  if (parsed.dailyStates) {
    const filtered: Record<string, (typeof parsed.dailyStates)[string]> = {};
    for (const [dateKey, mood] of Object.entries(parsed.dailyStates)) {
      if (isDateIn2027OrLater(dateKey)) {
        filtered[dateKey] = mood;
      } else {
        changed = true;
      }
    }
    nextDailyStates = Object.keys(filtered).length > 0 ? filtered : undefined;
  }

  let nextStart = parsed.streakStartIso;
  let nextBest = parsed.bestStreakSec;
  if (nextStart) {
    const startMs = Date.parse(nextStart);
    if (Number.isNaN(startMs) || startMs < LEDGER_MIN_EPOCH_MS) {
      nextStart = null;
      nextBest = 0;
      changed = true;
    }
  }

  if (!changed) return { changed: false, value: rawValue };

  return {
    changed: true,
    value: serializeEnergyState({
      ...parsed,
      streakStartIso: nextStart,
      bestStreakSec: nextBest,
      events: nextEvents,
      dailyPledgeDates: nextPledges,
      dailyStates: nextDailyStates,
    }),
  };
}

/**
 * Permanently removes all pre-2027 (2026 and earlier) logs, freezes, and Energy history
 * while preserving all 2027+ records, habits, Buddy selection, and Energy PIN lock.
 */
export async function purgePre2027Data(
  targetDb: HabitForgeDB = db,
): Promise<{ logsRemoved: number; freezesRemoved: number; energyCleaned: boolean }> {
  let logsRemoved = 0;
  let freezesRemoved = 0;
  let energyCleaned = false;
  const nowIso = new Date().toISOString();

  await targetDb.transaction(
    'rw',
    targetDb.dailyLogs,
    targetDb.freezes,
    targetDb.settings,
    async () => {
      const oldLogIds = (await targetDb.dailyLogs.toArray())
        .filter((l) => !isDateIn2027OrLater(l.dateKey))
        .map((l) => l.id);
      if (oldLogIds.length > 0) {
        await targetDb.dailyLogs.bulkDelete(oldLogIds);
        logsRemoved = oldLogIds.length;
      }

      const oldFreezeKeys = (await targetDb.freezes.toArray())
        .filter((f) => !isDateIn2027OrLater(f.dateKey))
        .map((f) => f.dateKey);
      if (oldFreezeKeys.length > 0) {
        await targetDb.freezes.bulkDelete(oldFreezeKeys);
        freezesRemoved = oldFreezeKeys.length;
      }

      const energyRow = await targetDb.settings.get(ENERGY_SETTING_KEY);
      if (energyRow?.value) {
        const sanitized = sanitizeEnergyFor2027(energyRow.value);
        if (sanitized.changed) {
          await targetDb.settings.put({
            key: ENERGY_SETTING_KEY,
            value: sanitized.value,
            updatedAt: nowIso,
          });
          energyCleaned = true;
        }
      }
    },
  );

  return { logsRemoved, freezesRemoved, energyCleaned };
}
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

  // Always enforce device-local pre-2027 cleanup on boot (never skipped by cloud-synced flags)
  await purgePre2027Data(targetDb);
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

/**
 * Atomic transactional increment/decrement so rapid mobile/desktop taps never race or lose steps.
 */
export async function adjustDailyLogValue(
  habit: Habit,
  dateKey: string,
  delta: number,
  targetDb: HabitForgeDB = db,
): Promise<{ prev: number; saved: DailyLog }> {
  return targetDb.transaction('rw', targetDb.dailyLogs, async () => {
    const id = `${dateKey}:${habit.id}`;
    const existing = await targetDb.dailyLogs.get(id);
    const prev = existing?.value ?? 0;
    const nextValue = Math.max(0, Math.min(999, roundDecimal(prev + delta, 2)));
    const targetSnapshot = existing?.targetSnapshot ?? habit.target;
    const completed = habit.kind === 'metric' ? nextValue > 0 : nextValue >= targetSnapshot;

    const saved: DailyLog = {
      id,
      dateKey,
      habitId: habit.id,
      value: nextValue,
      targetSnapshot,
      completed,
      updatedAt: new Date().toISOString(),
    };
    await targetDb.dailyLogs.put(saved);
    return { prev, saved };
  });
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

      const filteredLogs = payload.dailyLogs.filter((l) => isDateIn2027OrLater(l.dateKey));
      const filteredFreezes = payload.freezes.filter((f) => isDateIn2027OrLater(f.dateKey));
      const filteredSettings = payload.settings.map((s) => {
        if (s.key !== ENERGY_SETTING_KEY) return s;
        const sanitized = sanitizeEnergyFor2027(s.value);
        return sanitized.changed ? { ...s, value: sanitized.value } : s;
      });

      if (payload.habits.length > 0) await targetDb.habits.bulkPut(payload.habits);
      if (filteredLogs.length > 0) await targetDb.dailyLogs.bulkPut(filteredLogs);
      if (filteredFreezes.length > 0) await targetDb.freezes.bulkPut(filteredFreezes);
      if (filteredSettings.length > 0) await targetDb.settings.bulkPut(filteredSettings);
      await targetDb.settings.put({ key: 'seeded_v1', value: 'true' });
      await targetDb.settings.put({ key: 'seeded_v2', value: 'true' });
      await targetDb.settings.put({ key: 'purged_pre_2027_v1', value: 'true' });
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
