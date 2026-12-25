import { useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { buildYearGrid, formatLongDate, isScheduledOn } from '../../domain/date.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';

interface Heatmap2027Props {
  year: number;
  activeHabits: Habit[];
  logsByDateAndHabit: ReadonlyMap<string, DailyLog>;
  freezesSet: ReadonlySet<string>;
  onSelectDate: (dateKey: string) => void;
}

export function Heatmap2027({
  year,
  activeHabits,
  logsByDateAndHabit,
  freezesSet,
  onSelectDate,
}: Heatmap2027Props) {
  const cells = useMemo(() => buildYearGrid(year), [year]);
  const [inspectedKey, setInspectedKey] = useState<string | null>(null);

  const cellStats = useMemo(() => {
    const map = new Map<string, { done: number; scheduled: number; frozen: boolean; level: number }>();
    for (const cell of cells) {
      if (!cell.inYear) continue;
      const frozen = freezesSet.has(cell.dateKey);
      const scheduled = activeHabits.filter((h) => isScheduledOn(h.scheduleDays, cell.dateKey));
      let done = 0;
      for (const h of scheduled) {
        if (isHabitCompletedForLog(h, logsByDateAndHabit.get(`${cell.dateKey}:${h.id}`))) {
          done += 1;
        }
      }
      let level = 0;
      if (frozen) {
        level = -1;
      } else if (scheduled.length > 0 && done > 0) {
        const ratio = done / scheduled.length;
        if (ratio >= 1) level = 4;
        else if (ratio >= 0.75) level = 3;
        else if (ratio >= 0.4) level = 2;
        else level = 1;
      }
      map.set(cell.dateKey, { done, scheduled: scheduled.length, frozen, level });
    }
    return map;
  }, [cells, activeHabits, logsByDateAndHabit, freezesSet]);

  const inspected = inspectedKey ? cellStats.get(inspectedKey) : undefined;

  const getFill = (level: number): string => {
    if (level === -1) return 'var(--heat-freeze)';
    if (level === 1) return 'var(--heat-1)';
    if (level === 2) return 'var(--heat-2)';
    if (level === 3) return 'var(--heat-3)';
    if (level === 4) return 'var(--heat-4)';
    return 'var(--heat-0)';
  };

  return (
    <section
      aria-label={`${year} contribution heatmap`}
      className="studio-panel rounded-[var(--radius-lg)] border p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {year} Execution Grid
          </h2>
          <p className="mt-0.5 text-base text-[var(--text-secondary)]">
            Click any cell to inspect or jump to that day.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-[var(--text-muted)]">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="h-3.5 w-3.5 rounded-[3px]"
              style={{ backgroundColor: getFill(lvl) }}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
          <span className="ml-2 inline-flex items-center gap-1">
            <Shield className="h-3.5 w-3.5 text-[var(--shield-primary)]" aria-hidden="true" />
            Shield
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <svg
          viewBox="0 0 774 126"
          className="h-auto min-w-[660px] w-full"
          role="img"
          aria-label={`${year} daily habit completion heatmap`}
        >
          {/* Month labels */}
          {(() => {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const seen = new Set<number>();
            return cells.map((cell) => {
              if (!cell.inYear) return null;
              const monthIdx = Number(cell.dateKey.slice(5, 7)) - 1;
              if (seen.has(monthIdx)) return null;
              seen.add(monthIdx);
              return (
                <text
                  key={`m-${monthIdx}`}
                  x={cell.weekIndex * 14 + 32}
                  y={12}
                  fontSize="10.5"
                  fontWeight="600"
                  fill="var(--text-muted)"
                  fontFamily="var(--font-sans)"
                >
                  {months[monthIdx]}
                </text>
              );
            });
          })()}

          {/* Weekday row labels */}
          {[
            { row: 1, label: 'Mon' },
            { row: 3, label: 'Wed' },
            { row: 5, label: 'Fri' },
          ].map((d) => (
            <text
              key={d.label}
              x={2}
              y={d.row * 14 + 30}
              fontSize="10"
              fontWeight="500"
              fill="var(--text-muted)"
              fontFamily="var(--font-sans)"
            >
              {d.label}
            </text>
          ))}

          {cells.map((cell) => {
            if (!cell.inYear) return null;
            const stat = cellStats.get(cell.dateKey);
            const x = cell.weekIndex * 14 + 32;
            const y = cell.dayOfWeek * 14 + 21;
            const fill = getFill(stat?.level ?? 0);
            const isInspected = inspectedKey === cell.dateKey;

            return (
              <rect
                key={cell.dateKey}
                x={x}
                y={y}
                width={11}
                height={11}
                rx={2.5}
                fill={fill}
                stroke={isInspected ? 'var(--text-primary)' : 'none'}
                strokeWidth={isInspected ? 1.5 : 0}
                className="cursor-pointer"
                tabIndex={0}
                role="button"
                aria-label={`${formatLongDate(cell.dateKey)}: ${stat?.done ?? 0} of ${stat?.scheduled ?? 0}${stat?.frozen ? ', Grace Shield' : ''}`}
                onClick={() => setInspectedKey(cell.dateKey)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedKey(cell.dateKey);
                  }
                }}
              >
                <title>
                  {`${formatLongDate(cell.dateKey)}: ${stat?.done ?? 0}/${stat?.scheduled ?? 0}${stat?.frozen ? ' (Shield)' : ''}`}
                </title>
              </rect>
            );
          })}
        </svg>
      </div>

      {inspectedKey && inspected ? (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm">
          <div className="text-[var(--text-primary)]">
            <span className="font-semibold">{formatLongDate(inspectedKey)}</span>
            <span className="mx-2 text-[var(--text-muted)]">|</span>
            <span className="tabular font-medium">
              {inspected.done}/{inspected.scheduled} completed
            </span>
            {inspected.frozen ? (
              <span className="ml-2 font-semibold text-[var(--shield-primary)]">Grace Shield active</span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(inspectedKey)}
            className="interactive-surface min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-3 font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
          >
            Open Day
          </button>
        </div>
      ) : null}
    </section>
  );
}
