import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  isDateIn2027OrLater,
  LEDGER_MIN_DATE_KEY,
  purgePre2027Data,
  sanitizeEnergyFor2027,
  type HabitForgeDB,
} from '../db/database.ts';
import type { AppSettings, DailyLog, Habit, HabitCategory, HabitKind, PresetGroup, StreakFreeze } from '../db/schema.ts';
import { ENERGY_SETTING_KEY } from '../domain/energy.ts';

export const SUPABASE_CONFIG_KEY = 'hf2027_supabase_config';
export const LAST_SYNC_KEY = 'hf2027_last_sync_at';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

interface RemoteHabitRow {
  user_id: string;
  id: string;
  title: string;
  subtitle: string | null;
  category: string;
  kind: string;
  target: number;
  step: number;
  unit: string;
  schedule_days: number[];
  preset_group: string;
  sort_order: number;
  archived_at: string | null;
  updated_at: string;
  deleted_at: string | null;
}

interface RemoteDailyLogRow {
  user_id: string;
  id: string;
  date_key: string;
  habit_id: string;
  value: number;
  target_snapshot: number;
  completed: boolean;
  updated_at: string;
}

interface RemoteFreezeRow {
  user_id: string;
  date_key: string;
  reason: string | null;
  updated_at: string;
  deleted_at: string | null;
}

interface RemoteSettingRow {
  user_id: string;
  key: string;
  value: string;
  updated_at: string;
}

export function normalizeSupabaseUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function loadSupabaseConfig(): SupabaseConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl && envKey) {
    const norm = normalizeSupabaseUrl(envUrl);
    if (norm && envKey.trim().length > 20) {
      return { url: norm, anonKey: envKey.trim() };
    }
  }

  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
    const norm = parsed.url ? normalizeSupabaseUrl(parsed.url) : null;
    const key = parsed.anonKey?.trim() ?? '';
    if (!norm || key.length <= 20) return null;
    return { url: norm, anonKey: key };
  } catch {
    return null;
  }
}

export function saveSupabaseConfigToStorage(config: SupabaseConfig): void {
  localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
}

export function clearSupabaseConfigFromStorage(): void {
  localStorage.removeItem(SUPABASE_CONFIG_KEY);
}

export function createSupabaseClient(config: SupabaseConfig): SupabaseClient {
  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

function toEpochMs(iso?: string | null): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

export interface MergeResult<T> {
  toWriteLocal: T[];
  toPushRemote: T[];
}

/**
 * Pure Last-Write-Wins merge by `updatedAt` timestamp.
 * Ties keep remote to ensure deterministic convergence across devices.
 */
export function mergeByUpdatedAt<T extends { updatedAt?: string }>(
  localRows: T[],
  remoteRows: T[],
  getKey: (row: T) => string,
): MergeResult<T> {
  const localMap = new Map<string, T>();
  const remoteMap = new Map<string, T>();
  for (const r of localRows) localMap.set(getKey(r), r);
  for (const r of remoteRows) remoteMap.set(getKey(r), r);

  const allKeys = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);
  const toWriteLocal: T[] = [];
  const toPushRemote: T[] = [];

  for (const key of allKeys) {
    const loc = localMap.get(key);
    const rem = remoteMap.get(key);
    if (loc && !rem) {
      toPushRemote.push(loc);
    } else if (!loc && rem) {
      toWriteLocal.push(rem);
    } else if (loc && rem) {
      const lTs = toEpochMs(loc.updatedAt);
      const rTs = toEpochMs(rem.updatedAt);
      if (lTs > rTs) {
        toPushRemote.push(loc);
      } else if (rTs > lTs) {
        toWriteLocal.push(rem);
      }
    }
  }

  return { toWriteLocal, toPushRemote };
}

function habitFromRemote(row: RemoteHabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? undefined,
    category: row.category as HabitCategory,
    kind: row.kind as HabitKind,
    target: Number(row.target),
    step: Number(row.step),
    unit: row.unit,
    scheduleDays: Array.isArray(row.schedule_days) ? row.schedule_days : [0, 1, 2, 3, 4, 5, 6],
    presetGroup: row.preset_group as PresetGroup,
    sortOrder: Number(row.sort_order),
    archivedAt: row.archived_at ?? undefined,
    updatedAt: row.updated_at,
  };
}

function habitToRemote(h: Habit, userId: string, nowIso: string): RemoteHabitRow {
  return {
    user_id: userId,
    id: h.id,
    title: h.title,
    subtitle: h.subtitle ?? null,
    category: h.category,
    kind: h.kind,
    target: h.target,
    step: h.step,
    unit: h.unit,
    schedule_days: h.scheduleDays,
    preset_group: h.presetGroup,
    sort_order: h.sortOrder,
    archived_at: h.archivedAt ?? null,
    updated_at: h.updatedAt ?? nowIso,
    deleted_at: null,
  };
}

