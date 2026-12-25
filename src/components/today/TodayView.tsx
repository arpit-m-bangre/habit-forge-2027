import { useMemo } from 'react';
import { useHabits } from '../../context/HabitProvider.tsx';
import type { DailyLog } from '../../db/schema.ts';
import { isScheduledOn } from '../../domain/date.ts';
import { StudyBuddyPod } from '../buddy/StudyBuddyPod.tsx';
import { BooleanHabitCard } from './BooleanHabitCard.tsx';
import { DateRibbon } from './DateRibbon.tsx';
import { MetricHabitCard } from './MetricHabitCard.tsx';
import { NumericHabitCard } from './NumericHabitCard.tsx';
import { PresetSwitcher } from './PresetSwitcher.tsx';
import { ScoreBanner } from './ScoreBanner.tsx';

export function TodayView() {
  const {
    todayKey,
    selectedDate,
    activeHabits,
    allLogs,
    logsByDateAndHabit,
    freezesSet,
    openCreateModal,
    openEditModal,
    timer,
    setGazeTarget,
    actions,
  } = useHabits();

  const logsGroupedByHabit = useMemo(() => {
    const grouped = new Map<string, Map<string, DailyLog>>();
    for (const log of allLogs) {
      let inner = grouped.get(log.habitId);
      if (!inner) {
        inner = new Map<string, DailyLog>();
        grouped.set(log.habitId, inner);
      }
      inner.set(log.dateKey, log);
    }
    return grouped;
  }, [allLogs]);

  const scheduledToday = activeHabits.filter((h) => isScheduledOn(h.scheduleDays, selectedDate));
  const offDayHabits = activeHabits.filter((h) => !isScheduledOn(h.scheduleDays, selectedDate));

  return (
    <div className="space-y-5">
      <ScoreBanner />

      <div className="space-y-3">
        <DateRibbon />
        <PresetSwitcher />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-1 lg:order-2 lg:sticky lg:top-24">
          <StudyBuddyPod />
        </div>

        <div className="order-2 lg:order-1 space-y-3.5">
          {scheduledToday.length === 0 ? (
            <div className="studio-panel rounded-[var(--radius-lg)] border p-6 text-center">
              <p className="text-base text-[var(--text-secondary)]">
                No habits scheduled for this day.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="interactive-surface mt-4 inline-flex min-h-[42px] items-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
              >
                Add Habit
              </button>
            </div>
          ) : (
            <section aria-label="Scheduled habits" className="space-y-3.5">
              {scheduledToday.map((habit) => {
                const log = logsByDateAndHabit.get(`${selectedDate}:${habit.id}`);
                const habitLogsByDate = logsGroupedByHabit.get(habit.id) ?? new Map<string, DailyLog>();

                if (habit.kind === 'boolean') {
                  return (
                    <BooleanHabitCard
                      key={habit.id}
                      habit={habit}
                      selectedDate={selectedDate}
                      todayKey={todayKey}
                      log={log}
                      habitLogsByDate={habitLogsByDate}
                      allLogsMap={logsByDateAndHabit}
                      freezesSet={freezesSet}
                      onToggle={() => void actions.toggleBooleanHabit(habit, selectedDate)}
                      onEdit={() => openEditModal(habit)}
                      onArchive={() => void actions.archiveWithUndo(habit)}
                    />
                  );
                }

                if (habit.kind === 'metric') {
                  return (
                    <MetricHabitCard
                      key={habit.id}
                      habit={habit}
                      selectedDate={selectedDate}
                      todayKey={todayKey}
                      log={log}
                      habitLogsByDate={habitLogsByDate}
                      allLogsMap={logsByDateAndHabit}
                      freezesSet={freezesSet}
                      onChangeValue={(val) => void actions.logHabitValue(habit, selectedDate, val)}
                      onEdit={() => openEditModal(habit)}
                      onArchive={() => void actions.archiveWithUndo(habit)}
                    />
                  );
                }

                return (
                  <NumericHabitCard
                    key={habit.id}
                    habit={habit}
                    selectedDate={selectedDate}
                    todayKey={todayKey}
                    log={log}
                    habitLogsByDate={habitLogsByDate}
                    allLogsMap={logsByDateAndHabit}
                    freezesSet={freezesSet}
                    isFocusing={timer.running && timer.habitId === habit.id}
                    onFocusToggle={() => {
                      if (timer.running && timer.habitId === habit.id) {
                        actions.pauseFocusTimer();
                      } else {
                        actions.startFocusHabit(habit);
                      }
                    }}
                    onInspectRect={(rect) =>
                      setGazeTarget(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null)
                    }
                    onChangeValue={(val) => void actions.logHabitValue(habit, selectedDate, val)}
                    onEdit={() => openEditModal(habit)}
                    onArchive={() => void actions.archiveWithUndo(habit)}
                  />
                );
              })}
            </section>
          )}

          {offDayHabits.length > 0 ? (
            <section aria-label="Off-day habits" className="pt-2">
              <h3 className="mb-2 text-sm font-semibold text-[var(--text-muted)]">
                Rest / Off-Schedule Today ({offDayHabits.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {offDayHabits.map((h) => (
                  <span
                    key={h.id}
                    className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--text-secondary)]"
                  >
                    {h.title}
                  </span>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
