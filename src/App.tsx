import { AnalyticsView } from './components/analytics/AnalyticsView.tsx';
import { EnergyView } from './components/energy/EnergyView.tsx';
import { TopNav } from './components/layout/TopNav.tsx';
import { UndoToast } from './components/layout/UndoToast.tsx';
import { Routine24hView } from './components/routine/Routine24hView.tsx';
import { HabitFormModal } from './components/today/HabitFormModal.tsx';
import { TodayView } from './components/today/TodayView.tsx';
import { VaultView } from './components/vault/VaultView.tsx';
import { HabitProvider, useHabits } from './context/HabitProvider.tsx';
import { SyncProvider } from './context/SyncProvider.tsx';

function AppShell() {
  const { ready, activeView } = useHabits();

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--accent-primary)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--text-on-accent)]"
      >
        Skip to content
      </a>

      <TopNav />

      <div className="min-w-0 flex-1">
        <main id="main-content" className="safe-shell mx-auto max-w-5xl pt-5 lg:pt-7">
          {!ready ? (
            <div className="studio-panel rounded-[var(--radius-lg)] border p-6 text-base text-[var(--text-secondary)]">
              Loading local ledger…
            </div>
          ) : activeView === 'today' ? (
            <TodayView />
          ) : activeView === 'routine' ? (
            <Routine24hView />
          ) : activeView === 'analytics' ? (
            <AnalyticsView />
          ) : activeView === 'energy' ? (
            <EnergyView />
          ) : (
            <VaultView />
          )}
        </main>
      </div>

      <HabitFormModal />
      <UndoToast />
    </div>
  );
}

export function App() {
  return (
    <SyncProvider>
      <HabitProvider>
        <AppShell />
      </HabitProvider>
    </SyncProvider>
  );
}

export default App;
