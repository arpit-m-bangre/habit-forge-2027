import { Archive, Check, Flame, Minus, Pause, Pencil, Play, Plus } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { computeStudyCycleStage } from '../../domain/cycle.ts';
import { stepDecimal } from '../../domain/decimal.ts';
import { computeHabitStreak, isHabitCompletedForLog } from '../../domain/streak.ts';
import { DotMatrix14d } from './DotMatrix14d.tsx';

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

export function NumericHabitCard({
  habit,
  selectedDate,
  todayKey,
  log,
  habitLogsByDate,
  allLogsMap,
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
  const streak = computeHabitStreak(habit, habitLogsByDate, freezesSet, todayKey);

  let completedDays = 0;
  for (const entry of habitLogsByDate.values()) {
    if (isHabitCompletedForLog(habit, entry)) completedDays += 1;
  }
  const cycle = computeStudyCycleStage(habit.id, completedDays);

  return (
    <article
      onMouseEnter={(e) => onInspectRect(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => onInspectRect(null)}
      className={`habit-card-lift rounded-[var(--radius-lg)] border p-4 sm:p-5 ${
        isFocusing
          ? 'border-[var(--focus-spark)] bg-[var(--focus-spark-soft)]/35'
          : done
            ? 'habit-card-done border-[var(--accent-primary)]/70 bg-[var(--accent-soft)]/30'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[1.0625rem] font-semibold text-[var(--text-primary)]">
              {habit.title}
            </h3>
            {cycle.hasCycle ? (
              <span className="tabular rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[0.8125rem] font-medium text-[var(--text-secondary)]">
                {cycle.stageLabel}
              </span>
            ) : null}
          </div>
          {habit.subtitle ? (
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">{habit.subtitle}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--text-muted)]">
            <span className="capitalize">{habit.category}</span>
            <span className="tabular inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[var(--focus-spark)]" aria-hidden="true" />
              {streak.current}d streak
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${habit.title}`}
            className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onArchive}
            aria-label={`Archive ${habit.title}`}
            className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--danger-primary)]"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="tabular text-base font-semibold text-[var(--text-primary)]">
          {value}{' '}
          <span className="font-normal text-[var(--text-muted)]">
            / {target} {habit.unit}
            {target === 0.5 && habit.unit === 'hrs' ? ' (30 min)' : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onFocusToggle}
            aria-pressed={isFocusing}
            aria-label={isFocusing ? `Pause focus on ${habit.title}` : `Focus on ${habit.title}`}
            className={`interactive-surface hover-glow-focus inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${
              isFocusing
                ? 'border-[var(--focus-spark)] bg-[var(--focus-spark)] text-[var(--text-on-accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--focus-spark)]/60 hover:text-[var(--text-primary)]'
            }`}
          >
            {isFocusing ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isFocusing ? 'Focusing' : 'Focus'}</span>
          </button>

          <button
            type="button"
            aria-label={`Decrease ${habit.title} by ${habit.step} ${habit.unit}`}
            onClick={() => onChangeValue(stepDecimal(value, -habit.step, 0, 999))}
            className="interactive-surface inline-flex h-[42px] w-[42px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={`Increase ${habit.title} by ${habit.step} ${habit.unit}`}
            onClick={() => onChangeValue(stepDecimal(value, habit.step, 0, 999))}
            className="interactive-surface inline-flex h-[42px] w-[42px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onChangeValue(done ? 0 : target)}
            aria-label={done ? `Reset ${habit.title}` : `Complete ${habit.title}`}
            className={`interactive-surface hover-glow-accent inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${
              done
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{done ? 'Done' : 'Complete'}</span>
          </button>
        </div>
      </div>

      <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]" aria-hidden="true">
        <div
          className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-2.5">
        <DotMatrix14d
          habit={habit}
          anchorDateKey={selectedDate}
          logsByDate={allLogsMap}
          freezesSet={freezesSet}
        />
        <span className="tabular text-sm font-semibold text-[var(--text-muted)]">
          {Math.round(ratio * 100)}%
        </span>
      </div>
    </article>
  );
}
