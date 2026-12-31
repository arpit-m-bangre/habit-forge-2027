import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  adjustDailyLogValue,
  archiveHabit,
  db,
  deleteHabitPermanently,
  ensureSeeded,
  LEDGER_MIN_DATE_KEY,
  reorderHabits,
  restoreHabit,
  saveHabit,
  switchPresetMode,
  toggleGraceShield,
  upsertDailyLog,
} from '../db/database.ts';
import type { DailyLog, Habit, PresetKey } from '../db/schema.ts';
import {
  BUDDY_SETTING_KEY,
  parseBuddyId,
  type BuddyId,
} from '../domain/buddies.ts';
import { toLocalDateKey } from '../domain/date.ts';
import { stepDecimal } from '../domain/decimal.ts';
import {
  ENERGY_SETTING_KEY,
  parseEnergyState,
  serializeEnergyState,
  type EnergyTrackerState,
} from '../domain/energy.ts';
import {
  elapsedToHabitIncrement,
  getElapsedSeconds,
  INITIAL_TIMER_STATE,
  pauseTimer,
  resetTimer,
  startTimer,
  type FocusTimerState,
} from '../domain/timer.ts';
import { useSync } from './SyncProvider.tsx';

export type AppView = 'today' | 'routine' | 'analytics' | 'energy' | 'vault';
export type ThemeMode = 'dark' | 'light';

export interface ToastNotice {
  id: string;
  message: string;
  undoHabitId?: string;
}

const TIMER_STORAGE_KEY = 'hf2027_focus_timer_v1';

interface HabitContextValue {
  ready: boolean;
  todayKey: string;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  activePreset: PresetKey;
  habits: Habit[];
  activeHabits: Habit[];
  archivedHabits: Habit[];
  allLogs: DailyLog[];
  logsByDateAndHabit: ReadonlyMap<string, DailyLog>;
  freezesSet: ReadonlySet<string>;
  toast: ToastNotice | null;
  dismissToast: () => void;
  editingHabit: Habit | null;
  isFormOpen: boolean;
  openCreateModal: () => void;
  openEditModal: (habit: Habit) => void;
  closeFormModal: () => void;
  timer: FocusTimerState;
  elapsedSec: number;
  energyState: EnergyTrackerState;
  buddyId: BuddyId;
  recentCheerMessage: string | null;
  gazeTarget: { x: number; y: number } | null;
  setGazeTarget: (pt: { x: number; y: number } | null) => void;
  actions: {
    logHabitValue: (habit: Habit, dateKey: string, nextValue: number) => Promise<void>;
    stepHabitValue: (habit: Habit, dateKey: string, delta: number) => Promise<void>;
    toggleBooleanHabit: (habit: Habit, dateKey: string) => Promise<void>;
    selectPreset: (preset: PresetKey) => Promise<void>;
    toggleShield: (dateKey: string) => Promise<void>;
    saveHabitForm: (
      input: Omit<Habit, 'id' | 'sortOrder'> & { id?: string; sortOrder?: number },
    ) => Promise<void>;
    archiveWithUndo: (habit: Habit) => Promise<void>;
    undoArchive: (habitId: string) => Promise<void>;
    restoreArchived: (habitId: string) => Promise<void>;
    deleteHabit: (habitId: string) => Promise<void>;
    moveHabitOrder: (habitId: string, direction: 'up' | 'down') => Promise<void>;
    startFocusHabit: (habit: Habit) => void;
    pauseFocusTimer: () => void;
    resetFocusTimer: () => void;
    commitFocusTimerToHabit: () => Promise<void>;
    saveEnergyState: (next: EnergyTrackerState) => Promise<void>;
    setBuddyId: (next: BuddyId) => Promise<void>;
  };
}

const HabitContext = createContext<HabitContextValue | null>(null);

function readInitialView(): AppView {
  try {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view');
    if (v === 'today' || v === 'routine' || v === 'analytics' || v === 'energy' || v === 'vault') {
      return v;
    }
  } catch {
    // ignore URL errors in non-browser tests
  }
  return 'today';
}

function clampTo2027(dateKey: string): string {
  return dateKey < LEDGER_MIN_DATE_KEY ? LEDGER_MIN_DATE_KEY : dateKey;
}

function getEffectiveTodayKey(): string {
  return clampTo2027(toLocalDateKey());
}

function readInitialDate(fallbackToday: string): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const d = params.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return clampTo2027(d);
  } catch {
    // ignore
  }
  return clampTo2027(fallbackToday);
}

function readInitialTheme(): ThemeMode {
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  } catch {
    // ignore
  }
  return 'light';
}

