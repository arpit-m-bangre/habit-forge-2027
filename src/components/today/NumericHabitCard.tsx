import { Archive, Check, Flame, Minus, Pencil, Plus } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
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
  onChangeValue,
  onEdit,
  onArchive,
}: NumericHabitCardProps) {
  const value = log?.value ?? 0;
  const target = log?.targetSnapshot ?? habit.target;
  const done = isHabitCompletedForLog(habit, log);
  const ratio = target > 0 ? Math.min(1, value / target) : 0;
  const streak = computeHabitStreak(habit, habitLogsByDate, freezesSet, todayKey);

  return (
    <article
      className={`interactive-surface rounded-[var(--radius-lg)] border p-4 ${
        done
          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/35'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="text-sm font-semibold text-[var(--text-primary)]">{habit.title}</div>
          {habit.subtitle ? (
            <p className="text-xs text-[var(--text-secondary)]">{habit.subtitle}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
            <span className="capitalize">{habit.category}</span>
            <span className="tabular inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[var(--shield-primary)]" aria-hidden="true" />
              {streak.current}d streak
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${habit.title}`}
            className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onArchive}
            aria-label={`Archive ${habit.title}`}
            className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--danger-primary)]"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="tabular text-sm font-semibold text-[var(--text-primary)]">
          {value} <span className="text-[var(--text-muted)] font-normal">/ {target} {habit.unit}{target === 0.5 && habit.unit === 'hrs' ? ' (30 min)' : ''}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Decrease ${habit.title} by ${habit.step} ${habit.unit}`}
            onClick={() => onChangeValue(stepDecimal(value, -habit.step, 0, 999))}
            className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={`Increase ${habit.title} by ${habit.step} ${habit.unit}`}
            onClick={() => onChangeValue(stepDecimal(value, habit.step, 0, 999))}
            className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onChangeValue(done ? 0 : target)}
            aria-label={done ? `Reset ${habit.title}` : `Complete ${habit.title}`}
            className={`interactive-surface inline-flex min-h-[40px] items-center gap-1 rounded-[var(--radius-sm)] px-3 text-xs font-semibold ${
              done
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{done ? 'Done' : 'Complete'}</span>
          </button>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]" aria-hidden="true">
        <div
          className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/70">
        <DotMatrix14d
          habit={habit}
          anchorDateKey={selectedDate}
          logsByDate={allLogsMap}
          freezesSet={freezesSet}
        />
        <span className="tabular text-xs font-medium text-[var(--text-muted)]">
          {Math.round(ratio * 100)}%
        </span>
      </div>
    </article>
  );
}
