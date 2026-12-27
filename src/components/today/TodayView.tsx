import { useEffect, useMemo, useState } from 'react';
import { Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { isScheduledOn } from '../../domain/date.ts';
import { StudyBuddyPod } from '../buddy/StudyBuddyPod.tsx';
import { BooleanHabitCard } from './BooleanHabitCard.tsx';
import { DateRibbon } from './DateRibbon.tsx';
import { MetricHabitCard } from './MetricHabitCard.tsx';
import { NumericHabitCard } from './NumericHabitCard.tsx';
import { Routine24hSection } from './Routine24hSection.tsx';
import { ScoreBanner } from './ScoreBanner.tsx';

const FIVERR_COLLAPSE_KEY = 'hf2027_sec_fiverr_collapsed';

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

  const [fiverrCollapsed, setFiverrCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(FIVERR_COLLAPSE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FIVERR_COLLAPSE_KEY, fiverrCollapsed ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [fiverrCollapsed]);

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

  const studyHabits = scheduledToday.filter(
    (h) => h.presetGroup !== 'routine_24h' && h.presetGroup !== 'fiverr_2_5h',
  );
  const routine24hHabits = scheduledToday.filter((h) => h.presetGroup === 'routine_24h');
  const fiverrHabits = scheduledToday.filter((h) => h.presetGroup === 'fiverr_2_5h');

  let fiverrLogged = 0;
  let fiverrTarget = 0;
  for (const h of fiverrHabits) {
    const log = logsByDateAndHabit.get(`${selectedDate}:${h.id}`);
    if (h.unit === 'hrs') {
      fiverrTarget += log?.targetSnapshot ?? h.target;
      if (log) fiverrLogged += log.value;
    }
  }
  const fiverrPct = fiverrTarget > 0 ? Math.min(100, Math.round((fiverrLogged / fiverrTarget) * 100)) : 0;

  const renderHabitCard = (habit: Habit) => {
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
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ScoreBanner />
      <DateRibbon />

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-1 lg:order-2 lg:sticky lg:top-24">
          <StudyBuddyPod />
        </div>

        <div className="order-2 lg:order-1 space-y-5">
          {scheduledToday.length === 0 ? (
            <div className="studio-panel rounded-[var(--radius-lg)] border p-6 text-center">
              <p className="text-base text-[var(--text-secondary)]">
                No habits scheduled for this day.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="interactive-surface hover-glow-accent mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
              >
                Add Habit
              </button>
            </div>
          ) : (
            <>
              {studyHabits.length > 0 ? (
                <section aria-label="Scheduled habits" className="space-y-3.5">
                  {studyHabits.map(renderHabitCard)}
                </section>
              ) : null}

              {routine24hHabits.length > 0 ? (
                <Routine24hSection
                  habits={routine24hHabits}
                  selectedDate={selectedDate}
                  logsByDateAndHabit={logsByDateAndHabit}
                  onToggle={(habit) => void actions.toggleBooleanHabit(habit, selectedDate)}
                  onEdit={openEditModal}
                  onArchive={(habit) => void actions.archiveWithUndo(habit)}
                />
              ) : null}

              {fiverrHabits.length > 0 ? (
                <section
                  aria-label="2.5 hr Fiverr Work"
                  className="studio-panel rounded-[var(--radius-lg)] border p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setFiverrCollapsed((prev) => !prev)}
                      aria-expanded={!fiverrCollapsed}
                      className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--focus-spark-soft)] text-[var(--focus-spark)]"
                        aria-hidden="true"
                      >
                        <Briefcase className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                            2.5 hr Fiverr Work
                          </h2>
                          <span className="tabular rounded-full bg-[var(--focus-spark-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--focus-spark)]">
                            {fiverrLogged.toFixed(1)} / {fiverrTarget.toFixed(1)} hrs
                          </span>
                        </div>
                        <p className="text-sm text-[var(--text-muted)]">
                          Separate freelance &amp; gig track &bull; {fiverrPct}%
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFiverrCollapsed((prev) => !prev)}
                      aria-label={
                        fiverrCollapsed
                          ? 'Expand 2.5 hr Fiverr Work section'
                          : 'Collapse 2.5 hr Fiverr Work section'
                      }
                      className="interactive-surface inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      {fiverrCollapsed ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div
                    className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                    aria-hidden="true"
                  >
                    <div
                      className="progress-fill h-full w-full rounded-full bg-[var(--focus-spark)]"
                      style={{ transform: `scaleX(${Math.min(1, fiverrPct / 100)})` }}
                    />
                  </div>

                  {!fiverrCollapsed ? (
                    <div className="mt-4 space-y-3.5">{fiverrHabits.map(renderHabitCard)}</div>
                  ) : null}
                </section>
              ) : null}
            </>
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
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm text-[var(--text-secondary)]"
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
