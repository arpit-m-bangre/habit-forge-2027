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

  const [windowEndKey, setWindowEndKey] = useState<string>(() => todayKey);

  // Keep selectedDate visible inside the 7-day floating ribbon window when navigating into the past
  useEffect(() => {
    const windowStart = addDays(windowEndKey, -6);
    if (selectedDate < windowStart) {
      setWindowEndKey(selectedDate);
    } else if (selectedDate > windowEndKey) {
      setWindowEndKey(selectedDate > todayKey ? todayKey : selectedDate);
    }
  }, [selectedDate, windowEndKey, todayKey]);

  const ribbonDays = useMemo(() => buildDateRibbon(windowEndKey, 7), [windowEndKey]);
  const isViewingPast = selectedDate !== todayKey;

  return (
    <section aria-label="Date navigation" className="py-1">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          aria-label="Previous day"
          onClick={() => setSelectedDate(addDays(selectedDate, -1))}
          className="interactive-surface inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="grid flex-1 grid-cols-7 gap-1 sm:gap-2">
          {ribbonDays.map((dateKey) => {
            const isSelected = dateKey === selectedDate;
            const isFrozen = freezesSet.has(dateKey);
            const scheduled = activeHabits.filter(
              (h) =>
                isScheduledOn(h.scheduleDays, dateKey) &&
                h.presetGroup !== 'routine_24h' &&
                h.presetGroup !== 'fiverr_2_5h',
            );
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
                className={`interactive-surface flex min-h-[66px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-2 ${
                  isSelected
                    ? 'floating-pill-shadow bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/80 hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  className={`text-xs font-medium ${
                    isSelected ? 'text-[var(--text-on-accent)]/90' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {formatShortWeekday(dateKey)}
                </span>
                <span
                  className={`font-display tabular text-base font-bold ${
                    isSelected
                      ? 'text-[var(--text-on-accent)]'
                      : allDone || partial
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-primary)]'
                  }`}
                >
                  {formatDayNumber(dateKey)}
                </span>
                <span className="flex h-2 items-center justify-center" aria-hidden="true">
                  {isFrozen ? (
                    <Shield
                      className={`h-2.5 w-2.5 ${
                        isSelected ? 'text-[var(--text-on-accent)]' : 'text-[var(--shield-primary)]'
                      }`}
                    />
                  ) : allDone ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-[var(--text-on-accent)]' : 'bg-[var(--accent-primary)]'
                      }`}
                    />
                  ) : partial ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-[var(--text-on-accent)]/75' : 'bg-[var(--focus-spark)]'
                      }`}
                    />
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-transparent" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Next day"
          disabled={selectedDate >= todayKey}
          onClick={() => setSelectedDate(addDays(selectedDate, 1))}
          className="interactive-surface inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {isViewingPast ? (
        <div className="mt-2 flex items-center justify-between px-2 text-xs text-[var(--text-muted)]">
          <span>Viewing {formatLongDate(selectedDate)}</span>
          <button
            type="button"
            onClick={() => {
              setWindowEndKey(todayKey);
              setSelectedDate(todayKey);
            }}
            className="interactive-surface rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
          >
            Jump to Today
          </button>
        </div>
      ) : null}
    </section>
  );
}
