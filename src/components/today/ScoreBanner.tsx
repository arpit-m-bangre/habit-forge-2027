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

  const coreHabits = activeHabits.filter(
    (h) => h.presetGroup !== 'routine_24h' && h.presetGroup !== 'fiverr_2_5h',
  );
  const scheduled = coreHabits.filter((h) => isScheduledOn(h.scheduleDays, selectedDate));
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
  const overallStreak = computeOverallStreak(coreHabits, logsByDateAndHabit, freezesSet, todayKey);
  const usedFreezes = countMonthlyFreezesUsed(freezesSet, selectedDate);
  const remainingFreezes = Math.max(0, MAX_MONTHLY_FREEZES - usedFreezes);
  const isDayFrozen = freezesSet.has(selectedDate);

  return (
    <section
      aria-label="Daily execution summary"
      className="studio-panel hero-spotlight rounded-[var(--radius-lg)] border p-5 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-base font-medium text-[var(--text-secondary)]">
            Daily execution &bull; Stay focused. Stay calm. Be consistent.
          </p>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-display tabular text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              {completedCount}/{scheduled.length}
            </span>
            <span className="tabular rounded-full bg-[var(--accent-soft)] px-3 py-1 text-sm font-semibold text-[var(--accent-primary)]">
              {pct}% complete
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-stretch gap-2.5 sm:gap-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2.5">
            <div className="text-[0.8125rem] font-medium text-[var(--text-muted)]">Study hours</div>
            <div className="tabular mt-0.5 text-lg font-semibold text-[var(--text-primary)]">
              {loggedHours.toFixed(1)} / {targetStudyHours.toFixed(1)} hrs
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2.5">
            <div className="text-[0.8125rem] font-medium text-[var(--text-muted)]">Active streak</div>
            <div className="tabular mt-0.5 flex items-center gap-1.5 text-lg font-semibold text-[var(--text-primary)]">
              <Flame className="h-4 w-4 text-[var(--focus-spark)]" aria-hidden="true" />
              <span>{overallStreak}d</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void actions.toggleShield(selectedDate)}
            aria-pressed={isDayFrozen}
            className={`interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold ${
              isDayFrozen
                ? 'border-[var(--shield-primary)] bg-[var(--shield-soft)] text-[var(--shield-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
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

      <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]" aria-hidden="true">
        <div
          className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
          style={{ transform: `scaleX(${Math.min(1, pct / 100)})` }}
        />
      </div>
    </section>
  );
}
