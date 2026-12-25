import { useState, type FormEvent } from 'react';
import { Cloud, CloudOff, LogOut, RefreshCw, Unlink } from 'lucide-react';
import { useSync } from '../../context/SyncProvider.tsx';

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CloudSyncCard() {
  const {
    configured,
    configUrl,
    user,
    status,
    lastSyncedAt,
    errorMessage,
    noticeMessage,
    saveConfig,
    clearConfig,
    signInWithPassword,
    signUpWithPassword,
    sendMagicLink,
    signOut,
    syncNow,
  } = useSync();

  const [urlInput, setUrlInput] = useState(configUrl ?? '');
  const [keyInput, setKeyInput] = useState('');
  const [configError, setConfigError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSaveConfig = (e: FormEvent) => {
    e.preventDefault();
    const res = saveConfig(urlInput, keyInput);
    if (!res.ok) {
      setConfigError(res.error ?? 'Invalid Supabase credentials.');
      return;
    }
    setConfigError('');
    setKeyInput('');
  };

  const statusBadge = () => {
    if (status === 'synced') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-2.5 py-1 text-[0.8125rem] font-semibold text-[var(--accent-primary)]">
          <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
          Synced
        </span>
      );
    }
    if (status === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--focus-spark-soft)] px-2.5 py-1 text-[0.8125rem] font-semibold text-[var(--focus-spark)]">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Syncing…
        </span>
      );
    }
    if (status === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--shield-soft)] px-2.5 py-1 text-[0.8125rem] font-semibold text-[var(--shield-primary)]">
          <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
          Offline queue
        </span>
      );
    }
    if (status === 'error') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-2.5 py-1 text-[0.8125rem] font-semibold text-[var(--danger-primary)]">
          <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
          Sync error
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[0.8125rem] font-semibold text-[var(--text-secondary)]">
        <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
        Local only
      </span>
    );
  };

  return (
    <section
      aria-label="Supabase cloud sync"
      className="studio-panel rounded-[var(--radius-lg)] border p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Cloud Sync (Supabase)
          </h2>
          <p className="mt-1 text-base leading-relaxed text-[var(--text-secondary)]">
            Sync habits, daily logs, and Grace Shields across phone and laptop while staying offline-first.
          </p>
        </div>
        {statusBadge()}
      </div>

      {!configured ? (
        <form onSubmit={handleSaveConfig} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="sb-url" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Supabase Project URL
            </label>
            <input
              id="sb-url"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://your-project.supabase.co"
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label htmlFor="sb-key" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Anon / Publishable Key
            </label>
            <input
              id="sb-key"
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="eyJ…"
              className="tabular h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
            />
          </div>
          {configError ? (
            <p role="alert" className="rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--danger-primary)]">
              {configError}
            </p>
          ) : null}
          <button
            type="submit"
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Cloud className="h-4 w-4" aria-hidden="true" />
            <span>Save Connection</span>
          </button>
          <p className="text-sm text-[var(--text-muted)]">
            Run <span className="tabular font-medium">supabase/schema.sql</span> once in your Supabase SQL Editor first.
          </p>
        </form>
      ) : !user ? (
        <div className="mt-4 space-y-4">
          <div className="min-w-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]">
            Connected project:{' '}
            <span className="tabular break-all text-[0.8125rem] font-medium text-[var(--text-primary)]">
              {configUrl}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sb-email" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                Email
              </label>
              <input
                id="sb-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="sb-password" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                Password (optional for Magic Link)
              </label>
              <input
                id="sb-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-base text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!email || !password}
              onClick={() => void signInWithPassword(email, password)}
              className="interactive-surface min-h-[42px] rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-45"
            >
              Sign In
            </button>
            <button
              type="button"
              disabled={!email || password.length < 6}
              onClick={() => void signUpWithPassword(email, password)}
              className="interactive-surface min-h-[42px] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-45"
            >
              Create Account
            </button>
            <button
              type="button"
              disabled={!email}
              onClick={() => void sendMagicLink(email)}
              className="interactive-surface min-h-[42px] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-45"
            >
              Send Magic Link
            </button>
            <button
              type="button"
              onClick={() => void clearConfig()}
              className="interactive-surface inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <Unlink className="h-4 w-4" aria-hidden="true" />
              <span>Disconnect</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-sm">
            <div className="text-[var(--text-primary)]">
              Signed in as <span className="font-semibold">{user.email}</span>
            </div>
            <div className="tabular text-[var(--text-muted)]">
              Realtime + 1m fallback &bull; Last: {formatSyncTime(lastSyncedAt)}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={status === 'syncing'}
              onClick={() => void syncNow()}
              className="interactive-surface inline-flex min-h-[42px] items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${status === 'syncing' ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Sync Now</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="interactive-surface inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={() => void clearConfig()}
              className="interactive-surface inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <Unlink className="h-4 w-4" aria-hidden="true" />
              <span>Disconnect</span>
            </button>
          </div>
        </div>
      )}

      {errorMessage ? (
        <p role="alert" className="mt-3.5 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--danger-primary)]">
          {errorMessage}
        </p>
      ) : null}

      {noticeMessage ? (
        <p role="status" className="mt-3.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--accent-primary)]">
          {noticeMessage}
        </p>
      ) : null}
    </section>
  );
}
