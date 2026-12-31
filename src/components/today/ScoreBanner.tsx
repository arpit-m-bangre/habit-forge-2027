import { useHabits } from '../../context/HabitProvider.tsx';
import { isScheduledOn } from '../../domain/date.ts';
import {
  computeOverallStreak,
  countMonthlyFreezesUsed,
  isHabitCompletedForLog,
  MAX_MONTHLY_FREEZES,
} from '../../domain/streak.ts';
import { ShieldCrestWidget, StreakCrestWidget } from '../ui/ClayWidgets.tsx';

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

  const pct =
    targetStudyHours > 0
      ? Math.min(100, Math.round((loggedHours / targetStudyHours) * 100))
      : scheduled.length > 0
        ? Math.round((completedCount / scheduled.length) * 100)
        : 0;
  const overallStreak = computeOverallStreak(coreHabits, logsByDateAndHabit, freezesSet, todayKey);
  const usedFreezes = countMonthlyFreezesUsed(freezesSet, selectedDate);
  const remainingFreezes = Math.max(0, MAX_MONTHLY_FREEZES - usedFreezes);
  const isDayFrozen = freezesSet.has(selectedDate);

  return (
    <section
      aria-label="Daily Study Plan summary"
      className="studio-panel hero-spotlight rounded-[var(--radius-lg)] border px-5 py-5 sm:px-6 sm:py-6"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="font-display text-base font-semibold text-[var(--text-secondary)]">
              Daily Study Plan
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <span className="font-display tabular text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[2.15rem]">
                {loggedHours.toFixed(1)} / {targetStudyHours.toFixed(1)} hrs
              </span>
            </div>
          </div>

          <div
            className="h-2.5 w-full max-w-md overflow-hidden rounded-full bg-[var(--bg-subtle)]"
            aria-hidden="true"
          >
            <div
              className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
              style={{ transform: `scaleX(${Math.min(1, pct / 100)})` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[var(--text-muted)]">
            <span className="tabular font-medium">{pct}% completed</span>
            <span aria-hidden="true">&bull;</span>
            <span className="tabular">
              {completedCount}/{scheduled.length} blocks
            </span>
          </div>
        </div>

        {/* Cute 3D Terracotta Streak & Golden Grace Shield Crests */}
        <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
          <StreakCrestWidget days={overallStreak} />
          <ShieldCrestWidget
            remaining={remainingFreezes}
            max={MAX_MONTHLY_FREEZES}
            active={isDayFrozen}
            onClick={() => void actions.toggleShield(selectedDate)}
          />
        </div>
      </div>
    </section>
  );
}