function readStoredTimer(): FocusTimerState {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return INITIAL_TIMER_STATE;
    const parsed = JSON.parse(raw) as Partial<FocusTimerState>;
    return {
      habitId: typeof parsed.habitId === 'string' ? parsed.habitId : null,
      running: Boolean(parsed.running),
      startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : null,
      accumulatedSec: typeof parsed.accumulatedSec === 'number' ? parsed.accumulatedSec : 0,
    };
  } catch {
    return INITIAL_TIMER_STATE;
  }
}

export function HabitProvider({ children }: { children: ReactNode }) {
  const { scheduleSync, notifyHabitDeleted, notifyFreezeRemoved } = useSync();
  const [todayKey, setTodayKey] = useState<string>(() => getEffectiveTodayKey());
  const [selectedDate, setSelectedDateState] = useState<string>(() =>
    readInitialDate(getEffectiveTodayKey()),
  );
  const [activeView, setActiveViewState] = useState<AppView>(() => readInitialView());
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme());
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [timer, setTimer] = useState<FocusTimerState>(() => readStoredTimer());
  const [elapsedSec, setElapsedSec] = useState<number>(() => getElapsedSeconds(readStoredTimer()));
  const [recentCheerMessage, setRecentCheerMessage] = useState<string | null>(null);
  const [gazeTarget, setGazeTarget] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    ensureSeeded(db)
      .then(() => {
        if (active) setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist timer & tick live clock every 1s while running
  useEffect(() => {
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // ignore storage errors
    }
    setElapsedSec(getElapsedSeconds(timer));
    if (!timer.running) return;
    const id = window.setInterval(() => {
      setElapsedSec(getElapsedSeconds(timer));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  // Clear cheer reaction after 3.5s
  useEffect(() => {
    if (!recentCheerMessage) return;
    const id = window.setTimeout(() => setRecentCheerMessage(null), 3500);
    return () => window.clearTimeout(id);
  }, [recentCheerMessage]);

  // Midnight local-calendar rollover watcher
  useEffect(() => {
    const syncMidnight = () => {
      const fresh = getEffectiveTodayKey();
      setTodayKey((prev) => {
        if (prev !== fresh) {
          setSelectedDateState((cur) => (cur === prev ? fresh : cur));
        }
        return fresh;
      });
    };

    const timerId = window.setInterval(syncMidnight, 60_000);
    document.addEventListener('visibilitychange', syncMidnight);
    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', syncMidnight);
    };
  }, []);

  // Auto-dismiss Undo / status toast after 5s
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const syncUrl = useCallback((view: AppView, dateKey: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', view);
      url.searchParams.set('date', dateKey);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore in test environments
    }
  }, []);

  const setSelectedDate = useCallback(
    (dateKey: string) => {
      const safeKey = clampTo2027(dateKey);
      setSelectedDateState(safeKey);
      syncUrl(activeView, safeKey);
    },
    [activeView, syncUrl],
  );

  const setActiveView = useCallback(
    (view: AppView) => {
      setActiveViewState(view);
      syncUrl(view, selectedDate);
    },
    [selectedDate, syncUrl],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      document.documentElement.style.colorScheme = next;
      try {
        localStorage.setItem('hf2027_theme', next);
      } catch {
        // ignore
      }
      const meta = document.getElementById('theme-color-meta');
      if (meta) {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim();
        if (bg) meta.setAttribute('content', bg);
      }
      return next;
    });
  }, []);

  const habits = useLiveQuery(() => db.habits.orderBy('sortOrder').toArray(), [], []) ?? [];
  const allLogs = useLiveQuery(() => db.dailyLogs.toArray(), [], []) ?? [];
  const freezes = useLiveQuery(() => db.freezes.toArray(), [], []) ?? [];
  const presetSetting = useLiveQuery(() => db.settings.get('active_preset'), [], undefined);
  const energySetting = useLiveQuery(() => db.settings.get(ENERGY_SETTING_KEY), [], undefined);
  const buddySetting = useLiveQuery(() => db.settings.get(BUDDY_SETTING_KEY), [], undefined);

  const energyState = useMemo(
    () => parseEnergyState(energySetting?.value),
    [energySetting?.value],
  );

  const buddyId = useMemo(
    () => parseBuddyId(buddySetting?.value),
    [buddySetting?.value],
  );

  const activePreset = (presetSetting?.value as PresetKey | undefined) ?? 'daily_6h';

  const activeHabits = useMemo(() => habits.filter((h) => !h.archivedAt), [habits]);
  const archivedHabits = useMemo(() => habits.filter((h) => Boolean(h.archivedAt)), [habits]);

  const logsByDateAndHabit = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const log of allLogs) {
      map.set(`${log.dateKey}:${log.habitId}`, log);
    }
    return map;
  }, [allLogs]);

  const freezesSet = useMemo(() => new Set(freezes.map((f) => f.dateKey)), [freezes]);

  const logHabitValue = useCallback(
    async (habit: Habit, dateKey: string, nextValue: number) => {
      const safeDate = clampTo2027(dateKey);
      const prev = logsByDateAndHabit.get(`${safeDate}:${habit.id}`)?.value ?? 0;
      const saved = await upsertDailyLog(habit, safeDate, nextValue, db);
      scheduleSync();
      if (saved.completed && saved.value > prev) {
        setRecentCheerMessage(`${habit.title} completed — crisp execution!`);
      } else if (saved.value > prev) {
        setRecentCheerMessage(`Logged ${saved.value} ${habit.unit} on ${habit.title}.`);
      }
    },
    [logsByDateAndHabit, scheduleSync],
  );

  const stepHabitValue = useCallback(
    async (habit: Habit, dateKey: string, delta: number) => {
      const safeDate = clampTo2027(dateKey);
      const { prev, saved } = await adjustDailyLogValue(habit, safeDate, delta, db);
      scheduleSync();
      if (saved.completed && saved.value > prev) {
        setRecentCheerMessage(`${habit.title} completed — crisp execution!`);
      } else if (saved.value > prev) {
        setRecentCheerMessage(`Logged ${saved.value} ${habit.unit} on ${habit.title}.`);
      }
    },
    [scheduleSync],
  );

  const toggleBooleanHabit = useCallback(
    async (habit: Habit, dateKey: string) => {
      const existing = logsByDateAndHabit.get(`${dateKey}:${habit.id}`);
      const currentlyDone = Boolean(existing?.completed || (existing && existing.value >= habit.target));
      await upsertDailyLog(habit, dateKey, currentlyDone ? 0 : habit.target, db);
      scheduleSync();
      if (!currentlyDone) {
        setRecentCheerMessage(`${habit.title} checked off cleanly!`);
      }
    },
    [logsByDateAndHabit, scheduleSync],
  );

  const selectPreset = useCallback(async (preset: PresetKey) => {
    await switchPresetMode(preset, db);
    scheduleSync();
    setToast({ id: crypto.randomUUID(), message: 'Routine mode updated cleanly.' });
  }, [scheduleSync]);

  const toggleShield = useCallback(async (dateKey: string) => {
    const res = await toggleGraceShield(dateKey, 'Protected recovery day', db);
    if (res.error) {
      setToast({ id: crypto.randomUUID(), message: res.error });
    } else if (res.active) {
      scheduleSync();
      setToast({ id: crypto.randomUUID(), message: `Grace Shield activated for ${dateKey}.` });
    } else {
      notifyFreezeRemoved(dateKey);
      scheduleSync();
      setToast({ id: crypto.randomUUID(), message: `Grace Shield removed for ${dateKey}.` });
    }
  }, [notifyFreezeRemoved, scheduleSync]);

  const saveHabitForm = useCallback(
    async (input: Omit<Habit, 'id' | 'sortOrder'> & { id?: string; sortOrder?: number }) => {
      await saveHabit(input, db);
      scheduleSync();
      setIsFormOpen(false);
      setEditingHabit(null);
      setToast({
        id: crypto.randomUUID(),
        message: input.id ? 'Habit changes saved.' : 'New habit added to ledger.',
      });
    },
    [scheduleSync],
  );

  const archiveWithUndo = useCallback(async (habit: Habit) => {
    await archiveHabit(habit.id, db);
    scheduleSync();
    setToast({
      id: crypto.randomUUID(),
      message: `Archived "${habit.title}".`,
      undoHabitId: habit.id,
    });
  }, [scheduleSync]);

  const undoArchive = useCallback(async (habitId: string) => {
    await restoreHabit(habitId, db);
    scheduleSync();
    setToast(null);
  }, [scheduleSync]);

  const restoreArchived = useCallback(async (habitId: string) => {
    await restoreHabit(habitId, db);
    scheduleSync();
    setToast({ id: crypto.randomUUID(), message: 'Habit restored to active ledger.' });
  }, [scheduleSync]);

  const deleteHabit = useCallback(async (habitId: string) => {
    await deleteHabitPermanently(habitId, db);
    notifyHabitDeleted(habitId);
    setToast({ id: crypto.randomUUID(), message: 'Habit and its logs removed permanently.' });
  }, [notifyHabitDeleted]);

  const moveHabitOrder = useCallback(
    async (habitId: string, direction: 'up' | 'down') => {
      const idx = activeHabits.findIndex((h) => h.id === habitId);
      if (idx < 0) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= activeHabits.length) return;
      const nextOrder = activeHabits.map((h) => h.id);
      const a = nextOrder[idx];
      const b = nextOrder[swapIdx];
      if (!a || !b) return;
      nextOrder[idx] = b;
      nextOrder[swapIdx] = a;
      await reorderHabits(nextOrder, db);
      scheduleSync();
    },
    [activeHabits, scheduleSync],
  );

  const startFocusHabit = useCallback((habit: Habit) => {
    setTimer((prev) => startTimer(prev, habit.id));
  }, []);

  const pauseFocusTimer = useCallback(() => {
    setTimer((prev) => pauseTimer(prev));
  }, []);

  const resetFocusTimer = useCallback(() => {
    setTimer(resetTimer());
  }, []);

  const saveEnergyState = useCallback(
    async (next: EnergyTrackerState) => {
      const nowIso = new Date().toISOString();
      await db.settings.put({
        key: ENERGY_SETTING_KEY,
        value: serializeEnergyState(next),
        updatedAt: nowIso,
      });
      scheduleSync();
    },
    [scheduleSync],
  );

  const setBuddyId = useCallback(
    async (next: BuddyId) => {
      const nowIso = new Date().toISOString();
      await db.settings.put({
        key: BUDDY_SETTING_KEY,
        value: next,
        updatedAt: nowIso,
      });
      scheduleSync();
    },
    [scheduleSync],
  );

  const commitFocusTimerToHabit = useCallback(async () => {
    if (!timer.habitId) return;
    const habit = activeHabits.find((h) => h.id === timer.habitId);
    if (!habit) {
      setTimer(resetTimer());
      return;
    }
    const totalSec = getElapsedSeconds(timer);
    const inc = elapsedToHabitIncrement(totalSec, habit.unit, habit.step);
    const appliedInc = inc > 0 ? inc : habit.step;
    const currentVal = logsByDateAndHabit.get(`${selectedDate}:${habit.id}`)?.value ?? 0;
    const nextVal = stepDecimal(currentVal, appliedInc, 0, 999);
    await upsertDailyLog(habit, selectedDate, nextVal, db);
    scheduleSync();
    setTimer(resetTimer());
    setRecentCheerMessage(`Banked +${appliedInc} ${habit.unit} into ${habit.title}!`);
    setToast({
      id: crypto.randomUUID(),
      message: `Logged +${appliedInc} ${habit.unit} to "${habit.title}".`,
    });
  }, [timer, activeHabits, logsByDateAndHabit, selectedDate, scheduleSync]);

  const value: HabitContextValue = useMemo(
    () => ({
      ready,
      todayKey,
      selectedDate,
      setSelectedDate,
      activeView,
      setActiveView,
      theme,
      toggleTheme,
      activePreset,
      habits,
      activeHabits,
      archivedHabits,
      allLogs,
      logsByDateAndHabit,
      freezesSet,
      toast,
      dismissToast: () => setToast(null),
      editingHabit,
      isFormOpen,
      openCreateModal: () => {
        setEditingHabit(null);
        setIsFormOpen(true);
      },
      openEditModal: (habit: Habit) => {
        setEditingHabit(habit);
        setIsFormOpen(true);
      },
      closeFormModal: () => {
        setIsFormOpen(false);
        setEditingHabit(null);
      },
      timer,
      elapsedSec,
      energyState,
      buddyId,
      recentCheerMessage,
      gazeTarget,
      setGazeTarget,
      actions: {
        logHabitValue,
        stepHabitValue,
        toggleBooleanHabit,
        selectPreset,
        toggleShield,
        saveHabitForm,
        archiveWithUndo,
        undoArchive,
        restoreArchived,
        deleteHabit,
        moveHabitOrder,
        startFocusHabit,
        pauseFocusTimer,
        resetFocusTimer,
        commitFocusTimerToHabit,
        saveEnergyState,
        setBuddyId,
      },
    }),
    [
      ready,
      todayKey,
      selectedDate,
      setSelectedDate,
      activeView,
      setActiveView,
      theme,
      toggleTheme,
      activePreset,
      habits,
      activeHabits,
      archivedHabits,
      allLogs,
      logsByDateAndHabit,
      freezesSet,
      toast,
      editingHabit,
      isFormOpen,
      timer,
      elapsedSec,
      energyState,
      buddyId,
      recentCheerMessage,
      gazeTarget,
      logHabitValue,
      stepHabitValue,
      toggleBooleanHabit,
      selectPreset,
      toggleShield,
      saveHabitForm,
      archiveWithUndo,
      undoArchive,
      restoreArchived,
      deleteHabit,
      moveHabitOrder,
      startFocusHabit,
      pauseFocusTimer,
      resetFocusTimer,
      commitFocusTimerToHabit,
      saveEnergyState,
      setBuddyId,
    ],
  );

  return <HabitContext value={value}>{children}</HabitContext>;
}

export function useHabits(): HabitContextValue {
  const ctx = use(HabitContext);
  if (!ctx) {
    throw new Error('useHabits must be used inside HabitProvider');
  }
  return ctx;
}
