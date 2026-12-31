import { isDateIn2027OrLater } from '../../db/database.ts';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { addDays, getDayOfWeek, isScheduledOn } from '../../domain/date.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';

interface WeekdayBarsProps {
  activeHabits: Habit[];
  logsByDateAndHabit: ReadonlyMap<string, DailyLog>;
  anchorDateKey: string;
  lookbackDays: number;
}

const WEEKDAYS = [
  { dow: 1, label: 'Mon' },
  { dow: 2, label: 'Tue' },
  { dow: 3, label: 'Wed' },
  { dow: 4, label: 'Thu' },
  { dow: 5, label: 'Fri' },
  { dow: 6, label: 'Sat' },
  { dow: 0, label: 'Sun' },
];

export function WeekdayBars({
  activeHabits,
  logsByDateAndHabit,
  anchorDateKey,
  lookbackDays,
}: WeekdayBarsProps) {
  const totals = new Map<number, { done: number; scheduled: number }>();
  for (const w of WEEKDAYS) totals.set(w.dow, { done: 0, scheduled: 0 });

  for (let i = 0; i < lookbackDays; i++) {
    const key = addDays(anchorDateKey, -i);
    if (!isDateIn2027OrLater(key)) continue;
    const dow = getDayOfWeek(key);
    const bucket = totals.get(dow);
    if (!bucket) continue;

    for (const h of activeHabits) {
      if (!isScheduledOn(h.scheduleDays, key)) continue;
      bucket.scheduled += 1;
      if (isHabitCompletedForLog(h, logsByDateAndHabit.get(`${key}:${h.id}`))) {
        bucket.done += 1;
      }
    }
  }

  return (
    <section
      aria-label="Weekday consistency"
      className="studio-panel rounded-[var(--radius-lg)] border p-5"
    >
      <h2 className="font-display mb-3.5 text-lg font-semibold text-[var(--text-primary)]">
        Weekday Consistency
      </h2>
      <div className="space-y-3">
        {WEEKDAYS.map(({ dow, label }) => {
          const stat = totals.get(dow) ?? { done: 0, scheduled: 0 };
          const pct = stat.scheduled > 0 ? Math.round((stat.done / stat.scheduled) * 100) : 0;
          return (
            <div key={dow} className="grid grid-cols-[48px_1fr_52px] items-center gap-3 text-sm">
              <span className="font-semibold text-[var(--text-secondary)]">{label}</span>
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]" aria-hidden="true">
                <div
                  className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
                  style={{ transform: `scaleX(${pct / 100})` }}
                />
              </div>
              <span className="tabular text-right font-semibold text-[var(--text-primary)]">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
