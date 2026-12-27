import {
  BarChart3,
  CheckSquare,
  Cloud,
  CloudOff,
  Database,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Zap,
} from 'lucide-react';
import { useHabits, type AppView } from '../../context/HabitProvider.tsx';
import { useSync } from '../../context/SyncProvider.tsx';

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string; icon: typeof CheckSquare }[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: CheckSquare },
  { id: 'analytics', label: '2027 Ledger', shortLabel: 'Ledger', icon: BarChart3 },
  { id: 'energy', label: 'Energy', shortLabel: 'Energy', icon: Zap },
  { id: 'vault', label: 'Vault & Habits', shortLabel: 'Vault', icon: Database },
];

export function TopNav() {
  const { activeView, setActiveView, theme, toggleTheme, openCreateModal } = useHabits();
  const { user, status, syncNow } = useSync();

  const renderSyncPill = () => {
    if (!user) return null;
    if (status === 'syncing') {
      return (
        <button
          type="button"
          onClick={() => void syncNow()}
          aria-label="Syncing with cloud"
          className="interactive-surface inline-flex h-[40px] items-center gap-1.5 rounded-full border border-[var(--focus-spark)]/40 bg-[var(--focus-spark-soft)] px-3 text-[0.8125rem] font-semibold text-[var(--focus-spark)]"
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span className="hidden sm:inline">Syncing</span>
        </button>
      );
    }
    if (status === 'offline' || status === 'error') {
      return (
        <button
          type="button"
          onClick={() => void syncNow()}
          aria-label="Retry cloud sync"
          className="interactive-surface inline-flex h-[40px] items-center gap-1.5 rounded-full border border-[var(--shield-primary)]/40 bg-[var(--shield-soft)] px-3 text-[0.8125rem] font-semibold text-[var(--shield-primary)]"
        >
          <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{status === 'offline' ? 'Offline' : 'Retry'}</span>
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => void syncNow()}
        aria-label="Synced with cloud — tap to sync now"
        title="Realtime sync active (1m backup). Tap to sync now."
        className="interactive-surface inline-flex h-[40px] items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-3 text-[0.8125rem] font-semibold text-[var(--accent-primary)]"
      >
        <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Synced</span>
      </button>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2.5 px-3.5 sm:px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)]"
              aria-hidden="true"
            >
              <span className="grid grid-cols-2 gap-0.5">
                <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--accent-primary)]" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--accent-primary)]" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--focus-spark)]" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--bg-subtle)]" />
              </span>
            </div>
            <div className="min-w-0">
              <h1 className="font-display truncate text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                Habit Forge 2027
              </h1>
            </div>
          </div>

          <nav
            className="hidden lg:flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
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
                  className={`interactive-surface inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold ${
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

          <div className="flex shrink-0 items-center gap-2">
            {renderSyncPill()}

            <button
              type="button"
              onClick={openCreateModal}
              aria-label="New Habit"
              className="interactive-surface hover-glow-accent hidden lg:inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New Habit</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="interactive-surface inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Floating Bottom Pill Dock for Xiaomi 11 Lite NE 5G & Tablet Thumb Zone */}
      <nav
        aria-label="Mobile navigation"
        className="floating-dock fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-40 mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-[var(--border-strong)]/60 p-1.5 lg:hidden"
      >
        {NAV_ITEMS.slice(0, 2).map(({ id, shortLabel, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              aria-current={active ? 'page' : undefined}
              className={`interactive-surface flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[0.75rem] font-semibold ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={openCreateModal}
          aria-label="Create new habit"
          className="interactive-surface hover-glow-focus mx-1 flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[var(--focus-spark)] text-[var(--text-on-accent)]"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        </button>

        {NAV_ITEMS.slice(2).map(({ id, shortLabel, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              aria-current={active ? 'page' : undefined}
              className={`interactive-surface flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[0.75rem] font-semibold ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
