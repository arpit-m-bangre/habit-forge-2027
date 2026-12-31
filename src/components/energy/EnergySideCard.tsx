import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  computeLiveStreakSeconds,
  formatCompactDuration,
  formatDurationParts,
} from '../../domain/energy.ts';
import { EnergyOrb3D } from '../ui/ClayWidgets.tsx';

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
  const todayMood = !isLocked ? energyState.dailyStates?.[todayKey] : undefined;
  const hasStarted = Boolean(energyState.streakStartIso);

  const primaryLabel = isLocked
    ? 'Protected view'
    : hasStarted
      ? parts.days > 0
        ? `Day ${parts.days}`
        : formatCompactDuration(liveSec)
      : 'Ready to start';

  const pillLabel = isLocked
    ? 'Locked'
    : todayMood
      ? (MOOD_LABELS[todayMood] ?? todayMood)
      : 'Calm';

  return (
    <section
      aria-label="Energy summary"
      className="studio-panel habit-card-lift rounded-[var(--radius-lg)] border p-4 sm:p-5"
    >
      <button
        type="button"
        onClick={() => setActiveView('energy')}
        aria-label="Open full Energy view"
        className="w-full text-left"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Energy
          </h2>
          {isLocked ? (
            <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <EnergyOrb3D locked={isLocked} size={36} />
            <div className="min-w-0">
              <div className="font-display tabular truncate text-lg font-bold text-[var(--text-primary)]">
                {primaryLabel}
              </div>
              {isLocked ? (
                <p className="text-xs text-[var(--text-muted)]">Tap to unlock PIN</p>
              ) : null}
            </div>
          </div>

          <span className="shrink-0 rounded-[10px] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
            {pillLabel}
          </span>
        </div>
      </button>
    </section>
  );
}
