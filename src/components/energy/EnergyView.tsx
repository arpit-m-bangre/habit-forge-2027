import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  EyeOff,
  Flame,
  Lock,
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  build14DayTrend,
  build24HourRadar,
  build30DayHeatmap,
  computeEnergyStats,
  computeLiveStreakSeconds,
  computeResetGapStats,
  ENERGY_GUIDE_SECTIONS,
  ENERGY_MILESTONES,
  formatCompactDuration,
  formatDateTimeAmPm,
  formatDurationParts,
  getBestStreakSeconds,
  getNextMilestoneProgress,
  hashPin,
  RESCUE_CHECKLIST,
  toLocalDateTimeInputValue,
  TRIGGER_OPTIONS,
  type DailyEnergyMood,
  type EnergyEvent,
  type EnergyTrigger,
} from '../../domain/energy.ts';
import {
  CleanHeatmap30d,
  HourlyRiskRadar,
  MilestoneRing,
  TrendChart14d,
} from './EnergyVisuals.tsx';

const RESCUE_TOTAL_SEC = 90;
const INHALE_SEC = 4;
const CYCLE_SEC = 10; // 4s inhale + 6s slow exhale (zero breath holds)

export function EnergyView() {
  const { todayKey, energyState, setActiveView, actions } = useHabits();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [unlocked, setUnlocked] = useState<boolean>(() => !energyState.privacyLockEnabled);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');

  // Modals / Drawers
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTimeInput, setResetTimeInput] = useState(() => toLocalDateTimeInputValue());
  const [resetTrigger, setResetTrigger] = useState<EnergyTrigger>('late_night');
  const [resetNote, setResetNote] = useState('');

  const [showStartModal, setShowStartModal] = useState(false);
  const [startTimeInput, setStartTimeInput] = useState(() => toLocalDateTimeInputValue());

  const [showUrgeModal, setShowUrgeModal] = useState(false);
  const [urgeTrigger, setUrgeTrigger] = useState<EnergyTrigger>('scrolling');
  const [urgeNote, setUrgeNote] = useState('');

  const [showPinModal, setShowPinModal] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinSetupError, setPinSetupError] = useState('');

  // 90s Urge Rescue Timer
  const [showRescue, setShowRescue] = useState(false);
  const [rescueRunning, setRescueRunning] = useState(false);
  const [rescueElapsed, setRescueElapsed] = useState(0);
  const [rescueChecked, setRescueChecked] = useState<Record<number, boolean>>({});

  // Guide Accordion & History Filter
  const [openGuideId, setOpenGuideId] = useState<string>('playbook');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'urge_surfed' | 'reset'>('all');

  // Lock state sync when privacyLockEnabled toggles off/on
  useEffect(() => {
    if (!energyState.privacyLockEnabled) {
      setUnlocked(true);
    }
  }, [energyState.privacyLockEnabled]);

  // Auto-lock when browser tab becomes hidden
  useEffect(() => {
    if (!energyState.privacyLockEnabled) return;
    const onVisibility = () => {
      if (document.hidden) {
        setUnlocked(false);
        setPinAttempt('');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [energyState.privacyLockEnabled]);

  // Quick Hide on Escape (when no modal is open)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showResetModal) {
        setShowResetModal(false);
      } else if (showStartModal) {
        setShowStartModal(false);
      } else if (showUrgeModal) {
        setShowUrgeModal(false);
      } else if (showPinModal) {
        setShowPinModal(false);
      } else if (showRescue) {
        setShowRescue(false);
        setRescueRunning(false);
      } else {
        setActiveView('today');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showResetModal, showStartModal, showUrgeModal, showPinModal, showRescue, setActiveView]);

  // Live 1s streak ticker
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // 90s rescue ticker
  useEffect(() => {
    if (!rescueRunning) return;
    const id = window.setInterval(() => {
      setRescueElapsed((prev) => {
        if (prev + 1 >= RESCUE_TOTAL_SEC) {
          setRescueRunning(false);
          return RESCUE_TOTAL_SEC;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [rescueRunning]);

  const liveSec = computeLiveStreakSeconds(energyState.streakStartIso, nowMs);
  const parts = formatDurationParts(liveSec);
  const bestSec = getBestStreakSeconds(energyState, liveSec);
  const liveDays = Math.floor(liveSec / 86_400);
  const pledgedToday = energyState.dailyPledgeDates.includes(todayKey);

  const stats = useMemo(
    () => computeEnergyStats(energyState.events, todayKey, nowMs),
    [energyState.events, todayKey, nowMs],
  );
  const nextMilestone = useMemo(() => getNextMilestoneProgress(liveSec), [liveSec]);
  const heatmap30 = useMemo(
    () => build30DayHeatmap(energyState, todayKey),
    [energyState, todayKey],
  );
  const radar24 = useMemo(() => build24HourRadar(energyState.events), [energyState.events]);
  const trend14 = useMemo(() => build14DayTrend(energyState, todayKey), [energyState, todayKey]);
  const gapStats = useMemo(() => computeResetGapStats(energyState.events), [energyState.events]);

  const maxWindowCount = Math.max(1, ...stats.windows.map((w) => w.count));
  const maxTriggerCount = Math.max(1, ...stats.topTriggers.map((t) => t.count));

  const recentEvents = useMemo(
    () =>
      [...energyState.events].sort(
        (a, b) => Date.parse(b.timestampIso) - Date.parse(a.timestampIso),
      ),
    [energyState.events],
  );
  const filteredEvents = useMemo(
    () =>
      historyFilter === 'all'
        ? recentEvents
        : recentEvents.filter((ev) => ev.kind === historyFilter),
    [recentEvents, historyFilter],
  );
  const todayMood = energyState.dailyStates?.[todayKey];

  const triggerLabel = (key?: EnergyTrigger) =>
    TRIGGER_OPTIONS.find((t) => t.key === key)?.label ?? null;

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!energyState.pinHash) {
      setUnlocked(true);
      return;
    }
    const hashed = await hashPin(pinAttempt);
    if (hashed === energyState.pinHash) {
      setUnlocked(true);
      setPinAttempt('');
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Try again.');
    }
  };

  const handleStartNow = async () => {
    const nowIso = new Date().toISOString();
    await actions.saveEnergyState({
      ...energyState,
      streakStartIso: nowIso,
    });
  };

  const handleSaveStartTime = async (e: FormEvent) => {
    e.preventDefault();
    const dt = new Date(startTimeInput);
    if (Number.isNaN(dt.getTime())) return;
    await actions.saveEnergyState({
      ...energyState,
      streakStartIso: dt.toISOString(),
    });
    setShowStartModal(false);
  };

  const handleTogglePledge = async () => {
    const exists = energyState.dailyPledgeDates.includes(todayKey);
    const nextDates = exists
      ? energyState.dailyPledgeDates.filter((d) => d !== todayKey)
      : [...energyState.dailyPledgeDates, todayKey].sort();
    await actions.saveEnergyState({
      ...energyState,
      dailyPledgeDates: nextDates,
    });
  };

  const handleSetDailyMood = async (mood: DailyEnergyMood) => {
    const nextStates: Record<string, DailyEnergyMood> = { ...(energyState.dailyStates ?? {}) };
    if (nextStates[todayKey] === mood) {
      delete nextStates[todayKey];
    } else {
      nextStates[todayKey] = mood;
    }
    await actions.saveEnergyState({
      ...energyState,
      dailyStates: nextStates,
    });
  };

  const handleSaveUrgeSurfed = async (e: FormEvent) => {
    e.preventDefault();
    const ev: EnergyEvent = {
      id: `ev_${crypto.randomUUID().slice(0, 8)}`,
      timestampIso: new Date().toISOString(),
      kind: 'urge_surfed',
      trigger: urgeTrigger,
      note: urgeNote.trim() || undefined,
    };
    await actions.saveEnergyState({
      ...energyState,
      streakStartIso: energyState.streakStartIso ?? ev.timestampIso,
      events: [ev, ...energyState.events],
    });
    setUrgeNote('');
    setShowUrgeModal(false);
  };

  const handleSaveReset = async (e: FormEvent) => {
    e.preventDefault();
    const dt = new Date(resetTimeInput);
    const iso = Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
    const nextBest = Math.max(energyState.bestStreakSec, liveSec);
    const ev: EnergyEvent = {
      id: `ev_${crypto.randomUUID().slice(0, 8)}`,
      timestampIso: iso,
      kind: 'reset',
      trigger: resetTrigger,
      note: resetNote.trim() || undefined,
    };
    await actions.saveEnergyState({
      ...energyState,
      streakStartIso: iso,
      bestStreakSec: nextBest,
      events: [ev, ...energyState.events],
    });
    setResetNote('');
    setShowResetModal(false);
  };

  const handleDeleteEvent = async (eventId: string) => {
    await actions.saveEnergyState({
      ...energyState,
      events: energyState.events.filter((ev) => ev.id !== eventId),
    });
  };

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newPin.trim();
    if (!/^\d{4}$/.test(clean)) {
      setPinSetupError('Enter exactly 4 digits.');
      return;
    }
    if (clean !== confirmPin.trim()) {
      setPinSetupError('PIN confirmation does not match.');
      return;
    }
    const digest = await hashPin(clean);
    await actions.saveEnergyState({
      ...energyState,
      privacyLockEnabled: true,
      pinHash: digest,
    });
    setNewPin('');
    setConfirmPin('');
    setPinSetupError('');
    setShowPinModal(false);
  };

  const handleDisablePin = async () => {
    await actions.saveEnergyState({
      ...energyState,
      privacyLockEnabled: false,
      pinHash: undefined,
    });
    setUnlocked(true);
    setShowPinModal(false);
  };

  const rescueRemaining = Math.max(0, RESCUE_TOTAL_SEC - rescueElapsed);
  const cyclePos = rescueElapsed % CYCLE_SEC;
  const isInhale = cyclePos < INHALE_SEC;
  const breathScale =
    rescueElapsed >= RESCUE_TOTAL_SEC
      ? 1
      : isInhale
        ? 0.72 + (cyclePos / INHALE_SEC) * 0.28
        : 1 - ((cyclePos - INHALE_SEC) / (CYCLE_SEC - INHALE_SEC)) * 0.28;

  // Privacy Lock Gate
  if (energyState.privacyLockEnabled && !unlocked) {
    return (
      <section
        aria-label="Protected Energy Log"
        className="studio-panel mx-auto max-w-md rounded-[var(--radius-lg)] border p-6 sm:p-8 text-center"
      >
        <span
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]"
          aria-hidden="true"
        >
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="font-display mt-4 text-xl font-bold text-[var(--text-primary)]">
          Energy &amp; Focus Log
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Protected view &bull; Enter 4-digit PIN to open
        </p>

        <form onSubmit={(e) => void handleUnlock(e)} className="mt-5 space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            aria-label="4-digit privacy PIN"
            value={pinAttempt}
            onChange={(e) => {
              setPinAttempt(e.target.value.replace(/\D/g, '').slice(0, 4));
              setPinError('');
            }}
            placeholder="••••"
            className="font-mono tabular h-12 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-center text-xl tracking-[0.5em] text-[var(--text-primary)]"
          />
          {pinError ? (
            <p role="alert" className="text-sm font-medium text-[var(--danger-primary)]">
              {pinError}
            </p>
          ) : null}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setActiveView('today')}
              className="interactive-surface min-h-[44px] flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
            >
              Back to Today
            </button>
            <button
              type="submit"
              className="interactive-surface hover-glow-accent min-h-[44px] flex-1 rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
            >
              Unlock
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Discreet Header + Privacy Controls */}
      <section className="studio-panel hero-spotlight rounded-[var(--radius-lg)] border p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Energy &amp; Discipline
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Calm focus &bull; Clean streak &bull; Objective pattern tracking
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setNewPin('');
                setConfirmPin('');
                setPinSetupError('');
                setShowPinModal(true);
              }}
              className="interactive-surface inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 text-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {energyState.privacyLockEnabled ? (
                <Lock className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              ) : (
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{energyState.privacyLockEnabled ? 'PIN On' : 'Set PIN'}</span>
            </button>

            {energyState.privacyLockEnabled ? (
              <button
                type="button"
                onClick={() => {
                  setUnlocked(false);
                  setPinAttempt('');
                }}
                aria-label="Lock Energy view"
                className="interactive-surface inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 text-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lock</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setActiveView('today')}
              aria-label="Hide and return to Today"
              title="Quick hide (Esc)"
              className="interactive-surface inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 text-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide</span>
            </button>
          </div>
        </div>

        {/* Live Clean Streak Clock + Next-Milestone Ring */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {[
              { value: parts.days, label: 'Days' },
              { value: String(parts.hours).padStart(2, '0'), label: 'Hours' },
              { value: String(parts.minutes).padStart(2, '0'), label: 'Min' },
              { value: String(parts.seconds).padStart(2, '0'), label: 'Sec' },
            ].map((cell) => (
              <div
                key={cell.label}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-2 py-3 sm:py-4 text-center"
              >
                <div className="font-mono tabular text-2xl sm:text-4xl font-bold text-[var(--text-primary)]">
                  {cell.value}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[var(--text-muted)]">
                  {cell.label}
                </div>
              </div>
            ))}
          </div>

          <MilestoneRing info={nextMilestone} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Flame className="h-4 w-4 text-[var(--focus-spark)]" aria-hidden="true" />
              Best: {formatCompactDuration(bestSec)}
            </span>
            {energyState.streakStartIso ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Started {formatDateTimeAmPm(energyState.streakStartIso)}
              </span>
            ) : (
              <span className="text-[var(--text-muted)]">Timer not started yet</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const dt = energyState.streakStartIso
                ? new Date(energyState.streakStartIso)
                : new Date();
              setStartTimeInput(toLocalDateTimeInputValue(dt));
              setShowStartModal(true);
            }}
            className="text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            {energyState.streakStartIso ? 'Edit start time' : 'Set start time'}
          </button>
        </div>

        {/* Action Row */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {!energyState.streakStartIso ? (
            <button
              type="button"
              onClick={() => void handleStartNow()}
              className="interactive-surface hover-glow-accent inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--text-on-accent)]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Clean Streak</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void handleTogglePledge()}
            aria-pressed={pledgedToday}
            className={`interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold ${
              pledgedToday
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{pledgedToday ? 'Daily Pledge Signed' : 'Daily Pledge'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowUrgeModal(true)}
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            <span>Urge Surfed (+1)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRescueElapsed(0);
              setRescueRunning(true);
              setShowRescue(true);
            }}
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--focus-spark)]/50 bg-[var(--focus-spark-soft)] px-4 text-sm font-semibold text-[var(--focus-spark)]"
          >
            <Wind className="h-4 w-4" aria-hidden="true" />
            <span>90s Rescue</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setResetTimeInput(toLocalDateTimeInputValue());
              setShowResetModal(true);
            }}
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--danger-primary)]/50 hover:text-[var(--danger-primary)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Log Reset</span>
          </button>
        </div>

        {/* 1-Tap Daily State Check */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)]/70 pt-3.5">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Today state:</span>
          {([
            { key: 'calm', label: 'Calm' },
            { key: 'steady', label: 'Steady' },
            { key: 'tense', label: 'Tense' },
          ] as { key: DailyEnergyMood; label: string }[]).map((opt) => {
            const active = todayMood === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => void handleSetDailyMood(opt.key)}
                aria-pressed={active}
                className={`interactive-surface min-h-[34px] rounded-full border px-3 text-xs font-semibold ${
                  active
                    ? opt.key === 'tense'
                      ? 'border-[var(--focus-spark)] bg-[var(--focus-spark-soft)] text-[var(--focus-spark)]'
                      : 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Inline 90s Urge Rescue Card (Zero Breath Holds) */}
      {showRescue ? (
        <section
          aria-label="90-second calm rescue"
          className="studio-panel rounded-[var(--radius-lg)] border border-[var(--focus-spark)]/50 p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                90s Calm Breath Rescue
              </h3>
              <p className="text-sm text-[var(--text-muted)]">
                Smooth pacing: 4s gentle inhale &rarr; 6s slow exhale (zero holds)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowRescue(false);
                setRescueRunning(false);
              }}
              aria-label="Close rescue timer"
              className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex flex-col items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 p-5 text-center">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-[var(--accent-primary)]/50 bg-[var(--accent-soft)]/50 transition-transform duration-700 ease-in-out"
                style={{ transform: `scale(${breathScale})` }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full border border-[var(--focus-spark)]/60 bg-[var(--focus-spark-soft)]/50 transition-transform duration-700 ease-in-out"
                style={{ transform: `scale(${breathScale})` }}
              />
              <span className="font-mono tabular relative z-10 text-3xl font-bold text-[var(--text-primary)]">
                {rescueRemaining}s
              </span>
            </div>
            <div className="font-display text-base font-semibold text-[var(--text-primary)]">
              {rescueElapsed >= RESCUE_TOTAL_SEC
                ? 'Complete — Well done'
                : isInhale
                  ? `Gentle Inhale (${INHALE_SEC - cyclePos}s)`
                  : `Slow Exhale (${CYCLE_SEC - cyclePos}s)`}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRescueRunning((r) => !r)}
                className="interactive-surface inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--focus-spark)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                {rescueRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{rescueRunning ? 'Pause' : rescueRemaining === 0 ? 'Restart' : 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRescueElapsed(0);
                  setRescueRunning(false);
                }}
                className="interactive-surface inline-flex min-h-[40px] items-center rounded-full border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
              >
                Reset
              </button>
            </div>
          </div>

          <ul className="mt-4 space-y-2">
            {RESCUE_CHECKLIST.map((item, idx) => {
              const checked = Boolean(rescueChecked[idx]);
              return (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() =>
                      setRescueChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className={`flex min-h-[40px] w-full items-center gap-3 rounded-[var(--radius-sm)] border px-3 py-2 text-left text-sm ${
                      checked
                        ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-soft)]/40 text-[var(--text-secondary)] line-through'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border ${
                        checked
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{item}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Count Summary */}
      <section aria-label="Reset and urge counts" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="studio-panel rounded-[var(--radius-lg)] border p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Resets Today</div>
          <div className="font-mono tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {stats.resetsToday}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">All-time: {stats.resetsAll}</div>
        </div>

        <div className="studio-panel rounded-[var(--radius-lg)] border p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Last 7 Days</div>
          <div className="font-mono tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {stats.resets7d}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">Reset count</div>
        </div>

        <div className="studio-panel rounded-[var(--radius-lg)] border p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">This Month</div>
          <div className="font-mono tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {stats.resetsMonth}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">Reset count</div>
        </div>

        <div className="studio-panel rounded-[var(--radius-lg)] border p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Urges Won</div>
          <div className="font-mono tabular mt-1 text-2xl font-bold text-[var(--accent-primary)]">
            {stats.urgesAll}
          </div>
          <div className="tabular mt-0.5 text-xs text-[var(--text-muted)]">
            {stats.winRatePct}% hold rate
          </div>
        </div>
      </section>

      {/* Visual Consistency Heatmap */}
      <CleanHeatmap30d
        cells={heatmap30.cells}
        cleanDays={heatmap30.cleanDays}
        trackedDays={heatmap30.trackedDays}
      />

      {/* 24-Hour Risk Radar & 14-Day Trend */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <HourlyRiskRadar
          buckets={radar24.buckets}
          peakResetHour={radar24.peakResetHour}
          peakResetCount={radar24.peakResetCount}
        />
        <TrendChart14d
          points={trend14}
          gapStats={gapStats}
          cleanDays30={heatmap30.cleanDays}
        />
      </div>

      {/* AM/PM Risk Windows & Top Triggers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="studio-panel rounded-[var(--radius-lg)] border p-5">
          <div className="mb-3.5 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--focus-spark)]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Time Windows (AM/PM)
            </h3>
          </div>
          <div className="space-y-3">
            {stats.windows.map((w) => {
              const pct = stats.resetsAll > 0 ? Math.round((w.count / maxWindowCount) * 100) : 0;
              return (
                <div key={w.key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[var(--text-primary)]">
                      {w.label}{' '}
                      <span className="font-mono text-xs text-[var(--text-muted)]">{w.range}</span>
                    </span>
                    <span className="font-mono tabular font-semibold text-[var(--text-secondary)]">
                      {w.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="progress-fill h-full w-full rounded-full bg-[var(--focus-spark)]"
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="studio-panel rounded-[var(--radius-lg)] border p-5">
          <h3 className="font-display mb-3.5 text-base font-bold text-[var(--text-primary)]">
            Top Triggers
          </h3>
          {stats.topTriggers.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No resets logged yet. Pattern bars appear automatically when events are recorded.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.topTriggers.map((t) => {
                const pct = Math.round((t.count / maxTriggerCount) * 100);
                return (
                  <div key={t.key} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[var(--text-primary)]">{t.label}</span>
                      <span className="font-mono tabular font-semibold text-[var(--text-secondary)]">
                        {t.count}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="progress-fill h-full w-full rounded-full bg-[var(--shield-primary)]"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Milestone Ladder */}
      <section className="studio-panel rounded-[var(--radius-lg)] border p-5">
        <div className="mb-3.5 flex items-center gap-2">
          <Award className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Milestones
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {ENERGY_MILESTONES.map((m) => {
            const targetSec = m.days * 86_400;
            const reached = liveDays >= m.days || bestSec >= targetSec;
            const pct = reached
              ? 100
              : Math.min(99, Math.round((Math.max(liveSec, bestSec) / targetSec) * 100));
            return (
              <div
                key={m.days}
                className={`rounded-[var(--radius-md)] border p-3 text-center ${
                  reached
                    ? 'border-[var(--accent-primary)]/70 bg-[var(--accent-soft)]/45'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60'
                }`}
              >
                <div
                  className={`font-display text-sm font-bold ${
                    reached ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {m.title}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-muted)]">{m.subtitle}</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
                    style={{ transform: `scaleX(${pct / 100})` }}
                  />
                </div>
                <div className="font-mono tabular mt-1 text-[0.7rem] font-semibold text-[var(--text-muted)]">
                  {pct}%
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Expandable 5-Section Practical Guide */}
      <section className="studio-panel rounded-[var(--radius-lg)] border p-5">
        <div className="mb-3.5 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Discipline &amp; Reset Guide
          </h3>
        </div>
        <div className="space-y-2.5">
          {ENERGY_GUIDE_SECTIONS.map((sec) => {
            const open = openGuideId === sec.id;
            return (
              <div
                key={sec.id}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60"
              >
                <button
                  type="button"
                  onClick={() => setOpenGuideId(open ? '' : sec.id)}
                  aria-expanded={open}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <div>
                    <div className="font-display text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                      {sec.title}
                    </div>
                    <div className="text-xs sm:text-sm text-[var(--text-muted)]">{sec.summary}</div>
                  </div>
                  {open ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                </button>
                {open ? (
                  <ul className="space-y-2 border-t border-[var(--border-subtle)] px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {sec.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Chronological History Log */}
      <section className="studio-panel rounded-[var(--radius-lg)] border p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Activity History ({recentEvents.length})
          </h3>
          <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
            {([
              { key: 'all', label: 'All' },
              { key: 'urge_surfed', label: 'Urges Won' },
              { key: 'reset', label: 'Resets' },
            ] as const).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setHistoryFilter(f.key)}
                aria-pressed={historyFilter === f.key}
                className={`min-h-[30px] rounded-full px-2.5 text-xs font-semibold ${
                  historyFilter === f.key
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {filteredEvents.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            {recentEvents.length === 0
              ? 'No events recorded yet. Log urges surfed or resets to track time patterns clearly.'
              : 'No events match this filter.'}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {filteredEvents.map((ev) => (
              <li key={ev.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        ev.kind === 'urge_surfed'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'bg-[var(--danger-soft)] text-[var(--danger-primary)]'
                      }`}
                    >
                      {ev.kind === 'urge_surfed' ? 'Urge Surfed' : 'Reset'}
                    </span>
                    <span className="font-mono tabular text-xs text-[var(--text-muted)]">
                      {formatDateTimeAmPm(ev.timestampIso)}
                    </span>
                    {triggerLabel(ev.trigger) ? (
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                        {triggerLabel(ev.trigger)}
                      </span>
                    ) : null}
                  </div>
                  {ev.note ? (
                    <p className="text-sm text-[var(--text-secondary)]">{ev.note}</p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteEvent(ev.id)}
                  aria-label={`Delete log entry from ${formatDateTimeAmPm(ev.timestampIso)}`}
                  className="interactive-surface inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--danger-primary)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Log Reset Modal */}
      {showResetModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <form
            onSubmit={(e) => void handleSaveReset(e)}
            className="studio-float w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 id="reset-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
                Log Reset (Zero Guilt)
              </h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                aria-label="Close reset dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label htmlFor="reset-time" className="mb-1 block text-sm font-semibold text-[var(--text-secondary)]">
                Date &amp; Time
              </label>
              <input
                id="reset-time"
                type="datetime-local"
                value={resetTimeInput}
                onChange={(e) => setResetTimeInput(e.target.value)}
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                Main Trigger
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TRIGGER_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setResetTrigger(opt.key)}
                    aria-pressed={resetTrigger === opt.key}
                    className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                      resetTrigger === opt.key
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="reset-note" className="mb-1 block text-sm font-semibold text-[var(--text-secondary)]">
                Lesson / Note (Optional)
              </label>
              <input
                id="reset-note"
                type="text"
                maxLength={240}
                value={resetNote}
                onChange={(e) => setResetNote(e.target.value)}
                placeholder="One calm change for next time…"
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[42px] rounded-full border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-full bg-[var(--focus-spark)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                Save &amp; Restart Clock
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Urge Surfed Modal */}
      {showUrgeModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="urge-modal-title"
        >
          <form
            onSubmit={(e) => void handleSaveUrgeSurfed(e)}
            className="studio-float w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 id="urge-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
                Log Urge Surfed (+1 Win)
              </h3>
              <button
                type="button"
                onClick={() => setShowUrgeModal(false)}
                aria-label="Close urge dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TRIGGER_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setUrgeTrigger(opt.key)}
                  aria-pressed={urgeTrigger === opt.key}
                  className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                    urgeTrigger === opt.key
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              maxLength={240}
              value={urgeNote}
              onChange={(e) => setUrgeNote(e.target.value)}
              placeholder="What helped you stay steady? (optional)"
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUrgeModal(false)}
                className="min-h-[42px] rounded-full border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                Record Win
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Edit Start Time Modal */}
      {showStartModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="start-modal-title"
        >
          <form
            onSubmit={(e) => void handleSaveStartTime(e)}
            className="studio-float w-full max-w-sm space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <h3 id="start-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
              Set Streak Start Time
            </h3>
            <input
              type="datetime-local"
              value={startTimeInput}
              onChange={(e) => setStartTimeInput(e.target.value)}
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowStartModal(false)}
                className="min-h-[42px] rounded-full border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                Save Start
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Privacy PIN Setup Modal */}
      {showPinModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-modal-title"
        >
          <form
            onSubmit={(e) => void handleSavePin(e)}
            className="studio-float w-full max-w-sm space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <h3 id="pin-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
              Privacy PIN Lock
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              Stored as a SHA-256 hash. Auto-locks when you leave or hide this tab.
            </p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              aria-label="New 4-digit PIN"
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinSetupError('');
              }}
              placeholder="New 4-digit PIN"
              className="font-mono h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              aria-label="Confirm 4-digit PIN"
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinSetupError('');
              }}
              placeholder="Confirm PIN"
              className="font-mono h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            />
            {pinSetupError ? (
              <p role="alert" className="text-sm text-[var(--danger-primary)]">
                {pinSetupError}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {energyState.privacyLockEnabled ? (
                <button
                  type="button"
                  onClick={() => void handleDisablePin()}
                  className="min-h-[40px] text-sm font-semibold text-[var(--danger-primary)]"
                >
                  Disable PIN
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="min-h-[40px] rounded-full border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
                >
                  Save PIN
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
