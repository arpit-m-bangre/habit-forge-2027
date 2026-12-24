import { RotateCcw, X } from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';

export function UndoToast() {
  const { toast, dismissToast, actions } = useHabits();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 shadow-lg"
    >
      <span className="text-sm text-[var(--text-primary)]">{toast.message}</span>
      <div className="flex items-center gap-2 shrink-0">
        {toast.undoHabitId ? (
          <button
            type="button"
            onClick={() => void actions.undoArchive(toast.undoHabitId!)}
            className="interactive-surface inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="interactive-surface inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
