import { z } from 'zod';

export type HabitKind = 'boolean' | 'numeric' | 'metric';
export type HabitCategory = 'code' | 'body' | 'mind' | 'career';
export type PresetKey = 'daily_6h' | 'wfh_3h';
export type PresetGroup = PresetKey | 'bridge_4h' | 'full_6h' | 'routine_24h' | 'fiverr_2_5h' | 'custom';

export interface Habit {
  id: string;
  title: string;
  subtitle?: string;
  category: HabitCategory;
  kind: HabitKind;
  target: number;
  step: number;
  unit: string;
  scheduleDays: number[];
  presetGroup: PresetGroup;
  sortOrder: number;
  archivedAt?: string;
  updatedAt?: string;
}

export interface DailyLog {
  id: string;
  dateKey: string;
  habitId: string;
  value: number;
  targetSnapshot: number;
  completed: boolean;
  updatedAt: string;
}

export interface StreakFreeze {
  dateKey: string;
  reason?: string;
  updatedAt?: string;
}

export interface AppSettings {
  key: string;
  value: string;
  updatedAt?: string;
}

export const HabitSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
  subtitle: z.string().max(200).optional(),
  category: z.enum(['code', 'body', 'mind', 'career']),
  kind: z.enum(['boolean', 'numeric', 'metric']),
  target: z.number().finite().positive(),
  step: z.number().finite().positive(),
  unit: z.string().min(1).max(20),
  scheduleDays: z.array(z.number().int().min(0).max(6)).min(1),
  presetGroup: z.enum(['daily_6h', 'bridge_4h', 'full_6h', 'wfh_3h', 'routine_24h', 'fiverr_2_5h', 'custom']),
  sortOrder: z.number().int().min(0),
  archivedAt: z.string().optional(),
});

export const DailyLogSchema = z.object({
  id: z.string().min(1),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  habitId: z.string().min(1),
  value: z.number().finite().min(0),
  targetSnapshot: z.number().finite().positive(),
  completed: z.boolean(),
  updatedAt: z.string().min(1),
});

export const StreakFreezeSchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().max(160).optional(),
});

export const AppSettingsSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
});

export const BackupPayloadSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().min(1),
  habits: z.array(HabitSchema),
  dailyLogs: z.array(DailyLogSchema),
  freezes: z.array(StreakFreezeSchema),
  settings: z.array(AppSettingsSchema),
});

export type BackupPayload = z.infer<typeof BackupPayloadSchema>;

export interface BackupDryRunResult {
  ok: true;
  payload: BackupPayload;
  summary: {
    habitsCount: number;
    logsCount: number;
    freezesCount: number;
  };
}

export interface BackupDryRunError {
  ok: false;
  error: string;
}

export function parseBackupJson(rawText: string): BackupDryRunResult | BackupDryRunError {
  try {
    const parsed: unknown = JSON.parse(rawText);
    const result = BackupPayloadSchema.safeParse(parsed);
    if (!result.success) {
      const first = result.error.issues[0];
      const path = first?.path.join('.') || 'root';
      return {
        ok: false,
        error: `Invalid backup schema at "${path}": ${first?.message ?? 'Validation failed'}`,
      };
    }
    return {
      ok: true,
      payload: result.data,
      summary: {
        habitsCount: result.data.habits.length,
        logsCount: result.data.dailyLogs.length,
        freezesCount: result.data.freezes.length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Malformed JSON: ${err.message}` : 'Malformed JSON file',
    };
  }
}
