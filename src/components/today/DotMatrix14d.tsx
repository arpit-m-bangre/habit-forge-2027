import type { DailyLog, Habit } from '../../db/schema.ts';
import { buildDateRibbon, formatLongDate, isScheduledOn } from '../../domain/date.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';

interface DotMatrix14dProps {
  habit: Habit;
  anchorDateKey: string;
  logsByDate: ReadonlyMap<string, DailyLog>;
  freezesSet: ReadonlySet<string>;
}

export function DotMatrix14d({
  habit,
  anchorDateKey,
  logsByDate,
  freezesSet,
}: DotMatrix14dProps) {
  const days = buildDateRibbon(anchorDateKey, 14);

  return (
    <div className="flex items-center gap-1" aria-label="Last 14 days history">
      {days.map((dateKey) => {
        const log = logsByDate.get(`${dateKey}:${habit.id}`);
        const done = isHabitCompletedForLog(habit, log);
        const frozen = freezesSet.has(dateKey);
        const scheduled = isScheduledOn(habit.scheduleDays, dateKey);

        let bg = 'bg-[var(--bg-subtle)]';
        let label = 'Missed or pending';
        if (done) {
          bg = 'bg-[var(--accent-primary)]';
          label = 'Completed';
        } else if (frozen) {
          bg = 'bg-[var(--shield-primary)]';
          label = 'Grace Shield';
        } else if (!scheduled) {
          bg = 'bg-transparent border border-[var(--border-subtle)]';
          label = 'Off day';
        }

        return (
          <span
            key={dateKey}
            title={`${formatLongDate(dateKey)}: ${label}`}
            className={`h-2.5 w-2.5 rounded-[2px] ${bg}`}
          />
        );
      })}
    </div>
  );
}
