import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import { isScheduledOn } from '../../domain/date.ts';
import { computePupilOffset, deriveBuddyState, type BuddyMood } from '../../domain/buddyFsm.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';
import { formatTimerClock } from '../../domain/timer.ts';

export function StudyBuddyPod() {
  const {
    selectedDate,
    activeHabits,
    logsByDateAndHabit,
    freezesSet,
    timer,
    elapsedSec,
    recentCheerMessage,
    gazeTarget,
    actions,
  } = useHabits();

  const svgRef = useRef<SVGSVGElement>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [tipRequested, setTipRequested] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  // Track mouse gently via requestAnimationFrame when no card gaze override is active
  useEffect(() => {
    let rafId = 0;
    const onMove = (e: MouseEvent) => {
      if (document.hidden) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setPointer({ x: e.clientX, y: e.clientY });
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const scheduled = activeHabits.filter((h) => isScheduledOn(h.scheduleDays, selectedDate));
  let loggedHours = 0;
  let targetHours = 0;
  const remainingHabitTitles: string[] = [];

  for (const habit of scheduled) {
    const log = logsByDateAndHabit.get(`${selectedDate}:${habit.id}`);
    if (!isHabitCompletedForLog(habit, log)) {
      remainingHabitTitles.push(habit.title);
    }
    if (habit.unit === 'hrs' && !habit.id.includes('sleep')) {
      targetHours += log?.targetSnapshot ?? habit.target;
      if (log) loggedHours += log.value;
    }
  }

  const activeTimerHabit = timer.habitId
    ? activeHabits.find((h) => h.id === timer.habitId) ?? null
    : null;

  const buddy = deriveBuddyState({
    isTimerRunning: timer.running,
    activeTimerHabitTitle: activeTimerHabit?.title ?? null,
    recentCheerMessage,
    loggedHours,
    targetHours,
    isDayFrozen: freezesSet.has(selectedDate),
    currentHourLocal: new Date().getHours(),
    tipRequested,
    tipIndex,
    remainingHabitTitles,
  });

  // Compute pupil offset relative to SVG center
  const pupil = useMemo(() => {
    const target = gazeTarget ?? pointer;
    if (!target || !svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.45;
    return computePupilOffset(cx, cy, target.x, target.y, 4.0);
  }, [gazeTarget, pointer]);

  const progressPct = targetHours > 0 ? Math.min(1, loggedHours / targetHours) : 0;
  const ringCircumference = 2 * Math.PI * 19;
  const ringOffset = ringCircumference * (1 - progressPct);

  const handleBuddyClick = () => {
    if (!tipRequested) {
      setTipRequested(true);
    } else {
      setTipIndex((prev) => prev + 1);
    }
  };

  const renderMoodBadge = (mood: BuddyMood) => {
    if (mood === 'FOCUSING') return 'bg-[var(--focus-spark-soft)] text-[var(--focus-spark)]';
    if (mood === 'VICTORY_6H' || mood === 'CHEERING') {
      return 'bg-[var(--accent-soft)] text-[var(--accent-primary)]';
    }
    if (mood === 'SHIELDED') return 'bg-[var(--shield-soft)] text-[var(--shield-primary)]';
    return 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]';
  };

  return (
    <aside
      aria-label="Kavi study companion and focus timer"
      className="studio-panel hero-spotlight rounded-[var(--radius-lg)] border p-4 sm:p-5"
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-[0.8125rem] font-semibold ${renderMoodBadge(buddy.mood)}`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{buddy.headline}</span>
        </span>

        {/* Compact circular 6.0h progress ring */}
        <div className="flex items-center gap-2.5" title={`${loggedHours.toFixed(1)} of ${targetHours.toFixed(1)} hrs`}>
          <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
            <circle
              cx="23"
              cy="23"
              r="19"
              fill="none"
              stroke="var(--bg-subtle)"
              strokeWidth="4"
            />
            <circle
              cx="23"
              cy="23"
              r="19"
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 23 23)"
              className="ring-progress"
            />
          </svg>
          <div className="text-right">
            <div className="tabular text-sm font-bold text-[var(--text-primary)]">
              {loggedHours.toFixed(1)}h
            </div>
            <div className="tabular text-[0.8125rem] text-[var(--text-muted)]">
              / {targetHours.toFixed(1)}h
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 md:items-stretch lg:grid-cols-1">
        {/* Interactive SVG Character: "Kavi" */}
        <button
          type="button"
          onClick={handleBuddyClick}
          aria-label="Kavi study buddy — click for a study tip"
          className="interactive-surface group relative flex w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-3 hover:border-[var(--border-strong)]"
        >
          <svg
            ref={svgRef}
            viewBox="0 0 220 156"
            className="h-36 w-52 select-none"
            aria-hidden="true"
          >
            {/* Victory / Cheer Halo */}
            {buddy.mood === 'VICTORY_6H' || buddy.mood === 'CHEERING' ? (
              <circle
                cx="110"
                cy="68"
                r="52"
                fill="var(--buddy-halo)"
                opacity="0.22"
              />
            ) : null}

            {/* Desk Lamp on Left */}
            <path
              d="M32 132 L32 62 Q32 48 48 48 L56 48"
              fill="none"
              stroke="var(--buddy-lamp)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <polygon points="50,42 66,42 70,54 46,54" fill="var(--buddy-lamp)" />
            <polygon
              points="46,54 70,54 86,132 34,132"
              fill="var(--buddy-halo)"
              opacity={buddy.mood === 'RESTING' ? '0.06' : '0.16'}
            />

            {/* Character Body ("Kavi" the Scholarly Owl) */}
            <g className={buddy.mood === 'RESTING' ? '' : 'kavi-float'}>
              {/* Ears / Tufts */}
              <polygon points="78,42 88,26 96,42" fill="var(--buddy-body)" />
              <polygon points="142,42 132,26 124,42" fill="var(--buddy-body)" />

              {/* Head & Torso */}
              <rect x="74" y="36" width="72" height="78" rx="34" fill="var(--buddy-body)" />
              <ellipse cx="110" cy="92" rx="24" ry="22" fill="var(--buddy-belly)" opacity="0.92" />

              {/* Headphones during FOCUSING */}
              {buddy.mood === 'FOCUSING' ? (
                <g>
                  <path
                    d="M71 70 C71 32, 149 32, 149 70"
                    fill="none"
                    stroke="var(--focus-spark)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <rect x="65" y="62" width="10" height="22" rx="5" fill="var(--focus-spark)" />
                  <rect x="145" y="62" width="10" height="22" rx="5" fill="var(--focus-spark)" />
                </g>
              ) : null}

              {/* Raised Wing Celebration in CHEERING / VICTORY */}
              {buddy.mood === 'CHEERING' || buddy.mood === 'VICTORY_6H' ? (
                <g>
                  <ellipse cx="66" cy="76" rx="10" ry="18" transform="rotate(-32 66 76)" fill="var(--buddy-body)" />
                  <ellipse cx="154" cy="76" rx="10" ry="18" transform="rotate(32 154 76)" fill="var(--buddy-body)" />
                </g>
              ) : null}

              {/* Eyes & Spectacles */}
              {buddy.mood === 'RESTING' ? (
                <g stroke="var(--buddy-eye-bg)" strokeWidth="2.5" fill="none" strokeLinecap="round">
                  <path d="M88 68 Q95 73 102 68" />
                  <path d="M118 68 Q125 73 132 68" />
                  <text x="148" y="42" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-mono)" stroke="none">
                    zZ
                  </text>
                </g>
              ) : (
                <g className="kavi-blink">
                  <circle cx="95" cy="67" r="11" fill="var(--buddy-eye-bg)" />
                  <circle cx="125" cy="67" r="11" fill="var(--buddy-eye-bg)" />
                  <circle cx={95 + pupil.x} cy={67 + pupil.y} r="5" fill="var(--buddy-pupil)" />
                  <circle cx={125 + pupil.x} cy={67 + pupil.y} r="5" fill="var(--buddy-pupil)" />
                  <circle cx={96.5 + pupil.x} cy={65.5 + pupil.y} r="1.5" fill="var(--buddy-eye-bg)" />
                  <circle cx={126.5 + pupil.x} cy={65.5 + pupil.y} r="1.5" fill="var(--buddy-eye-bg)" />
                </g>
              )}

              {/* Glasses Bridge & Rims */}
              <circle cx="95" cy="67" r="12.5" fill="none" stroke="var(--buddy-glasses)" strokeWidth="2" />
              <circle cx="125" cy="67" r="12.5" fill="none" stroke="var(--buddy-glasses)" strokeWidth="2" />
              <line x1="107.5" y1="67" x2="112.5" y2="67" stroke="var(--buddy-glasses)" strokeWidth="2" />

              {/* Beak */}
              <polygon points="106,75 114,75 110,83" fill="var(--buddy-beak)" />

              {/* Shield Emblem in SHIELDED */}
              {buddy.mood === 'SHIELDED' ? (
                <path
                  d="M158 84 L174 88 L174 102 C174 111 166 117 158 120 C150 117 142 111 142 102 L142 88 Z"
                  fill="var(--shield-primary)"
                />
              ) : null}
            </g>

            {/* Studio Desk & Mini Laptop */}
            <rect x="24" y="130" width="172" height="8" rx="4" fill="var(--buddy-desk)" />
            <polygon points="88,130 132,130 126,108 94,108" fill="var(--border-strong)" />
            <rect
              x="96"
              y="111"
              width="28"
              height="16"
              rx="2"
              fill={buddy.mood === 'FOCUSING' ? 'var(--buddy-screen)' : 'var(--bg-subtle)'}
            />
          </svg>
        </button>

        <div className="flex flex-col justify-between gap-3.5">
          {/* Speech Bubble */}
          <div className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <p className="text-base leading-relaxed text-[var(--text-primary)]">{buddy.speech}</p>
            <p className="mt-1.5 text-[0.8125rem] text-[var(--text-muted)]">
              Tap Kavi anytime for a study cue.
            </p>
          </div>

          {/* Live Focus Timer Dock */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold text-[var(--text-secondary)]">
                {activeTimerHabit ? activeTimerHabit.title : 'Focus Timer'}
              </span>
              <span className="tabular text-2xl font-bold text-[var(--text-primary)]">
                {formatTimerClock(elapsedSec)}
              </span>
            </div>

            {activeTimerHabit ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {timer.running ? (
                  <button
                    type="button"
                    onClick={actions.pauseFocusTimer}
                    className="interactive-surface inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => actions.startFocusHabit(activeTimerHabit)}
                    className="interactive-surface inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--focus-spark)] px-3 text-sm font-semibold text-[var(--text-on-accent)]"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void actions.commitFocusTimerToHabit()}
                  className="interactive-surface inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Log Time</span>
                </button>

                <button
                  type="button"
                  onClick={actions.resetFocusTimer}
                  aria-label="Reset focus timer"
                  className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="mt-1.5 text-[0.8125rem] text-[var(--text-muted)]">
                Hit Focus on any study block to start a live session.
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
