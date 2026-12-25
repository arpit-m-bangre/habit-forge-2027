import { useMemo, useState } from 'react';
import { useHabits } from '../../context/HabitProvider.tsx';
import type { DailyLog } from '../../db/schema.ts';
import { addDays, isScheduledOn } from '../../domain/date.ts';
import { computeHabitStreak, isHabitCompletedForLog } from '../../domain/streak.ts';
import { Heatmap2027 } from './Heatmap2027.tsx';
import { WeekdayBars } from './WeekdayBars.tsx';

type PeriodKey = '7' | '30' | '90' | '365';

const PERIODS: { key: PeriodKey; label: string; days: number }[] = [
  { key: '7', label: 'Week', days: 7 },
  { key: '30', label: 'Month', days: 30 },
  { key: '90', label: 'Quarter', days: 90 },
  { key: '365', label: 'Year', days: 365 },
];

export function AnalyticsView() {
  const {
    todayKey,
    activeHabits,
    allLogs,
    logsByDateAndHabit,
    freezesSet,
    setSelectedDate,
    setActiveView,
  } = useHabits();

  const [period, setPeriod] = useState<PeriodKey>('30');
  const [year, setYear] = useState<number>(() => (todayKey.startsWith('2026') ? 2027 : Number(todayKey.slice(0, 4))));

  const lookbackDays = Number(period);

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

  const periodStats = useMemo(() => {
    let totalDone = 0;
    let totalScheduled = 0;
    let totalHours = 0;

    for (let i = 0; i < lookbackDays; i++) {
      const key = addDays(todayKey, -i);
      for (const h of activeHabits) {
        if (!isScheduledOn(h.scheduleDays, key)) continue;
        totalScheduled += 1;
        const log = logsByDateAndHabit.get(`${key}:${h.id}`);
        if (isHabitCompletedForLog(h, log)) totalDone += 1;
        if (h.unit === 'hrs' && !h.id.includes('sleep') && log) {
          totalHours += log.value;
        }
      }
    }

    const rate = totalScheduled > 0 ? Math.round((totalDone / totalScheduled) * 100) : 0;
    return { totalDone, totalScheduled, rate, totalHours };
  }, [lookbackDays, todayKey, activeHabits, logsByDateAndHabit]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1" role="group" aria-label="Time window">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              aria-pressed={period === p.key}
              className={`interactive-surface min-h-[36px] rounded-[var(--radius-sm)] px-3 text-xs font-semibold ${
                period === p.key
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {[2026, 2027].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setYear(yr)}
              aria-pressed={year === yr}
              className={`tabular interactive-surface min-h-[36px] rounded-[var(--radius-sm)] border px-3 text-xs font-semibold ${
                year === yr
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      <section aria-label="Period summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Completion Rate</div>
          <div className="tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {periodStats.rate}%
          </div>
          <div className="tabular mt-0.5 text-xs text-[var(--text-secondary)]">
            {periodStats.totalDone} / {periodStats.totalScheduled} checks
          </div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Focused Deep Work</div>
          <div className="tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {periodStats.totalHours.toFixed(1)} hrs
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">Last {lookbackDays} days</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Grace Shields Used</div>
          <div className="tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {freezesSet.size}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">All recorded months</div>
        </div>
      </section>

      <Heatmap2027
        year={year}
        activeHabits={activeHabits}
        logsByDateAndHabit={logsByDateAndHabit}
        freezesSet={freezesSet}
        onSelectDate={(dateKey) => {
          setSelectedDate(dateKey);
          setActiveView('today');
        }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <WeekdayBars
          activeHabits={activeHabits}
          logsByDateAndHabit={logsByDateAndHabit}
          anchorDateKey={todayKey}
          lookbackDays={lookbackDays}
        />

        <section
          aria-label="Habit streak breakdown"
          className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">Habit Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-medium">Habit</th>
                  <th className="py-2 px-2 font-medium text-right">Current</th>
                  <th className="py-2 pl-2 font-medium text-right">Best</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeHabits.map((h) => {
                  const s = computeHabitStreak(
                    h,
                    logsGroupedByHabit.get(h.id) ?? new Map<string, DailyLog>(),
                    freezesSet,
                    todayKey,
                  );
                  return (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-3 font-medium text-[var(--text-primary)]">{h.title}</td>
                      <td className="tabular py-2.5 px-2 text-right font-semibold text-[var(--accent-primary)]">
                        {s.current}d
                      </td>
                      <td className="tabular py-2.5 pl-2 text-right text-[var(--text-secondary)]">
                        {s.longest}d
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
