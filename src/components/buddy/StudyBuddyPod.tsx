import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Sparkles, Sprout, Users, X } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  BUDDY_CHARACTERS,
  getBuddyById,
  resolveBuddyImageUrl,
  type BuddyCharacter,
} from '../../domain/buddies.ts';
import { isScheduledOn } from '../../domain/date.ts';
import { computePupilOffset, deriveBuddyState, type BuddyMood } from '../../domain/buddyFsm.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';
import { formatTimerClock } from '../../domain/timer.ts';

function SproutSpiritSvg({
  progressPct,
  mood,
  pupil,
  svgRef,
  compact = false,
}: {
  progressPct: number;
  mood: BuddyMood;
  pupil: { x: number; y: number };
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}) {
  const leafStage = progressPct >= 1 ? 3 : progressPct >= 0.5 ? 2 : progressPct > 0 ? 1 : 0;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 220 156"
      className={compact ? 'h-full w-full select-none' : 'h-40 w-full max-w-[240px] select-none'}
      aria-hidden="true"
    >
      {/* Ambient Halo on Focus / Victory */}
      {mood === 'VICTORY_6H' || mood === 'CHEERING' || mood === 'FOCUSING' ? (
        <circle cx="110" cy="76" r="52" fill="var(--buddy-halo)" opacity="0.2" />
      ) : null}

      {/* Minimalist Kyoto Desk Lamp */}
      <path
        d="M36 130 L36 68 Q36 56 50 56 L58 56"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <polygon points="52,50 66,50 70,61 48,61" fill="var(--buddy-eye-bg)" stroke="var(--border-strong)" strokeWidth="1.5" />
      <polygon
        points="48,61 70,61 84,130 38,130"
        fill="var(--buddy-halo)"
        opacity={mood === 'RESTING' ? '0.07' : '0.22'}
      />

      {/* Forest Spirit Body */}
      <g className={mood === 'RESTING' ? '' : 'kavi-float'}>
        {/* Sprouting Leaves — grow with study progress */}
        <path
          d="M110 46 Q110 34 110 28"
          fill="none"
          stroke="var(--buddy-leaf)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse
          cx={leafStage >= 1 ? 99 : 102}
          cy={leafStage >= 2 ? 27 : 31}
          rx={leafStage >= 2 ? 12 : 9}
          ry={leafStage >= 2 ? 6.5 : 5}
          transform="rotate(-26 100 30)"
          fill="var(--buddy-leaf)"
        />
        <ellipse
          cx={leafStage >= 1 ? 121 : 118}
          cy={leafStage >= 2 ? 27 : 31}
          rx={leafStage >= 2 ? 12 : 9}
          ry={leafStage >= 2 ? 6.5 : 5}
          transform="rotate(26 120 30)"
          fill="var(--buddy-leaf-bright)"
        />
        {leafStage >= 3 ? (
          <circle cx="110" cy="20" r="6" fill="var(--buddy-halo)" />
        ) : null}

        {/* Round Matte Cream Spirit Body */}
        <ellipse
          cx="110"
          cy="86"
          rx="34"
          ry="38"
          fill="var(--buddy-belly)"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
        />

        {/* Rosy Cheeks */}
        <ellipse cx="90" cy="84" rx="5.5" ry="3.2" fill="var(--focus-spark)" opacity="0.28" />
        <ellipse cx="130" cy="84" rx="5.5" ry="3.2" fill="var(--focus-spark)" opacity="0.28" />

        {/* Eyes */}
        {mood === 'RESTING' ? (
          <g stroke="var(--buddy-pupil)" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path d="M94 76 Q99 80 104 76" />
            <path d="M116 76 Q121 80 126 76" />
          </g>
        ) : (
          <g className="kavi-blink">
            <circle cx={99 + pupil.x * 0.4} cy={76 + pupil.y * 0.4} r="4.2" fill="var(--buddy-pupil)" />
            <circle cx={121 + pupil.x * 0.4} cy={76 + pupil.y * 0.4} r="4.2" fill="var(--buddy-pupil)" />
            <circle cx={100.2 + pupil.x * 0.4} cy={74.5 + pupil.y * 0.4} r="1.4" fill="var(--buddy-eye-bg)" />
            <circle cx={122.2 + pupil.x * 0.4} cy={74.5 + pupil.y * 0.4} r="1.4" fill="var(--buddy-eye-bg)" />
          </g>
        )}

        {/* Calm Smile */}
        <path
          d="M105 84 Q110 88 115 84"
          fill="none"
          stroke="var(--buddy-pupil)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Warm Oak Desk + Open Notebook + Matcha Cup */}
      <rect x="24" y="128" width="172" height="10" rx="5" fill="var(--buddy-desk)" />
      <rect x="86" y="120" width="48" height="9" rx="3" fill="var(--buddy-eye-bg)" stroke="var(--border-subtle)" strokeWidth="1.2" />
      <rect x="150" y="114" width="16" height="14" rx="4" fill="var(--buddy-eye-bg)" stroke="var(--border-strong)" strokeWidth="1.2" />
      <rect x="152" y="116" width="12" height="4" rx="2" fill="var(--buddy-leaf)" />
    </svg>
  );
}

