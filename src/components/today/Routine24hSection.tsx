import { useEffect, useState } from 'react';
import { Archive, Check, ChevronDown, ChevronUp, Clock, Pencil } from 'lucide-react';
import type { DailyLog, Habit } from '../../db/schema.ts';
import { isHabitCompletedForLog } from '../../domain/streak.ts';

const COLLAPSE_KEY = 'hf2027_sec_24h_collapsed';

function splitTimeAndLabel(title: string): { time: string | null; label: string } {
  const sepIndex = title.indexOf(' · ');
  if (sepIndex === -1) return { time: null, label: title };
  return {
    time: title.slice(0, sepIndex).trim(),
    label: title.slice(sepIndex + 3).trim(),
  };
}

interface Routine24hSectionProps {
  habits: Habit[];
  selectedDate: string;
  logsByDateAndHabit: ReadonlyMap<string, DailyLog>;
  onToggle: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onArchive: (habit: Habit) => void;
}

export function Routine24hSection({
  habits,
  selectedDate,
  logsByDateAndHabit,
  onToggle,
  onEdit,
  onArchive,
}: Routine24hSectionProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  if (habits.length === 0) return null;

  let doneCount = 0;
  for (const h of habits) {
    const log = logsByDateAndHabit.get(`${selectedDate}:${h.id}`);
    if (isHabitCompletedForLog(h, log)) doneCount += 1;
  }
  const pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

  return (
    <section
      aria-label="24 hr routine"
      className="studio-panel rounded-[var(--radius-lg)] border p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!collapsed}
          className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
            aria-hidden="true"
          >
            <Clock className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                24 hr
              </h2>
              <span className="tabular rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-primary)]">
                {doneCount}/{habits.length} done
              </span>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              AM/PM Daily Anti-Fog Routine &bull; {pct}%
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand 24 hr section' : 'Collapse 24 hr section'}
          className="interactive-surface inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          {collapsed ? (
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
          className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
          style={{ transform: `scaleX(${Math.min(1, pct / 100)})` }}
        />
      </div>

      {!collapsed ? (
        <ul className="mt-4 space-y-2">
          {habits.map((habit) => {
            const log = logsByDateAndHabit.get(`${selectedDate}:${habit.id}`);
            const done = isHabitCompletedForLog(habit, log);
            const { time, label } = splitTimeAndLabel(habit.title);

            return (
              <li
                key={habit.id}
                className={`rounded-[var(--radius-md)] border transition-colors ${
                  done
                    ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-soft)]/35'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2 px-3 py-2.5 sm:px-3.5">
                  <button
                    type="button"
                    onClick={() => onToggle(habit)}
                    aria-pressed={done}
                    className="flex min-h-[42px] flex-1 items-start gap-3 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border ${
                        done
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {time ? (
                          <span className="font-mono tabular inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                            {time}
                          </span>
                        ) : null}
                        <span
                          className={`font-display text-[0.95rem] font-semibold ${
                            done
                              ? 'text-[var(--text-secondary)] line-through decoration-[var(--accent-primary)]/70'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                      {habit.subtitle ? (
                        <p className="text-sm leading-snug text-[var(--text-muted)]">
                          {habit.subtitle}
                        </p>
                      ) : null}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onEdit(habit)}
                      aria-label={`Edit ${habit.title}`}
                      className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchive(habit)}
                      aria-label={`Archive ${habit.title}`}
                      className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--danger-primary)]"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
