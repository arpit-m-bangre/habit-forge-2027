import { Flame, Shield, ShieldCheck } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import { isScheduledOn } from '../../domain/date.ts';
import {
  computeOverallStreak,
  countMonthlyFreezesUsed,
  isHabitCompletedForLog,
  MAX_MONTHLY_FREEZES,
} from '../../domain/streak.ts';

export function ScoreBanner() {
  const {
    todayKey,
    selectedDate,
    activeHabits,
    logsByDateAndHabit,
    freezesSet,
    actions,
  } = useHabits();

  const scheduled = activeHabits.filter((h) => isScheduledOn(h.scheduleDays, selectedDate));
  let completedCount = 0;
  let loggedHours = 0;
  let targetStudyHours = 0;

  for (const habit of scheduled) {
    const log = logsByDateAndHabit.get(`${selectedDate}:${habit.id}`);
    if (isHabitCompletedForLog(habit, log)) completedCount += 1;
    if (habit.unit === 'hrs' && !habit.id.includes('sleep')) {
      targetStudyHours += log?.targetSnapshot ?? habit.target;
      if (log) loggedHours += log.value;
    }
  }

  const pct = scheduled.length > 0 ? Math.round((completedCount / scheduled.length) * 100) : 0;
  const overallStreak = computeOverallStreak(activeHabits, logsByDateAndHabit, freezesSet, todayKey);
  const usedFreezes = countMonthlyFreezesUsed(freezesSet, selectedDate);
  const remainingFreezes = Math.max(0, MAX_MONTHLY_FREEZES - usedFreezes);
  const isDayFrozen = freezesSet.has(selectedDate);

  return (
    <section
      aria-label="Daily execution summary"
      className="atelier-card rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            Daily execution &bull; Stay focused. Stay calm. Be consistent.
          </p>
          <div className="flex items-baseline gap-3">
            <span className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {completedCount}/{scheduled.length}
            </span>
            <span className="tabular text-sm font-medium text-[var(--accent-primary)]">
              {pct}% complete
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
            <div className="text-xs text-[var(--text-muted)]">Study hours</div>
            <div className="tabular text-base font-semibold text-[var(--text-primary)]">
              {loggedHours.toFixed(1)} / {targetStudyHours.toFixed(1)} hrs
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
            <div className="text-xs text-[var(--text-muted)]">Active streak</div>
            <div className="tabular flex items-center gap-1.5 text-base font-semibold text-[var(--text-primary)]">
              <Flame className="h-4 w-4 text-[var(--shield-primary)]" aria-hidden="true" />
              <span>{overallStreak}d</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void actions.toggleShield(selectedDate)}
            aria-pressed={isDayFrozen}
            className={`interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border px-3.5 py-2 text-xs font-semibold ${
              isDayFrozen
                ? 'border-[var(--shield-primary)] bg-[var(--shield-soft)] text-[var(--shield-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isDayFrozen ? (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Shield className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isDayFrozen
                ? 'Shield Active'
                : `Grace Shield (${remainingFreezes}/${MAX_MONTHLY_FREEZES} left)`}
            </span>
          </button>
        </div>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]" aria-hidden="true">
        <div
          className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
          style={{ transform: `scaleX(${Math.min(1, pct / 100)})` }}
        />
      </div>
    </section>
  );
}