function logFromRemote(row: RemoteDailyLogRow): DailyLog {
  return {
    id: row.id,
    dateKey: row.date_key,
    habitId: row.habit_id,
    value: Number(row.value),
    targetSnapshot: Number(row.target_snapshot),
    completed: Boolean(row.completed),
    updatedAt: row.updated_at,
  };
}

function logToRemote(l: DailyLog, userId: string): RemoteDailyLogRow {
  return {
    user_id: userId,
    id: l.id,
    date_key: l.dateKey,
    habit_id: l.habitId,
    value: l.value,
    target_snapshot: l.targetSnapshot,
    completed: l.completed,
    updated_at: l.updatedAt,
  };
}

function freezeFromRemote(row: RemoteFreezeRow): StreakFreeze {
  return {
    dateKey: row.date_key,
    reason: row.reason ?? undefined,
    updatedAt: row.updated_at,
  };
}

function freezeToRemote(f: StreakFreeze, userId: string, nowIso: string): RemoteFreezeRow {
  return {
    user_id: userId,
    date_key: f.dateKey,
    reason: f.reason ?? null,
    updated_at: f.updatedAt ?? nowIso,
    deleted_at: null,
  };
}

function settingFromRemote(row: RemoteSettingRow): AppSettings {
  return {
    key: row.key,
    value: row.value,
    updatedAt: row.updated_at,
  };
}

function settingToRemote(s: AppSettings, userId: string, nowIso: string): RemoteSettingRow {
  return {
    user_id: userId,
    key: s.key,
    value: s.value,
    updated_at: s.updatedAt ?? nowIso,
  };
}

export interface SyncSummary {
  pushed: number;
  pulled: number;
  syncedAt: string;
}

