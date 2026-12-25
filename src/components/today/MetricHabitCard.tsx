import { useEffect, useState } from 'react';
import { Archive, Flame, Minus, Pencil, Plus } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { stepDecimal } from '../../domain/decimal.ts';
import { computeHabitStreak } from '../../domain/streak.ts';
import { DotMatrix14d } from './DotMatrix14d.tsx';

interface MetricHabitCardProps {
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

export function MetricHabitCard({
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
}: MetricHabitCardProps) {
  const loggedValue = log?.value ?? 0;
  const [draft, setDraft] = useState<string>(() => (loggedValue > 0 ? String(loggedValue) : ''));

  useEffect(() => {
    setDraft(loggedValue > 0 ? String(loggedValue) : '');
  }, [loggedValue, selectedDate]);

  const streak = computeHabitStreak(habit, habitLogsByDate, freezesSet, todayKey);
  const done = loggedValue > 0;
  const baseForStep = loggedValue > 0 ? loggedValue : habit.target;

  const commitDraft = () => {
    const num = Number(draft);
    if (!Number.isNaN(num) && num >= 0) {
      onChangeValue(num);
    }
  };

  return (
    <article
      className={`habit-card-lift rounded-[var(--radius-lg)] border p-4 sm:p-5 ${
        done
          ? 'habit-card-done border-[var(--accent-primary)]/70 bg-[var(--accent-soft)]/30'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="font-display text-[1.0625rem] font-semibold text-[var(--text-primary)]">
            {habit.title}
          </h3>
          {habit.subtitle ? (
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">{habit.subtitle}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--text-muted)]">
            <span className="tabular">Target {habit.target} {habit.unit}</span>
            <span className="tabular inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[var(--focus-spark)]" aria-hidden="true" />
              {streak.current}d logged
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <label htmlFor={`metric-${habit.id}`} className="sr-only">
            {habit.title} ({habit.unit})
          </label>
          <input
            id={`metric-${habit.id}`}
            type="number"
            inputMode="decimal"
            step={habit.step}
            min={0}
            value={draft}
            placeholder={`${habit.target}…`}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitDraft();
            }}
            className="tabular h-11 w-28 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base font-semibold text-[var(--text-primary)]"
          />
          <span className="text-sm font-medium text-[var(--text-muted)]">{habit.unit}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Decrease ${habit.title} by ${habit.step} ${habit.unit}`}
            onClick={() => onChangeValue(stepDecimal(baseForStep, -habit.step, 0, 999))}
            className="interactive-surface inline-flex h-[42px] w-[42px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Increase ${habit.title} by ${habit.step} ${habit.unit}`}
            onClick={() => onChangeValue(stepDecimal(baseForStep, habit.step, 0, 999))}
            className="interactive-surface inline-flex h-[42px] w-[42px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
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
          {done ? `${loggedValue} ${habit.unit}` : 'Unlogged'}
        </span>
      </div>
    </article>
  );
}
