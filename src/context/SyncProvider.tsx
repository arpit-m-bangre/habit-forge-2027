import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { db } from '../db/database.ts';
import {
  clearSupabaseConfigFromStorage,
  createSupabaseClient,
  LAST_SYNC_KEY,
  loadSupabaseConfig,
  normalizeSupabaseUrl,
  saveSupabaseConfigToStorage,
  softDeleteRemoteFreeze,
  softDeleteRemoteHabit,
  syncWithSupabase,
  type SupabaseConfig,
} from '../lib/supabaseSync.ts';

export const AUTO_SYNC_INTERVAL_MS = 60_000;
export const EDIT_DEBOUNCE_MS = 400;
export const REALTIME_PULL_DEBOUNCE_MS = 300;

export type SyncStatus = 'local' | 'signed_out' | 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncContextValue {
  configured: boolean;
  configUrl: string | null;
  user: User | null;
  status: SyncStatus;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  noticeMessage: string | null;
  saveConfig: (url: string, anonKey: string) => { ok: boolean; error?: string };
  clearConfig: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (email: string, password: string) => Promise<void>;
  sendMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  scheduleSync: () => void;
  notifyHabitDeleted: (habitId: string) => void;
  notifyFreezeRemoved: (dateKey: string) => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

function readLastSync(): string | null {
  try {
    return localStorage.getItem(LAST_SYNC_KEY);
  } catch {
    return null;
  }
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SupabaseConfig | null>(() => loadSupabaseConfig());
  const [client, setClient] = useState<SupabaseClient | null>(() => {
    const initial = loadSupabaseConfig();
    return initial ? createSupabaseClient(initial) : null;
  });
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SyncStatus>(() => (loadSupabaseConfig() ? 'signed_out' : 'local'));
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => readLastSync());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const syncingRef = useRef(false);
  const pendingSyncRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const realtimeTimerRef = useRef<number | null>(null);

  const runSync = useCallback(async (activeClient: SupabaseClient, activeUser: User) => {
    if (syncingRef.current) {
      pendingSyncRef.current = true;
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus('offline');
      return;
    }

    syncingRef.current = true;
    pendingSyncRef.current = false;
    setStatus('syncing');
    setErrorMessage(null);
    try {
      const summary = await syncWithSupabase(activeClient, activeUser.id, db);
      setLastSyncedAt(summary.syncedAt);
      setStatus('synced');
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Cloud sync failed.');
    } finally {
      syncingRef.current = false;
      if (pendingSyncRef.current) {
        pendingSyncRef.current = false;
        window.setTimeout(() => {
          void runSync(activeClient, activeUser);
        }, 120);
      }
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!client || !user) return;
    await runSync(client, user);
  }, [client, user, runSync]);

  const scheduleSync = useCallback(() => {
    if (!client || !user) return;
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = window.setTimeout(() => {
      void runSync(client, user);
    }, EDIT_DEBOUNCE_MS);
  }, [client, user, runSync]);

  // Listen to Supabase auth state
  useEffect(() => {
    if (!client) {
      setUser(null);
      setStatus('local');
      return;
    }

    let mounted = true;
    void client.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        setStatus('idle');
        void runSync(client, sessionUser);
      } else {
        setStatus('signed_out');
      }
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        setNoticeMessage(null);
        void runSync(client, sessionUser);
      } else {
        setStatus('signed_out');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [client, runSync]);

  // Realtime WebSocket push (<500ms) + 60s safety fallback + reconnect/focus pull
  useEffect(() => {
    if (!client || !user) return;

    const triggerRealtimePull = () => {
      if (realtimeTimerRef.current) window.clearTimeout(realtimeTimerRef.current);
      realtimeTimerRef.current = window.setTimeout(() => {
        if (navigator.onLine) {
          void runSync(client, user);
        }
      }, REALTIME_PULL_DEBOUNCE_MS);
    };

    const userFilter = `user_id=eq.${user.id}`;
    const channel = client
      .channel(`hf2027-sync-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hf_habits', filter: userFilter }, triggerRealtimePull)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hf_daily_logs', filter: userFilter }, triggerRealtimePull)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hf_freezes', filter: userFilter }, triggerRealtimePull)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hf_settings', filter: userFilter }, triggerRealtimePull)
      .subscribe();

    const handleOnline = () => {
      void runSync(client, user);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runSync(client, user);
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void runSync(client, user);
      }
    }, AUTO_SYNC_INTERVAL_MS);

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      if (realtimeTimerRef.current) window.clearTimeout(realtimeTimerRef.current);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      void client.removeChannel(channel);
    };
  }, [client, user, runSync]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
      if (realtimeTimerRef.current) window.clearTimeout(realtimeTimerRef.current);
    };
  }, []);

  const saveConfig = useCallback((rawUrl: string, rawKey: string) => {
    const normUrl = normalizeSupabaseUrl(rawUrl);
    const anonKey = rawKey.trim();
    if (!normUrl) {
      return { ok: false, error: 'Enter a valid https:// Supabase Project URL.' };
    }
    if (anonKey.length <= 20) {
      return { ok: false, error: 'Paste the full Supabase anon / publishable key.' };
    }

    const nextConfig: SupabaseConfig = { url: normUrl, anonKey };
    saveSupabaseConfigToStorage(nextConfig);
    setConfig(nextConfig);
    setClient(createSupabaseClient(nextConfig));
    setErrorMessage(null);
    setNoticeMessage('Supabase project connected. Sign in below to sync across devices.');
    return { ok: true };
  }, []);

  const clearConfig = useCallback(async () => {
    if (client) {
      try {
        await client.auth.signOut();
      } catch {
        // ignore network signout failures
      }
    }
    clearSupabaseConfigFromStorage();
    setConfig(null);
    setClient(null);
    setUser(null);
    setStatus('local');
    setErrorMessage(null);
    setNoticeMessage('Disconnected from cloud. Local IndexedDB ledger remains intact.');
  }, [client]);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!client) return;
      setErrorMessage(null);
      setNoticeMessage(null);
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setErrorMessage(error.message);
      }
    },
    [client],
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!client) return;
      setErrorMessage(null);
      setNoticeMessage(null);
      const { error } = await client.auth.signUp({ email: email.trim(), password });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setNoticeMessage('Account created. Confirm your email if prompted, then sign in.');
      }
    },
    [client],
  );

  const sendMagicLink = useCallback(
    async (email: string) => {
      if (!client) return;
      setErrorMessage(null);
      setNoticeMessage(null);
      const { error } = await client.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin + window.location.pathname },
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setNoticeMessage('Magic link sent — open it on this device to sign in.');
      }
    },
    [client],
  );

  const signOut = useCallback(async () => {
    if (!client) return;
    setErrorMessage(null);
    await client.auth.signOut();
    setUser(null);
    setStatus('signed_out');
    setNoticeMessage('Signed out. Local data remains saved on this device.');
  }, [client]);

  const notifyHabitDeleted = useCallback(
    (habitId: string) => {
      if (!client || !user || !navigator.onLine) return;
      void softDeleteRemoteHabit(client, user.id, habitId);
    },
    [client, user],
  );

  const notifyFreezeRemoved = useCallback(
    (dateKey: string) => {
      if (!client || !user || !navigator.onLine) return;
      void softDeleteRemoteFreeze(client, user.id, dateKey);
    },
    [client, user],
  );

  const value = useMemo<SyncContextValue>(
    () => ({
      configured: Boolean(config && client),
      configUrl: config?.url ?? null,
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
      scheduleSync,
      notifyHabitDeleted,
      notifyFreezeRemoved,
    }),
    [
      config,
      client,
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
      scheduleSync,
      notifyHabitDeleted,
      notifyFreezeRemoved,
    ],
  );

  return <SyncContext value={value}>{children}</SyncContext>;
}

export function useSync(): SyncContextValue {
  const ctx = use(SyncContext);
  if (!ctx) {
    throw new Error('useSync must be used inside SyncProvider');
  }
  return ctx;
}
