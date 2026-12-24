import { useHabits } from '../../context/HabitProvider.tsx';
import { PRESET_META } from '../../domain/presets.ts';

export function PresetSwitcher() {
  const { activePreset, actions } = useHabits();

  return (
    <section aria-label="Routine mode presets" className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Routine mode">
        {PRESET_META.map((preset) => {
          const active = activePreset === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => void actions.selectPreset(preset.key)}
              aria-pressed={active}
              title={preset.subtitle}
              className={`interactive-surface min-h-[38px] rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-semibold ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
