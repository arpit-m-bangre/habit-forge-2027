import { useEffect, useState } from 'react';
import { ArrowRight, Lock, Zap } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  computeLiveStreakSeconds,
  formatCompactDuration,
  formatDurationParts,
  getNextMilestoneProgress,
} from '../../domain/energy.ts';

const MOOD_LABELS: Record<string, string> = {
  calm: 'Calm',
  steady: 'Steady',
  tense: 'Tense',
};

export function EnergySideCard() {
  const { todayKey, energyState, setActiveView } = useHabits();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!energyState.streakStartIso || energyState.privacyLockEnabled) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [energyState.streakStartIso, energyState.privacyLockEnabled]);

  const isLocked = energyState.privacyLockEnabled;
  const liveSec = isLocked ? 0 : computeLiveStreakSeconds(energyState.streakStartIso, nowMs);
  const parts = formatDurationParts(liveSec);
  const milestone = getNextMilestoneProgress(liveSec);
  const todayMood = !isLocked ? energyState.dailyStates?.[todayKey] : undefined;
  const hasStarted = Boolean(energyState.streakStartIso);

  return (
    <section
      aria-label="Energy summary"
      className="studio-panel rounded-[var(--radius-lg)] border p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]"
            aria-hidden="true"
          >
            {isLocked ? <Lock className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
          </span>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Energy
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setActiveView('energy')}
          aria-label="Open full Energy view"
          className="interactive-surface inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <span>{isLocked ? 'Unlock' : 'Open'}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {isLocked ? (
        <div className="mt-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Protected view</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            PIN active &bull; tap Unlock to view clean streak.
          </p>
        </div>
      ) : hasStarted ? (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-display tabular text-xl font-bold text-[var(--text-primary)]">
                {parts.days > 0 ? `Day ${parts.days}` : formatCompactDuration(liveSec)}
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Clean focus &bull; {milestone.progressPct}% to {milestone.title}
              </p>
            </div>

            {todayMood ? (
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                {MOOD_LABELS[todayMood] ?? todayMood}
              </span>
            ) : (
              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                Steady
              </span>
            )}
          </div>

          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
            aria-hidden="true"
          >
            <div
              className="progress-fill h-full w-full rounded-full bg-[var(--accent-primary)]"
              style={{ transform: `scaleX(${Math.min(1, milestone.progressPct / 100)})` }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Ready to start</p>
            <p className="text-xs text-[var(--text-muted)]">Track calm focus &amp; clean streaks</p>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
            Calm
          </span>
        </div>
      )}
    </section>
  );
}
