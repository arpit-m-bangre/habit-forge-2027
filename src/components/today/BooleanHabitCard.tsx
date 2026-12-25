import { Archive, Check, Flame, Pencil } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { computeHabitStreak, isHabitCompletedForLog } from '../../domain/streak.ts';
import { DotMatrix14d } from './DotMatrix14d.tsx';

interface BooleanHabitCardProps {
  habit: Habit;
  selectedDate: string;
  todayKey: string;
  log: DailyLog | undefined;
  habitLogsByDate: ReadonlyMap<string, DailyLog>;
  allLogsMap: ReadonlyMap<string, DailyLog>;
  freezesSet: ReadonlySet<string>;
  onToggle: () => void;
  onEdit: () => void;
  onArchive: () => void;
}

export function BooleanHabitCard({
  habit,
  selectedDate,
  todayKey,
  log,
  habitLogsByDate,
  allLogsMap,
  freezesSet,
  onToggle,
  onEdit,
  onArchive,
}: BooleanHabitCardProps) {
  const done = isHabitCompletedForLog(habit, log);
  const streak = computeHabitStreak(habit, habitLogsByDate, freezesSet, todayKey);

  return (
    <article
      className={`habit-card-lift rounded-[var(--radius-lg)] border p-4 sm:p-5 ${
        done
          ? 'habit-card-done border-[var(--accent-primary)]/70 bg-[var(--accent-soft)]/30'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={done}
          className="flex min-h-[44px] flex-1 items-start gap-3.5 text-left"
        >
          <span
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border ${
              done
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-transparent'
            }`}
            aria-hidden="true"
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
          </span>

          <div className="min-w-0 flex-1 space-y-1.5">
            <h3 className="font-display text-[1.0625rem] font-semibold text-[var(--text-primary)]">
              {habit.title}
            </h3>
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
        </button>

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

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-2.5">
        <DotMatrix14d
          habit={habit}
          anchorDateKey={selectedDate}
          logsByDate={allLogsMap}
          freezesSet={freezesSet}
        />
        <span className="tabular text-sm font-semibold text-[var(--text-muted)]">
          {done ? 'Completed' : 'Pending'}
        </span>
      </div>
    </article>
  );
}
