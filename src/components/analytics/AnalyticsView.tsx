import { useMemo, useState } from 'react';
import { useHabits } from '../../context/HabitProvider.tsx';
import { isDateIn2027OrLater } from '../../db/database.ts';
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

const ACTIVE_LEDGER_YEAR = 2027;

function sectionBadgeLabel(presetGroup: string): string | null {
  if (presetGroup === 'routine_24h') return '24 hr';
  if (presetGroup === 'fiverr_2_5h') return 'Fiverr';
  if (presetGroup === 'daily_6h') return 'Study';
  return null;
}

export function AnalyticsView() {
  const {
    todayKey,
    activeHabits,
    allLogs,
    freezesSet,
    setSelectedDate,
    setActiveView,
  } = useHabits();

  const [period, setPeriod] = useState<PeriodKey>('30');
  const lookbackDays = Number(period);

  // Strictly scope all Ledger metrics, heatmap, and streaks to 2027+ data only
  const logs2027 = useMemo(
    () => allLogs.filter((l) => isDateIn2027OrLater(l.dateKey)),
    [allLogs],
  );

  const logsByDateAndHabit2027 = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const log of logs2027) {
      map.set(`${log.dateKey}:${log.habitId}`, log);
    }
    return map;
  }, [logs2027]);

  const freezes2027 = useMemo(() => {
    const next = new Set<string>();
    for (const dk of freezesSet) {
      if (isDateIn2027OrLater(dk)) next.add(dk);
    }
    return next;
  }, [freezesSet]);

  const logsGroupedByHabit = useMemo(() => {
    const grouped = new Map<string, Map<string, DailyLog>>();
    for (const log of logs2027) {
      let inner = grouped.get(log.habitId);
      if (!inner) {
        inner = new Map<string, DailyLog>();
        grouped.set(log.habitId, inner);
      }
      inner.set(log.dateKey, log);
    }
    return grouped;
  }, [logs2027]);

  const periodStats = useMemo(() => {
    let totalDone = 0;
    let totalScheduled = 0;
    let totalHours = 0;

    for (let i = 0; i < lookbackDays; i++) {
      const key = addDays(todayKey, -i);
      if (!isDateIn2027OrLater(key)) continue;
      for (const h of activeHabits) {
        if (!isScheduledOn(h.scheduleDays, key)) continue;
        totalScheduled += 1;
        const log = logsByDateAndHabit2027.get(`${key}:${h.id}`);
        if (isHabitCompletedForLog(h, log)) totalDone += 1;
        if (h.unit === 'hrs' && !h.id.includes('sleep') && log) {
          totalHours += log.value;
        }
      }
    }

    const rate = totalScheduled > 0 ? Math.round((totalDone / totalScheduled) * 100) : 0;
    return { totalDone, totalScheduled, rate, totalHours };
  }, [lookbackDays, todayKey, activeHabits, logsByDateAndHabit2027]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[1.75rem] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[2rem]">
          2027 Ledger
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="studio-panel flex flex-wrap items-center gap-1 rounded-[var(--radius-md)] border p-1"
            role="group"
            aria-label="Time window"
          >
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                aria-pressed={period === p.key}
                className={`interactive-surface min-h-[38px] rounded-[var(--radius-sm)] px-3.5 text-sm font-semibold ${
                  period === p.key
                    ? 'floating-pill-shadow bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="tabular inline-flex min-h-[40px] items-center rounded-[var(--radius-md)] border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-4 text-sm font-bold text-[var(--accent-primary)]">
            {ACTIVE_LEDGER_YEAR} Only
          </span>
        </div>
      </div>

      <section aria-label="Period summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="studio-panel rounded-[var(--radius-lg)] border p-5">
          <div className="font-display text-sm font-semibold text-[var(--text-muted)]">
            Completion Rate
          </div>
          <div className="tabular mt-1.5 text-3xl font-extrabold text-[var(--text-primary)]">
            {periodStats.rate}%
          </div>
          <div className="tabular mt-1 text-sm text-[var(--text-secondary)]">
            {periodStats.totalDone} / {periodStats.totalScheduled} checks (2027)
          </div>
        </div>

        <div className="studio-panel rounded-[var(--radius-lg)] border p-5">
          <div className="font-display text-sm font-semibold text-[var(--text-muted)]">
            Focused Deep Work
          </div>
          <div className="tabular mt-1.5 text-3xl font-extrabold text-[var(--text-primary)]">
            {periodStats.totalHours.toFixed(1)} hrs
          </div>
          <div className="mt-1 text-sm text-[var(--text-secondary)]">
            2027 · Last {lookbackDays} days
          </div>
        </div>

        <div className="studio-panel rounded-[var(--radius-lg)] border p-5">
          <div className="font-display text-sm font-semibold text-[var(--text-muted)]">
            Grace Shields Used
          </div>
          <div className="tabular mt-1.5 text-3xl font-extrabold text-[var(--text-primary)]">
            {freezes2027.size}
          </div>
          <div className="mt-1 text-sm text-[var(--text-secondary)]">2027 recorded months</div>
        </div>
      </section>

      <Heatmap2027
        year={ACTIVE_LEDGER_YEAR}
        activeHabits={activeHabits}
        logsByDateAndHabit={logsByDateAndHabit2027}
        freezesSet={freezes2027}
        onSelectDate={(dateKey) => {
          setSelectedDate(dateKey);
          setActiveView('today');
        }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <WeekdayBars
          activeHabits={activeHabits}
          logsByDateAndHabit={logsByDateAndHabit2027}
          anchorDateKey={todayKey}
          lookbackDays={lookbackDays}
        />

        <section
          aria-label="Habit streak breakdown"
          className="studio-panel rounded-[var(--radius-lg)] border p-5"
        >
          <h3 className="font-display mb-3.5 text-lg font-bold text-[var(--text-primary)]">
            Habit Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3 font-semibold">Habit</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Current</th>
                  <th className="py-2.5 pl-2 text-right font-semibold">Best</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeHabits.map((h) => {
                  const s = computeHabitStreak(
                    h,
                    logsGroupedByHabit.get(h.id) ?? new Map<string, DailyLog>(),
                    freezes2027,
                    todayKey,
                  );
                  const badge = sectionBadgeLabel(h.presetGroup);
                  return (
                    <tr key={h.id}>
                      <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                        <span className="inline-flex flex-wrap items-center gap-2">
                          <span>{h.title}</span>
                          {badge ? (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${
                                h.presetGroup === 'fiverr_2_5h'
                                  ? 'bg-[var(--focus-spark-soft)] text-[var(--focus-spark)]'
                                  : h.presetGroup === 'routine_24h'
                                    ? 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                                    : 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              }`}
                            >
                              {badge}
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td className="tabular py-3 px-2 text-right font-semibold text-[var(--accent-primary)]">
                        {s.current}d
                      </td>
                      <td className="tabular py-3 pl-2 text-right text-[var(--text-secondary)]">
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
