import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Sparkles, Sprout, Users, X } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  BUDDY_CHARACTERS,
  getBuddyById,
  resolveBuddyImageUrl,
  type BuddyAliveRig,
  type BuddyCharacter,
} from '../../domain/buddies.ts';
import { isScheduledOn } from '../../domain/date.ts';
import { computePupilOffset, deriveBuddyState, type BuddyMood } from '../../domain/buddyFsm.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';
import { formatTimerClock } from '../../domain/timer.ts';

function BuddyAliveOverlay({
  rig,
  mood,
}: {
  rig: BuddyAliveRig;
  mood: BuddyMood;
}) {
  const isResting = mood === 'RESTING';
  const isFocusing = mood === 'FOCUSING';
  const blinkClass = isResting ? 'buddy-eyelid-resting' : 'buddy-eyelid-blink';

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {/* Warm Desk Lamp Halo during Deep Focus */}
      {isFocusing ? (
        <circle
          cx={rig.lamp.x}
          cy={rig.lamp.y}
          r="15"
          fill="var(--buddy-halo)"
          opacity="0.22"
        />
      ) : null}

      {/* Gentle Rising Matcha Steam Wisps */}
      <path
        d={`M ${rig.steam.x - 1.5} ${rig.steam.y} Q ${rig.steam.x - 3} ${rig.steam.y - 5} ${rig.steam.x - 1} ${rig.steam.y - 10}`}
        fill="none"
        stroke="var(--clay-cream)"
        strokeWidth="1.1"
        strokeLinecap="round"
        className="matcha-steam-1"
      />
      <path
        d={`M ${rig.steam.x + 1.8} ${rig.steam.y + 1} Q ${rig.steam.x + 3.2} ${rig.steam.y - 4} ${rig.steam.x + 1.2} ${rig.steam.y - 9}`}
        fill="none"
        stroke="var(--clay-cream)"
        strokeWidth="1.0"
        strokeLinecap="round"
        className="matcha-steam-2"
      />

      {/* Calibrated Eye Blink Overlay for Open-Eyed 3D Clay Buddies */}
      {rig.blinkMode === 'eyelids' && rig.leftEye && rig.rightEye && rig.lidColorVar ? (
        <g className={blinkClass}>
          <ellipse
            cx={rig.leftEye.x}
            cy={rig.leftEye.y}
            rx={rig.leftEye.rx}
            ry={rig.leftEye.ry}
            fill={rig.lidColorVar}
          />
          <path
            d={`M ${rig.leftEye.x - rig.leftEye.rx * 0.72} ${rig.leftEye.y + 0.4} Q ${rig.leftEye.x} ${rig.leftEye.y + rig.leftEye.ry * 0.55} ${rig.leftEye.x + rig.leftEye.rx * 0.72} ${rig.leftEye.y + 0.4}`}
            fill="none"
            stroke="var(--lid-line)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />

          <ellipse
            cx={rig.rightEye.x}
            cy={rig.rightEye.y}
            rx={rig.rightEye.rx}
            ry={rig.rightEye.ry}
            fill={rig.lidColorVar}
          />
          <path
            d={`M ${rig.rightEye.x - rig.rightEye.rx * 0.72} ${rig.rightEye.y + 0.4} Q ${rig.rightEye.x} ${rig.rightEye.y + rig.rightEye.ry * 0.55} ${rig.rightEye.x + rig.rightEye.rx * 0.72} ${rig.rightEye.y + 0.4}`}
            fill="none"
            stroke="var(--lid-line)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>
      ) : null}

      {/* Visor LED Blink for Bibo Desk Bot */}
      {rig.blinkMode === 'visor' && rig.leftEye && rig.rightEye && rig.lidColorVar ? (
        <g className={blinkClass}>
          <ellipse
            cx={rig.leftEye.x}
            cy={rig.leftEye.y}
            rx={rig.leftEye.rx}
            ry={rig.leftEye.ry}
            fill={rig.lidColorVar}
          />
          <line
            x1={rig.leftEye.x - 1.8}
            y1={rig.leftEye.y + 0.4}
            x2={rig.leftEye.x + 1.8}
            y2={rig.leftEye.y + 0.4}
            stroke="var(--lid-line-bibo)"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
          <ellipse
            cx={rig.rightEye.x}
            cy={rig.rightEye.y}
            rx={rig.rightEye.rx}
            ry={rig.rightEye.ry}
            fill={rig.lidColorVar}
          />
          <line
            x1={rig.rightEye.x - 1.8}
            y1={rig.rightEye.y + 0.4}
            x2={rig.rightEye.x + 1.8}
            y2={rig.rightEye.y + 0.4}
            stroke="var(--lid-line-bibo)"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
        </g>
      ) : null}
    </svg>
  );
}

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
      className={compact ? 'h-full w-full select-none' : 'h-44 w-full max-w-[260px] select-none'}
      aria-hidden="true"
    >
      {mood === 'VICTORY_6H' || mood === 'CHEERING' || mood === 'FOCUSING' ? (
        <circle cx="110" cy="76" r="52" fill="var(--buddy-halo)" opacity="0.2" />
      ) : null}

      <path
        d="M36 130 L36 68 Q36 56 50 56 L58 56"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <polygon
        points="52,50 66,50 70,61 48,61"
        fill="var(--buddy-eye-bg)"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
      />
      <polygon
        points="48,61 70,61 84,130 38,130"
        fill="var(--buddy-halo)"
        opacity={mood === 'RESTING' ? '0.07' : '0.22'}
      />

      <g className={mood === 'RESTING' ? '' : 'kavi-float'}>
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
        {leafStage >= 3 ? <circle cx="110" cy="20" r="6" fill="var(--buddy-halo)" /> : null}

        <ellipse
          cx="110"
          cy="86"
          rx="34"
          ry="38"
          fill="var(--buddy-belly)"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
        />
        <ellipse cx="90" cy="84" rx="5.5" ry="3.2" fill="var(--focus-spark)" opacity="0.28" />
        <ellipse cx="130" cy="84" rx="5.5" ry="3.2" fill="var(--focus-spark)" opacity="0.28" />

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

        <path
          d="M105 84 Q110 88 115 84"
          fill="none"
          stroke="var(--buddy-pupil)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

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
      className={compact ? 'h-full w-full select-none' : 'h-44 w-full max-w-[260px] select-none'}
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
  const [tapPopping, setTapPopping] = useState(false);

  const activeBuddy = getBuddyById(buddyId);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen]);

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

  const firstPendingStudyHabit =
    scheduledStudy.find(
      (h) => h.kind === 'numeric' && !isHabitCompletedForLog(h, logsByDateAndHabit.get(`${selectedDate}:${h.id}`)),
    ) ??
    scheduledStudy.find((h) => h.kind === 'numeric') ??
    null;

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

  const handleBuddyClick = () => {
    setTapPopping(true);
    window.setTimeout(() => setTapPopping(false), 430);
    if (!tipRequested) {
      setTipRequested(true);
    } else {
      setTipIndex((prev) => prev + 1);
    }
  };

  const handlePrimaryTimerButton = () => {
    if (activeTimerHabit) {
      if (timer.running) {
        actions.pauseFocusTimer();
      } else {
        actions.startFocusHabit(activeTimerHabit);
      }
      return;
    }
    if (firstPendingStudyHabit) {
      actions.startFocusHabit(firstPendingStudyHabit);
    }
  };

  const renderMoodBadge = (mood: BuddyMood) => {
    if (mood === 'FOCUSING') return 'bg-[var(--focus-spark-soft)] text-[var(--focus-spark)]';
    if (mood === 'VICTORY_6H' || mood === 'CHEERING') {
      return 'bg-[var(--accent-soft)] text-[var(--accent-primary)]';
    }
    if (mood === 'SHIELDED') return 'bg-[var(--shield-soft)] text-[var(--shield-primary)]';
    return 'bg-[var(--bg-subtle)]/90 text-[var(--text-secondary)]';
  };

  const displayHeadline = buddy.headline.replace(/\bKavi\b/g, activeBuddy.name);

  return (
    <div className="space-y-4">
      {/* 1. Floating Ceramic Buddy Card (Matches Matcha Kyoto Top-Right) */}
      <aside
        aria-label={`${activeBuddy.name} study companion`}
        className="studio-panel rounded-[var(--radius-lg)] border p-3.5 sm:p-4"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="font-display shrink-0 text-base font-bold text-[var(--text-primary)]">
              {activeBuddy.name}
            </h2>
            <span
              className={`inline-flex min-w-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${renderMoodBadge(buddy.mood)}`}
            >
              <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{displayHeadline}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="Switch study buddy"
            className="interactive-surface inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Users className="h-3 w-3" aria-hidden="true" />
            <span>Switch</span>
          </button>
        </div>

        {/* Alive 3D Desk Stage with Calibrated Eye Blink & Rising Matcha Steam */}
        <button
          type="button"
          onClick={handleBuddyClick}
          aria-label={`${activeBuddy.name} study buddy — click for a study tip`}
          className={`interactive-surface group relative flex w-full items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-[var(--buddy-stage-bg)] ${
            buddy.mood === 'FOCUSING' ? 'buddy-focus-ring' : ''
          }`}
        >
          {activeBuddy.renderMode === 'image' && activeBuddy.imageFile ? (
            <div
              className={`relative aspect-[4/3] w-full ${
                tapPopping ? 'buddy-tap-pop' : buddy.mood === 'RESTING' ? 'opacity-90' : 'buddy-breathe'
              }`}
            >
              <img
                src={resolveBuddyImageUrl(activeBuddy.imageFile)}
                alt={`${activeBuddy.name} — ${activeBuddy.species}`}
                className="h-full w-full object-cover"
              />
              {activeBuddy.aliveRig ? (
                <BuddyAliveOverlay rig={activeBuddy.aliveRig} mood={buddy.mood} />
              ) : null}
            </div>
          ) : activeBuddy.renderMode === 'svg_sprout' ? (
            <div className={`py-2 ${tapPopping ? 'buddy-tap-pop' : ''}`}>
              <SproutSpiritSvg
                progressPct={progressPct}
                mood={buddy.mood}
                pupil={pupil}
                svgRef={svgRef}
              />
            </div>
          ) : (
            <div className={`py-2 ${tapPopping ? 'buddy-tap-pop' : ''}`}>
              <ClassicOwlSvg mood={buddy.mood} pupil={pupil} svgRef={svgRef} />
            </div>
          )}

          {buddy.mood === 'FOCUSING' ? (
            <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--focus-spark)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--text-on-accent)] shadow-xs">
              Focusing
            </span>
          ) : null}
        </button>

        {/* Whisper-Clean Study Cue Line */}
        <p className="mt-2.5 px-1 text-xs leading-relaxed text-[var(--text-muted)]">
          {tipRequested || recentCheerMessage || buddy.mood !== 'WATCHING'
            ? buddy.speech
            : `Tap ${activeBuddy.name} anytime for a calm study cue.`}
        </p>
      </aside>

      {/* 2. Floating Ceramic Focus Timer Card (Matches Matcha Kyoto Reference) */}
      <section
        aria-label="Focus timer"
        className="studio-panel rounded-[var(--radius-lg)] border p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-display truncate text-base font-bold text-[var(--text-primary)]">
            {activeTimerHabit ? activeTimerHabit.title : 'Focus Timer'}
          </span>
          {activeTimerHabit ? (
            <span className="rounded-full bg-[var(--focus-spark-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--focus-spark)]">
              {timer.running ? 'Live' : 'Paused'}
            </span>
          ) : null}
        </div>

        <div className="my-3.5 text-center">
          <div className="font-display tabular text-[2.5rem] font-extrabold leading-none tracking-tight text-[var(--text-primary)]">
            {formatTimerClock(elapsedSec)}
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrimaryTimerButton}
          disabled={!activeTimerHabit && !firstPendingStudyHabit}
          className="interactive-surface floating-pill-shadow hover-glow-accent flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-45"
        >
          {timer.running ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{activeTimerHabit ? 'Resume' : 'Start / Pause'}</span>
            </>
          )}
        </button>

        {activeTimerHabit ? (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void actions.commitFocusTimerToHabit()}
              className="interactive-surface inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--text-on-accent)]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Time</span>
            </button>

            <button
              type="button"
              onClick={actions.resetFocusTimer}
              aria-label="Reset focus timer"
              className="interactive-surface inline-flex h-[38px] w-[38px] items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </section>

      {/* 3. 9-Character Buddy Switcher Modal */}
      {pickerOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--text-primary)]/40 p-3 backdrop-blur-xs sm:p-5"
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
                  9 calm companions with live blink &bull; synced across your devices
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
