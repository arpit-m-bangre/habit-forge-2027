import { BarChart3, CheckSquare, Database, Moon, Plus, Sun } from 'lucide-react';
import { useHabits, type AppView } from '../../context/HabitProvider.tsx';

const NAV_ITEMS: { id: AppView; label: string; icon: typeof CheckSquare }[] = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'analytics', label: '2027 Ledger', icon: BarChart3 },
  { id: 'vault', label: 'Vault & Habits', icon: Database },
];

export function TopNav() {
  const { activeView, setActiveView, theme, toggleTheme, openCreateModal } = useHabits();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)]"
            aria-hidden="true"
          >
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[var(--accent-primary)]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display truncate text-[1.0625rem] sm:text-xl font-bold text-[var(--text-primary)]">
              Habit Forge 2027
            </h1>
          </div>
        </div>

        <nav
          className="hidden lg:flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
          aria-label="Primary"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                aria-current={active ? 'page' : undefined}
                className={`interactive-surface inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] px-3.5 text-sm font-semibold ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            aria-label="New Habit"
            className="interactive-surface inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 sm:px-3.5 py-2 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              New<span className="hidden min-[400px]:inline"> Habit</span>
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="interactive-surface inline-flex h-[40px] w-[40px] sm:h-[42px] sm:w-[42px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile & tablet navigation */}
      <nav
        className="flex lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              aria-current={active ? 'page' : undefined}
              className={`interactive-surface flex flex-1 min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] px-2 text-sm font-semibold ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
