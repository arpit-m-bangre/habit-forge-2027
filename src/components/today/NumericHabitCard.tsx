import { Archive, Check, Flame, Minus, Pause, Pencil, Plus } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { stepDecimal } from '../../domain/decimal.ts';
import { computeHabitStreak, isHabitCompletedForLog } from '../../domain/streak.ts';

interface NumericHabitCardProps {
  habit: Habit;
  selectedDate: string;
  todayKey: string;
  log: DailyLog | undefined;
  habitLogsByDate: ReadonlyMap<string, DailyLog>;
  allLogsMap: ReadonlyMap<string, DailyLog>;
  freezesSet: ReadonlySet<string>;
  isFocusing: boolean;
  onFocusToggle: () => void;
  onInspectRect: (rect: DOMRect | null) => void;
  onChangeValue: (nextValue: number) => void;
  onEdit: () => void;
  onArchive: () => void;
}

function formatTargetBadge(target: number, unit: string): string {
  if (unit === 'hrs') {
    if (target === 0.5) return '30 min';
    return target === 1 ? '1 hr' : `${target} hrs`;
  }
  return `${target} ${unit}`;
}

export function NumericHabitCard({
  habit,
  todayKey,
  log,
  habitLogsByDate,
  freezesSet,
  isFocusing,
  onFocusToggle,
  onInspectRect,
  onChangeValue,
  onEdit,
  onArchive,
}: NumericHabitCardProps) {
  const value = log?.value ?? 0;
  const target = log?.targetSnapshot ?? habit.target;
  const done = isHabitCompletedForLog(habit, log);
  const ratio = target > 0 ? Math.min(1, value / target) : 0;
  const pct = Math.round(ratio * 100);
  const partial = !done && ratio > 0;
  const streak = computeHabitStreak(habit, habitLogsByDate, freezesSet, todayKey);
  const targetText = formatTargetBadge(target, habit.unit);

  return (
    <article
      onMouseEnter={(e) => onInspectRect(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => onInspectRect(null)}
      className={`habit-card-lift group rounded-[var(--radius-md)] border px-4 py-3.5 sm:px-5 sm:py-4 ${
        isFocusing
          ? 'border-[var(--focus-spark)]/70 ring-1 ring-[var(--focus-spark)]/30'
          : done
            ? 'habit-card-done border-[var(--accent-primary)]/40'
            : ''
      }`}
    >
      {/* Primary Floating Single-Row Strip (Matches Matcha Kyoto Mockup) */}
      <div className="flex items-center gap-3.5">
        {/* 3-State Tactile Matcha Checkbox (Empty / Half-Filled / Solid Check) */}
        <button
          type="button"
          onClick={() => onChangeValue(done ? 0 : target)}
          aria-label={done ? `Reset ${habit.title}` : `Complete ${habit.title}`}
          aria-pressed={done}
          className={`interactive-surface relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border-2 ${
            done
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
              : partial
                ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-transparent hover:border-[var(--accent-primary)]'
          }`}
        >
          {done ? (
            <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          ) : partial ? (
            <span
              className="absolute inset-y-0 left-0 w-1/2 bg-[var(--accent-primary)]"
              aria-hidden="true"
            />
          ) : null}
        </button>

        {/* Center Title + Thick Rounded Sage Progress Bar + Percentage */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <div className="flex min-w-0 flex-wrap items-baseline gap-1.5">
              <h3 className="font-display truncate text-[0.98rem] font-semibold text-[var(--text-primary)]">
                {habit.title}
              </h3>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                ({targetText})
              </span>
            </div>

            {/* Subtle inline meta & micro-steppers */}
            <div className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
              {streak.current > 0 ? (
                <span className="tabular mr-1 inline-flex items-center gap-0.5 font-semibold text-[var(--focus-spark)]">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  {streak.current}d
                </span>
              ) : null}

              <button
                type="button"
                onClick={() => onChangeValue(stepDecimal(value, -habit.step, 0, 999))}
                disabled={value <= 0}
                aria-label={`Decrease ${habit.title} by ${habit.step} ${habit.unit}`}
                className="interactive-surface inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-35"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onChangeValue(stepDecimal(value, habit.step, 0, 999))}
                aria-label={`Increase ${habit.title} by ${habit.step} ${habit.unit}`}
                className="interactive-surface inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${habit.title}`}
                className="interactive-surface inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] opacity-75 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] hover:opacity-100"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onArchive}
                aria-label={`Archive ${habit.title}`}
                className="interactive-surface inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] opacity-75 hover:bg-[var(--bg-subtle)] hover:text-[var(--danger-primary)] hover:opacity-100"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div
              className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]"
              aria-hidden="true"
            >
              <div
                className={`progress-fill h-full w-full rounded-full ${
                  isFocusing ? 'bg-[var(--focus-spark)]' : 'bg-[var(--accent-primary)]'
                }`}
                style={{ transform: `scaleX(${ratio})` }}
              />
            </div>
            <span className="tabular w-10 shrink-0 text-right text-xs font-semibold text-[var(--text-muted)]">
              {pct}%
            </span>
          </div>
        </div>

        {/* Clean Floating Focus Button */}
        <button
          type="button"
          onClick={onFocusToggle}
          aria-pressed={isFocusing}
          aria-label={isFocusing ? `Pause focus on ${habit.title}` : `Focus on ${habit.title}`}
          className={`interactive-surface inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[12px] border px-4 text-sm font-semibold ${
            isFocusing
              ? 'border-[var(--focus-spark)] bg-[var(--focus-spark)] text-[var(--text-on-accent)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]'
          }`}
        >
          {isFocusing ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <span>Focus</span>
          )}
        </button>
      </div>
    </article>
  );
}
