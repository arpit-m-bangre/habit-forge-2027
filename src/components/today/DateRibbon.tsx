import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  addDays,
  buildDateRibbon,
  formatDayNumber,
  formatLongDate,
  formatShortWeekday,
  isScheduledOn,
} from '../../domain/date.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';

export function DateRibbon() {
  const {
    todayKey,
    selectedDate,
    setSelectedDate,
    activeHabits,
    logsByDateAndHabit,
    freezesSet,
  } = useHabits();

  const [windowEndKey, setWindowEndKey] = useState<string>(() =>
    selectedDate > todayKey ? todayKey : todayKey,
  );

  // Keep selectedDate visible inside the 14-day ribbon window whenever user navigates >14d back
  useEffect(() => {
    const windowStart = addDays(windowEndKey, -13);
    if (selectedDate < windowStart) {
      setWindowEndKey(selectedDate);
    } else if (selectedDate > windowEndKey) {
      setWindowEndKey(selectedDate > todayKey ? todayKey : selectedDate);
    }
  }, [selectedDate, windowEndKey, todayKey]);

  const ribbonDays = useMemo(() => buildDateRibbon(windowEndKey, 14), [windowEndKey]);
  const isViewingPast = selectedDate !== todayKey;

  return (
    <section
      aria-label="Date navigation"
      className="atelier-card rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            {formatLongDate(selectedDate)}
          </h2>
          {selectedDate === todayKey ? (
            <span className="rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-primary)]">
              Today
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {isViewingPast ? (
            <button
              type="button"
              onClick={() => {
                setWindowEndKey(todayKey);
                setSelectedDate(todayKey);
              }}
              className="interactive-surface min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Jump to Today
            </button>
          ) : null}

          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setSelectedDate(addDays(selectedDate, -1))}
            className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Next day"
            disabled={selectedDate >= todayKey}
            onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
        {ribbonDays.map((dateKey) => {
          const isSelected = dateKey === selectedDate;
          const isFrozen = freezesSet.has(dateKey);
          const scheduled = activeHabits.filter((h) => isScheduledOn(h.scheduleDays, dateKey));
          const doneCount = scheduled.filter((h) =>
            isHabitCompletedForLog(h, logsByDateAndHabit.get(`${dateKey}:${h.id}`)),
          ).length;
          const allDone = scheduled.length > 0 && doneCount === scheduled.length;
          const partial = doneCount > 0 && !allDone;

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => setSelectedDate(dateKey)}
              aria-label={`${formatLongDate(dateKey)}, ${doneCount} of ${scheduled.length} completed`}
              aria-pressed={isSelected}
              className={`interactive-surface flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border px-1 py-1.5 ${
                isSelected
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className="text-[11px] font-medium">{formatShortWeekday(dateKey)}</span>
              <span className="tabular text-sm font-semibold">{formatDayNumber(dateKey)}</span>
              <span className="flex h-2.5 items-center justify-center" aria-hidden="true">
                {isFrozen ? (
                  <Shield className="h-2.5 w-2.5 text-[var(--shield-primary)]" />
                ) : allDone ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                ) : partial ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-transparent" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
