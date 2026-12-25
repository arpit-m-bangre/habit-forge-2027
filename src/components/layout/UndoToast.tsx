import { RotateCcw, X } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';

export function UndoToast() {
  const { toast, dismissToast, actions } = useHabits();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="studio-float fixed bottom-[5.25rem] lg:bottom-4 right-4 left-4 sm:left-auto z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3"
    >
      <span className="text-base font-medium text-[var(--text-primary)]">{toast.message}</span>
      <div className="flex shrink-0 items-center gap-2">
        {toast.undoHabitId ? (
          <button
            type="button"
            onClick={() => void actions.undoArchive(toast.undoHabitId!)}
            className="interactive-surface inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-3 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Undo</span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