function ClassicOwlSvg({
  mood,
  pupil,
  svgRef,
  compact = false,
}: {
  mood: BuddyMood;
  pupil: { x: number; y: number };
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}) {
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 220 156"
      className={compact ? 'h-full w-full select-none' : 'h-40 w-full max-w-[240px] select-none'}
      aria-hidden="true"
    >
      {mood === 'VICTORY_6H' || mood === 'CHEERING' ? (
        <circle cx="110" cy="68" r="52" fill="var(--buddy-halo)" opacity="0.22" />
      ) : null}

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
        opacity={mood === 'RESTING' ? '0.06' : '0.16'}
      />

      <g className={mood === 'RESTING' ? '' : 'kavi-float'}>
        <polygon points="78,42 88,26 96,42" fill="var(--buddy-body)" />
        <polygon points="142,42 132,26 124,42" fill="var(--buddy-body)" />
        <rect x="74" y="36" width="72" height="78" rx="34" fill="var(--buddy-body)" />
        <ellipse cx="110" cy="92" rx="24" ry="22" fill="var(--buddy-belly)" opacity="0.92" />

        {mood === 'FOCUSING' ? (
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

        {mood === 'CHEERING' || mood === 'VICTORY_6H' ? (
          <g>
            <ellipse cx="66" cy="76" rx="10" ry="18" transform="rotate(-32 66 76)" fill="var(--buddy-body)" />
            <ellipse cx="154" cy="76" rx="10" ry="18" transform="rotate(32 154 76)" fill="var(--buddy-body)" />
          </g>
        ) : null}

        {mood === 'RESTING' ? (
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

        <circle cx="95" cy="67" r="12.5" fill="none" stroke="var(--buddy-glasses)" strokeWidth="2" />
        <circle cx="125" cy="67" r="12.5" fill="none" stroke="var(--buddy-glasses)" strokeWidth="2" />
        <line x1="107.5" y1="67" x2="112.5" y2="67" stroke="var(--buddy-glasses)" strokeWidth="2" />
        <polygon points="106,75 114,75 110,83" fill="var(--buddy-beak)" />

        {mood === 'SHIELDED' ? (
          <path
            d="M158 84 L174 88 L174 102 C174 111 166 117 158 120 C150 117 142 111 142 102 L142 88 Z"
            fill="var(--shield-primary)"
          />
        ) : null}
      </g>

      <rect x="24" y="130" width="172" height="8" rx="4" fill="var(--buddy-desk)" />
      <polygon points="88,130 132,130 126,108 94,108" fill="var(--border-strong)" />
      <rect
        x="96"
        y="111"
        width="28"
        height="16"
        rx="2"
        fill={mood === 'FOCUSING' ? 'var(--buddy-screen)' : 'var(--bg-subtle)'}
      />
    </svg>
  );
}

function BuddyThumbnail({ character }: { character: BuddyCharacter }) {
  if (character.renderMode === 'image' && character.imageFile) {
    return (
      <img
        src={resolveBuddyImageUrl(character.imageFile)}
        alt={character.name}
        loading="lazy"
        className="aspect-[4/3] w-full rounded-[var(--radius-sm)] bg-[var(--buddy-stage-bg)] object-cover"
      />
    );
  }
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[var(--radius-sm)] bg-[var(--buddy-stage-bg)] p-2">
      {character.renderMode === 'svg_sprout' ? (
        <SproutSpiritSvg progressPct={0.65} mood="WATCHING" pupil={{ x: 0, y: 0 }} compact />
      ) : (
        <ClassicOwlSvg mood="WATCHING" pupil={{ x: 0, y: 0 }} compact />
      )}
    </div>
  );
}

export function StudyBuddyPod() {
  const {
    selectedDate,
    activeHabits,
    logsByDateAndHabit,
    freezesSet,
    timer,
    elapsedSec,
    buddyId,
    recentCheerMessage,
    gazeTarget,
    actions,
  } = useHabits();

  const svgRef = useRef<SVGSVGElement>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [tipRequested, setTipRequested] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);

  const activeBuddy = getBuddyById(buddyId);

  // Close buddy picker modal on Escape
  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen]);

  // Track mouse gently via requestAnimationFrame when SVG buddy is active
  useEffect(() => {
    if (activeBuddy.renderMode === 'image') return;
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
  }, [activeBuddy.renderMode]);

  // Strictly isolate Buddy study ring to the Daily Study Plan (exclude 24 hr & Fiverr)
  const scheduledStudy = activeHabits.filter(
    (h) =>
      isScheduledOn(h.scheduleDays, selectedDate) &&
      h.presetGroup !== 'routine_24h' &&
      h.presetGroup !== 'fiverr_2_5h',
  );
  let loggedHours = 0;
  let targetHours = 0;
  const remainingHabitTitles: string[] = [];

  for (const habit of scheduledStudy) {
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

  const displayHeadline = buddy.headline.replace(/\bKavi\b/g, activeBuddy.name);

  return (
    <div className="space-y-4">
      {/* 1. Study Buddy Card */}
      <aside
        aria-label={`${activeBuddy.name} study companion`}
        className="studio-panel hero-spotlight rounded-[var(--radius-lg)] border p-4 sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display truncate text-base font-bold text-[var(--text-primary)]">
                {activeBuddy.name}
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                aria-label="Switch study buddy"
                className="interactive-surface inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <Users className="h-3 w-3" aria-hidden="true" />
                <span>Switch</span>
              </button>
            </div>
            <span
              className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${renderMoodBadge(buddy.mood)}`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{displayHeadline}</span>
            </span>
          </div>

          {/* Compact circular 6.0h progress ring */}
          <div
            className="flex shrink-0 items-center gap-2"
            title={`${loggedHours.toFixed(1)} of ${targetHours.toFixed(1)} hrs`}
          >
            <svg width="44" height="44" viewBox="0 0 46 46" aria-hidden="true">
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
              <div className="tabular text-xs text-[var(--text-muted)]">
                / {targetHours.toFixed(1)}h
              </div>
            </div>
          </div>
        </div>

        {/* Buddy Stage (3D Clay Portrait or Interactive SVG) */}
        <button
          type="button"
          onClick={handleBuddyClick}
          aria-label={`${activeBuddy.name} study buddy — click for a study tip`}
          className={`interactive-surface group relative flex w-full items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--buddy-stage-bg)] hover:border-[var(--border-strong)] ${
            buddy.mood === 'FOCUSING' ? 'buddy-focus-ring' : ''
          }`}
        >
          {activeBuddy.renderMode === 'image' && activeBuddy.imageFile ? (
            <img
              src={resolveBuddyImageUrl(activeBuddy.imageFile)}
              alt={`${activeBuddy.name} — ${activeBuddy.species}`}
              className={`aspect-[4/3] w-full object-cover ${
                buddy.mood === 'RESTING' ? 'opacity-85' : 'buddy-breathe'
              }`}
            />
          ) : activeBuddy.renderMode === 'svg_sprout' ? (
            <div className="py-2">
              <SproutSpiritSvg
                progressPct={progressPct}
                mood={buddy.mood}
                pupil={pupil}
                svgRef={svgRef}
              />
            </div>
          ) : (
            <div className="py-2">
              <ClassicOwlSvg mood={buddy.mood} pupil={pupil} svgRef={svgRef} />
            </div>
          )}

          {buddy.mood === 'FOCUSING' ? (
            <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--focus-spark)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--text-on-accent)] shadow-sm">
              Live Focus
            </span>
          ) : null}
        </button>

        {/* Speech Bubble */}
        <div className="mt-3 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3">
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">{buddy.speech}</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Tap {activeBuddy.name} anytime for a calm study cue.
          </p>
        </div>
      </aside>

      {/* 2. Clean Separate Focus Timer Card */}
      <section
        aria-label="Focus timer"
        className="studio-panel rounded-[var(--radius-lg)] border p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-display truncate text-base font-bold text-[var(--text-primary)]">
            {activeTimerHabit ? activeTimerHabit.title : 'Focus Timer'}
          </span>
          {activeTimerHabit ? (
            <span className="rounded-full bg-[var(--focus-spark-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--focus-spark)]">
              {timer.running ? 'Running' : 'Paused'}
            </span>
          ) : null}
        </div>

        <div className="my-3 text-center">
          <div className="tabular font-display text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            {formatTimerClock(elapsedSec)}
          </div>
        </div>

        {activeTimerHabit ? (
          <div className="flex flex-wrap items-center gap-2">
            {timer.running ? (
              <button
                type="button"
                onClick={actions.pauseFocusTimer}
                className="interactive-surface inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => actions.startFocusHabit(activeTimerHabit)}
                className="interactive-surface hover-glow-focus inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--focus-spark)] px-4 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Resume</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void actions.commitFocusTimerToHabit()}
              className="interactive-surface hover-glow-accent inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Log Time</span>
            </button>

            <button
              type="button"
              onClick={actions.resetFocusTimer}
              aria-label="Reset focus timer"
              className="interactive-surface inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="text-center text-xs text-[var(--text-muted)]">
            Hit Focus on any study block to start a live session.
          </p>
        )}
      </section>

      {/* 3. 9-Character Buddy Switcher Modal */}
      {pickerOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--text-primary)]/45 p-3 backdrop-blur-xs sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Choose your study buddy"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="studio-panel studio-float max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-lg)] border p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sprout className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    Choose Your Study Buddy
                  </h2>
                </div>
                <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                  9 calm companions &bull; synced automatically across your devices
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close buddy picker"
                className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {BUDDY_CHARACTERS.map((char) => {
                const selected = char.id === buddyId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      void actions.setBuddyId(char.id);
                      setPickerOpen(false);
                    }}
                    aria-pressed={selected}
                    className={`interactive-surface flex flex-col rounded-[var(--radius-md)] border p-2.5 text-left ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/55 ring-1 ring-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]/70'
                    }`}
                  >
                    <BuddyThumbnail character={char} />
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {char.name}
                      </span>
                      {selected ? (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)]">
                          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {char.species}
                    </span>
                    <span className="mt-0.5 text-[0.7rem] text-[var(--text-muted)]">
                      {char.vibe}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
