import {
  BarChart3,
  CheckSquare,
  Clock,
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
import { ClayNavIcon, type ClayIconKind } from '../ui/ClayWidgets.tsx';

const NAV_ITEMS: {
  id: AppView;
  label: string;
  shortLabel: string;
  clayIcon: ClayIconKind;
  mobileIcon: typeof CheckSquare;
}[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today', clayIcon: 'today', mobileIcon: CheckSquare },
  { id: 'routine', label: '24 hr', shortLabel: '24 hr', clayIcon: 'routine', mobileIcon: Clock },
  {
    id: 'analytics',
    label: '2027 Ledger',
    shortLabel: 'Ledger',
    clayIcon: 'analytics',
    mobileIcon: BarChart3,
  },
  { id: 'energy', label: 'Energy', shortLabel: 'Energy', clayIcon: 'energy', mobileIcon: Zap },
  {
    id: 'vault',
    label: 'Vault & Habits',
    shortLabel: 'Vault',
    clayIcon: 'vault',
    mobileIcon: Database,
  },
];

export function TopNav() {
  const { activeView, setActiveView, theme, toggleTheme, openCreateModal } = useHabits();
  const { user, status, syncNow } = useSync();

  const renderSyncPill = (fullWidth = false) => {
    if (!user) return null;
    const widthClass = fullWidth ? 'w-full justify-center' : '';
    if (status === 'syncing') {
      return (
        <button
          type="button"
          onClick={() => void syncNow()}
          aria-label="Syncing with cloud"
          className={`interactive-surface inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[var(--focus-spark)]/40 bg-[var(--focus-spark-soft)] px-3 text-[0.8125rem] font-semibold text-[var(--focus-spark)] ${widthClass}`}
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span className={fullWidth ? 'inline' : 'hidden sm:inline'}>Syncing</span>
        </button>
      );
    }
    if (status === 'offline' || status === 'error') {
      return (
        <button
          type="button"
          onClick={() => void syncNow()}
          aria-label="Retry cloud sync"
          className={`interactive-surface inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[var(--shield-primary)]/40 bg-[var(--shield-soft)] px-3 text-[0.8125rem] font-semibold text-[var(--shield-primary)] ${widthClass}`}
        >
          <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span className={fullWidth ? 'inline' : 'hidden sm:inline'}>
            {status === 'offline' ? 'Offline' : 'Retry'}
          </span>
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => void syncNow()}
        aria-label="Synced with cloud — tap to sync now"
        title="Realtime sync active (1m backup). Tap to sync now."
        className={`interactive-surface inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-3 text-[0.8125rem] font-semibold text-[var(--accent-primary)] ${widthClass}`}
      >
        <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
        <span className={fullWidth ? 'inline' : 'hidden sm:inline'}>Synced</span>
      </button>
    );
  };

  return (
    <>
      {/* Desktop Left Sidebar (Matcha Kyoto Calm Rail with 3D Clay Icons) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-6">
        <div>
          <div className="mb-7 flex items-center gap-2.5 px-2">
            <ClayNavIcon kind="brand" />
            <h1 className="font-display truncate text-[1.2rem] font-extrabold tracking-tight text-[var(--text-primary)]">
              Habit Forge 2027
            </h1>
          </div>

          <nav className="space-y-1.5" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label, clayIcon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`interactive-surface flex min-h-[46px] w-full items-center gap-3 rounded-[14px] px-3.5 text-[0.94rem] font-semibold ${
                    active
                      ? 'floating-pill-shadow bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/80 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ClayNavIcon kind={clayIcon} active={active} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 px-0.5">
            <button
              type="button"
              onClick={openCreateModal}
              aria-label="New Habit"
              className="studio-panel interactive-surface hover-glow-accent flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[14px] border px-4 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New Habit</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5 pt-4">
          {renderSyncPill(true)}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="studio-panel interactive-surface flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] border px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 shrink-0 text-[var(--focus-spark)]" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 shrink-0 text-[var(--focus-spark)]" aria-hidden="true" />
            )}
            <span className="truncate">
              {theme === 'dark' ? 'Midnight Forest' : 'Matcha Kyoto Calm'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <ClayNavIcon kind="brand" />
            <span className="font-display truncate text-base font-extrabold text-[var(--text-primary)]">
              Habit Forge 2027
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {renderSyncPill(false)}

            <button
              type="button"
              onClick={openCreateModal}
              aria-label="Create new habit"
              className="interactive-surface floating-pill-shadow inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light theme (mobile)' : 'Switch to dark theme (mobile)'
              }
              className="studio-panel interactive-surface inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border text-[var(--text-secondary)]"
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

      {/* Balanced 5-Tab Floating Bottom Pill Dock (Xiaomi 11 Lite NE 5G Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="floating-dock fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-40 mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-[var(--border-strong)]/45 p-1.5 lg:hidden"
      >
        {NAV_ITEMS.map(({ id, shortLabel, mobileIcon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              aria-current={active ? 'page' : undefined}
              className={`interactive-surface flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[0.7rem] font-semibold ${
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
