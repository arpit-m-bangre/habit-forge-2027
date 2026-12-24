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
  archiveHabit,
  db,
  deleteHabitPermanently,
  ensureSeeded,
  reorderHabits,
  restoreHabit,
  saveHabit,
  switchPresetMode,
  toggleGraceShield,
  upsertDailyLog,
} from '../db/database.ts';
import type { DailyLog, Habit, PresetKey } from '../db/schema.ts';
import { toLocalDateKey } from '../domain/date.ts';

export type AppView = 'today' | 'analytics' | 'vault';
export type ThemeMode = 'dark' | 'light';

export interface ToastNotice {
  id: string;
  message: string;
  undoHabitId?: string;
}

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
  actions: {
    logHabitValue: (habit: Habit, dateKey: string, nextValue: number) => Promise<void>;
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
  };
}

const HabitContext = createContext<HabitContextValue | null>(null);

function readInitialView(): AppView {
  try {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view');
    if (v === 'today' || v === 'analytics' || v === 'vault') return v;
  } catch {
    // ignore URL errors in non-browser tests
  }
  return 'today';
}

function readInitialDate(fallbackToday: string): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const d = params.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  } catch {
    // ignore
  }
  return fallbackToday;
}

function readInitialTheme(): ThemeMode {
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  } catch {
    // ignore
  }
  return 'dark';
}

export function HabitProvider({ children }: { children: ReactNode }) {
  const [todayKey, setTodayKey] = useState<string>(() => toLocalDateKey());
  const [selectedDate, setSelectedDateState] = useState<string>(() =>
    readInitialDate(toLocalDateKey()),
  );
  const [activeView, setActiveViewState] = useState<AppView>(() => readInitialView());
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme());
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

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

  // Midnight local-calendar rollover watcher
  useEffect(() => {
    const syncMidnight = () => {
      const fresh = toLocalDateKey();
      setTodayKey((prev) => {
        if (prev !== fresh) {
          setSelectedDateState((cur) => (cur === prev ? fresh : cur));
        }
        return fresh;
      });
    };

    const timer = window.setInterval(syncMidnight, 60_000);
    document.addEventListener('visibilitychange', syncMidnight);
    return () => {
      window.clearInterval(timer);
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
      setSelectedDateState(dateKey);
      syncUrl(activeView, dateKey);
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

  const activePreset = (presetSetting?.value as PresetKey | undefined) ?? 'bridge_4h';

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

  const logHabitValue = useCallback(async (habit: Habit, dateKey: string, nextValue: number) => {
    await upsertDailyLog(habit, dateKey, nextValue, db);
  }, []);

  const toggleBooleanHabit = useCallback(
    async (habit: Habit, dateKey: string) => {
      const existing = logsByDateAndHabit.get(`${dateKey}:${habit.id}`);
      const currentlyDone = Boolean(existing?.completed || (existing && existing.value >= habit.target));
      await upsertDailyLog(habit, dateKey, currentlyDone ? 0 : habit.target, db);
    },
    [logsByDateAndHabit],
  );

  const selectPreset = useCallback(async (preset: PresetKey) => {
    await switchPresetMode(preset, db);
    setToast({ id: crypto.randomUUID(), message: 'Routine mode updated cleanly.' });
  }, []);

  const toggleShield = useCallback(async (dateKey: string) => {
    const res = await toggleGraceShield(dateKey, 'Protected recovery day', db);
    if (res.error) {
      setToast({ id: crypto.randomUUID(), message: res.error });
    } else if (res.active) {
      setToast({ id: crypto.randomUUID(), message: `Grace Shield activated for ${dateKey}.` });
    } else {
      setToast({ id: crypto.randomUUID(), message: `Grace Shield removed for ${dateKey}.` });
    }
  }, []);

  const saveHabitForm = useCallback(
    async (input: Omit<Habit, 'id' | 'sortOrder'> & { id?: string; sortOrder?: number }) => {
      await saveHabit(input, db);
      setIsFormOpen(false);
      setEditingHabit(null);
      setToast({
        id: crypto.randomUUID(),
        message: input.id ? 'Habit changes saved.' : 'New habit added to ledger.',
      });
    },
    [],
  );

  const archiveWithUndo = useCallback(async (habit: Habit) => {
    await archiveHabit(habit.id, db);
    setToast({
      id: crypto.randomUUID(),
      message: `Archived "${habit.title}".`,
      undoHabitId: habit.id,
    });
  }, []);

  const undoArchive = useCallback(async (habitId: string) => {
    await restoreHabit(habitId, db);
    setToast(null);
  }, []);

  const restoreArchived = useCallback(async (habitId: string) => {
    await restoreHabit(habitId, db);
    setToast({ id: crypto.randomUUID(), message: 'Habit restored to active ledger.' });
  }, []);

  const deleteHabit = useCallback(async (habitId: string) => {
    await deleteHabitPermanently(habitId, db);
    setToast({ id: crypto.randomUUID(), message: 'Habit and its logs removed permanently.' });
  }, []);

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
    },
    [activeHabits],
  );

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
      actions: {
        logHabitValue,
        toggleBooleanHabit,
        selectPreset,
        toggleShield,
        saveHabitForm,
        archiveWithUndo,
        undoArchive,
        restoreArchived,
        deleteHabit,
        moveHabitOrder,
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
      logHabitValue,
      toggleBooleanHabit,
      selectPreset,
      toggleShield,
      saveHabitForm,
      archiveWithUndo,
      undoArchive,
      restoreArchived,
      deleteHabit,
      moveHabitOrder,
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
