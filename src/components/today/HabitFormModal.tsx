import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import type { HabitCategory, HabitKind, PresetGroup } from '../../db/schema.ts';

const DAY_LABELS = [
  { day: 1, label: 'M' },
  { day: 2, label: 'T' },
  { day: 3, label: 'W' },
  { day: 4, label: 'T' },
  { day: 5, label: 'F' },
  { day: 6, label: 'S' },
  { day: 0, label: 'S' },
];

export function HabitFormModal() {
  const { isFormOpen, editingHabit, closeFormModal, actions } = useHabits();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<HabitCategory>('code');
  const [kind, setKind] = useState<HabitKind>('boolean');
  const [section, setSection] = useState<PresetGroup>('custom');
  const [target, setTarget] = useState('1');
  const [step, setStep] = useState('1');
  const [unit, setUnit] = useState('done');
  const [scheduleDays, setScheduleDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFormOpen) return;
    if (editingHabit) {
      setTitle(editingHabit.title);
      setSubtitle(editingHabit.subtitle ?? '');
      setCategory(editingHabit.category);
      setKind(editingHabit.kind);
      setSection(editingHabit.presetGroup);
      setTarget(String(editingHabit.target));
      setStep(String(editingHabit.step));
      setUnit(editingHabit.unit);
      setScheduleDays(editingHabit.scheduleDays);
    } else {
      setTitle('');
      setSubtitle('');
      setCategory('code');
      setKind('boolean');
      setSection('custom');
      setTarget('1');
      setStep('1');
      setUnit('done');
      setScheduleDays([0, 1, 2, 3, 4, 5, 6]);
    }
    setError('');
  }, [isFormOpen, editingHabit]);

  useEffect(() => {
    if (!isFormOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFormModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFormOpen, closeFormModal]);

  if (!isFormOpen) return null;

  const toggleDay = (day: number) => {
    setScheduleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleKindChange = (nextKind: HabitKind) => {
    setKind(nextKind);
    if (!editingHabit) {
      if (nextKind === 'boolean') {
        setTarget('1');
        setStep('1');
        setUnit('done');
      } else if (nextKind === 'numeric') {
        setTarget('1');
        setStep('0.5');
        setUnit('hrs');
      } else {
        setTarget('66');
        setStep('0.1');
        setUnit('kg');
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numTarget = Number(target);
    const numStep = Number(step);
    const cleanUnit = unit.trim();

    if (!cleanTitle) {
      setError('Enter a clear habit title.');
      return;
    }
    if (Number.isNaN(numTarget) || numTarget <= 0) {
      setError('Target must be greater than zero.');
      return;
    }
    if (Number.isNaN(numStep) || numStep <= 0) {
      setError('Step increment must be greater than zero.');
      return;
    }
    if (!cleanUnit) {
      setError('Provide a short unit label (e.g. hrs, kg, done).');
      return;
    }
    if (scheduleDays.length === 0) {
      setError('Select at least one scheduled weekday.');
      return;
    }

    await actions.saveHabitForm({
      id: editingHabit?.id,
      sortOrder: editingHabit?.sortOrder,
      presetGroup: section,
      title: cleanTitle,
      subtitle: subtitle.trim() || undefined,
      category,
      kind,
      target: numTarget,
      step: numStep,
      unit: cleanUnit,
      scheduleDays: [...scheduleDays].sort((a, b) => a - b),
      archivedAt: editingHabit?.archivedAt,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div className="studio-float w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="habit-modal-title" className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {editingHabit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <button
            type="button"
            onClick={closeFormModal}
            aria-label="Close habit dialog"
            className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="habit-title" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Habit Title
            </label>
            <input
              id="habit-title"
              name="title"
              type="text"
              autoComplete="off"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Read 20 pages…"
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="habit-subtitle" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Plan Note (Optional)
            </label>
            <input
              id="habit-subtitle"
              name="subtitle"
              type="text"
              autoComplete="off"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. 30-day → 15-day → 7-day plan…"
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="habit-category" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                Category
              </label>
              <select
                id="habit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
              >
                <option value="code">Code</option>
                <option value="body">Body</option>
                <option value="mind">Mind</option>
                <option value="career">Career</option>
              </select>
            </div>

            <div>
              <label htmlFor="habit-kind" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                Tracking Type
              </label>
              <select
                id="habit-kind"
                value={kind}
                onChange={(e) => handleKindChange(e.target.value as HabitKind)}
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
              >
                <option value="boolean">Check-off</option>
                <option value="numeric">Build-up Counter</option>
                <option value="metric">Body / Metric Log</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="habit-section" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Section
            </label>
            <select
              id="habit-section"
              value={section}
              onChange={(e) => setSection(e.target.value as PresetGroup)}
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
            >
              <option value="daily_6h">Daily 6-Hour Study Plan</option>
              <option value="routine_24h">24 hr (AM/PM Routine)</option>
              <option value="fiverr_2_5h">2.5 hr Fiverr Work</option>
              <option value="custom">Custom / Study List</option>
            </select>
          </div>

          {kind !== 'boolean' ? (
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="habit-target" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                  Target
                </label>
                <input
                  id="habit-target"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="tabular h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-base"
                />
              </div>
              <div>
                <label htmlFor="habit-step" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                  Step
                </label>
                <input
                  id="habit-step"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={step}
                  onChange={(e) => setStep(e.target.value)}
                  className="tabular h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-base"
                />
              </div>
              <div>
                <label htmlFor="habit-unit" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                  Unit
                </label>
                <input
                  id="habit-unit"
                  type="text"
                  autoComplete="off"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-base"
                />
              </div>
            </div>
          ) : null}

          <div>
            <span className="mb-2 block text-sm font-semibold text-[var(--text-secondary)]">
              Scheduled Days
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {DAY_LABELS.map(({ day, label }) => {
                const selected = scheduleDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={selected}
                    className={`interactive-surface flex h-[42px] w-[42px] items-center justify-center rounded-[var(--radius-sm)] border text-sm font-semibold ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3 py-2 text-sm font-medium text-[var(--danger-primary)]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeFormModal}
              className="interactive-surface min-h-[42px] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="interactive-surface min-h-[42px] rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
            >
              {editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