export async function syncWithSupabase(
  client: SupabaseClient,
  userId: string,
  targetDb: HabitForgeDB,
): Promise<SyncSummary> {
  const nowIso = new Date().toISOString();

  // 0. Always clean device-local & cloud pre-2027 rows so mobile/desktop never resurrect 2026 data
  await purgePre2027Data(targetDb);
  await Promise.all([
    client.from('hf_daily_logs').delete().eq('user_id', userId).lt('date_key', LEDGER_MIN_DATE_KEY),
    client.from('hf_freezes').delete().eq('user_id', userId).lt('date_key', LEDGER_MIN_DATE_KEY),
  ]);

  const [
    localHabits,
    rawLocalLogs,
    rawLocalFreezes,
    localSettings,
    remHabitsRes,
    remLogsRes,
    remFreezesRes,
    remSettingsRes,
  ] = await Promise.all([
    targetDb.habits.toArray(),
    targetDb.dailyLogs.toArray(),
    targetDb.freezes.toArray(),
    targetDb.settings.toArray(),
    client.from('hf_habits').select('*').eq('user_id', userId).is('deleted_at', null),
    client.from('hf_daily_logs').select('*').eq('user_id', userId).gte('date_key', LEDGER_MIN_DATE_KEY),
    client.from('hf_freezes').select('*').eq('user_id', userId).gte('date_key', LEDGER_MIN_DATE_KEY).is('deleted_at', null),
    client.from('hf_settings').select('*').eq('user_id', userId),
  ]);

  const localLogs = rawLocalLogs.filter((l) => isDateIn2027OrLater(l.dateKey));
  const localFreezes = rawLocalFreezes.filter((f) => isDateIn2027OrLater(f.dateKey));

  if (remHabitsRes.error) throw new Error(remHabitsRes.error.message);
  if (remLogsRes.error) throw new Error(remLogsRes.error.message);
  if (remFreezesRes.error) throw new Error(remFreezesRes.error.message);
  if (remSettingsRes.error) throw new Error(remSettingsRes.error.message);

  const remoteHabits = ((remHabitsRes.data ?? []) as RemoteHabitRow[]).map(habitFromRemote);
  const remoteLogs = ((remLogsRes.data ?? []) as RemoteDailyLogRow[])
    .map(logFromRemote)
    .filter((l) => isDateIn2027OrLater(l.dateKey));
  const remoteFreezes = ((remFreezesRes.data ?? []) as RemoteFreezeRow[])
    .map(freezeFromRemote)
    .filter((f) => isDateIn2027OrLater(f.dateKey));
  let remoteEnergyWasSanitized = false;
  const remoteSettings = ((remSettingsRes.data ?? []) as RemoteSettingRow[])
    .map(settingFromRemote)
    .map((s) => {
      if (s.key !== ENERGY_SETTING_KEY) return s;
      const sanitized = sanitizeEnergyFor2027(s.value);
      if (sanitized.changed) {
        remoteEnergyWasSanitized = true;
        return { ...s, value: sanitized.value, updatedAt: nowIso };
      }
      return s;
    });

  const habitsMerge = mergeByUpdatedAt(localHabits, remoteHabits, (h) => h.id);
  const logsMerge = mergeByUpdatedAt(localLogs, remoteLogs, (l) => l.id);
  const freezesMerge = mergeByUpdatedAt(localFreezes, remoteFreezes, (f) => f.dateKey);
  const settingsMerge = mergeByUpdatedAt(localSettings, remoteSettings, (s) => s.key);

  if (remoteEnergyWasSanitized) {
    const cleanEnergy = remoteSettings.find((s) => s.key === ENERGY_SETTING_KEY);
    if (cleanEnergy && !settingsMerge.toPushRemote.some((s) => s.key === ENERGY_SETTING_KEY)) {
      settingsMerge.toPushRemote.push(cleanEnergy);
    }
  }

  // 1. Write newer remote rows into local IndexedDB atomically, re-checking latest local updatedAt
  // inside the transaction so an in-flight network sync can NEVER roll back a newer local tap.
  await targetDb.transaction(
    'rw',
    targetDb.habits,
    targetDb.dailyLogs,
    targetDb.freezes,
    targetDb.settings,
    async () => {
      for (const h of habitsMerge.toWriteLocal) {
        const cur = await targetDb.habits.get(h.id);
        if (!cur || toEpochMs(h.updatedAt) > toEpochMs(cur.updatedAt)) {
          await targetDb.habits.put(h);
        }
      }
      for (const l of logsMerge.toWriteLocal) {
        const cur = await targetDb.dailyLogs.get(l.id);
        if (!cur || toEpochMs(l.updatedAt) > toEpochMs(cur.updatedAt)) {
          await targetDb.dailyLogs.put(l);
        }
      }
      for (const f of freezesMerge.toWriteLocal) {
        const cur = await targetDb.freezes.get(f.dateKey);
        if (!cur || toEpochMs(f.updatedAt) > toEpochMs(cur.updatedAt)) {
          await targetDb.freezes.put(f);
        }
      }
      for (const s of settingsMerge.toWriteLocal) {
        const cur = await targetDb.settings.get(s.key);
        if (!cur || toEpochMs(s.updatedAt) > toEpochMs(cur.updatedAt)) {
          await targetDb.settings.put(s);
        }
      }
    },
  );

  // 2. Push newer local rows up to Supabase Postgres
  if (habitsMerge.toPushRemote.length > 0) {
    const { error } = await client
      .from('hf_habits')
      .upsert(habitsMerge.toPushRemote.map((h) => habitToRemote(h, userId, nowIso)), {
        onConflict: 'user_id,id',
      });
    if (error) throw new Error(error.message);
  }

  if (logsMerge.toPushRemote.length > 0) {
    const { error } = await client
      .from('hf_daily_logs')
      .upsert(logsMerge.toPushRemote.map((l) => logToRemote(l, userId)), {
        onConflict: 'user_id,id',
      });
    if (error) throw new Error(error.message);
  }

  if (freezesMerge.toPushRemote.length > 0) {
    const { error } = await client
      .from('hf_freezes')
      .upsert(freezesMerge.toPushRemote.map((f) => freezeToRemote(f, userId, nowIso)), {
        onConflict: 'user_id,date_key',
      });
    if (error) throw new Error(error.message);
  }

  if (settingsMerge.toPushRemote.length > 0) {
    const { error } = await client
      .from('hf_settings')
      .upsert(settingsMerge.toPushRemote.map((s) => settingToRemote(s, userId, nowIso)), {
        onConflict: 'user_id,key',
      });
    if (error) throw new Error(error.message);
  }

  const pulled =
    habitsMerge.toWriteLocal.length +
    logsMerge.toWriteLocal.length +
    freezesMerge.toWriteLocal.length +
    settingsMerge.toWriteLocal.length;

  const pushed =
    habitsMerge.toPushRemote.length +
    logsMerge.toPushRemote.length +
    freezesMerge.toPushRemote.length +
    settingsMerge.toPushRemote.length;

  try {
    localStorage.setItem(LAST_SYNC_KEY, nowIso);
  } catch {
    // ignore storage quota errors
  }

  return { pushed, pulled, syncedAt: nowIso };
}

export async function softDeleteRemoteHabit(
  client: SupabaseClient,
  userId: string,
  habitId: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  await client
    .from('hf_habits')
    .update({ deleted_at: nowIso, updated_at: nowIso })
    .eq('user_id', userId)
    .eq('id', habitId);
}

export async function softDeleteRemoteFreeze(
  client: SupabaseClient,
  userId: string,
  dateKey: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  await client
    .from('hf_freezes')
    .update({ deleted_at: nowIso, updated_at: nowIso })
    .eq('user_id', userId)
    .eq('date_key', dateKey);
}
