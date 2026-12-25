import { describe, expect, it } from 'vitest';
import {
  AUTO_SYNC_INTERVAL_MS,
  EDIT_DEBOUNCE_MS,
  REALTIME_PULL_DEBOUNCE_MS,
} from '../src/context/SyncProvider.tsx';
import { mergeByUpdatedAt, normalizeSupabaseUrl } from '../src/lib/supabaseSync.ts';

describe('Supabase Sync Helpers', () => {
  it('configures 400ms edit debounce, 300ms realtime pull debounce, and 60s safety fallback', () => {
    expect(EDIT_DEBOUNCE_MS).toBe(400);
    expect(REALTIME_PULL_DEBOUNCE_MS).toBe(300);
    expect(AUTO_SYNC_INTERVAL_MS).toBe(60_000);
  });
  it('validates https Supabase URLs and trims trailing slashes', () => {
    expect(normalizeSupabaseUrl('https://demo.supabase.co/')).toBe('https://demo.supabase.co');
    expect(normalizeSupabaseUrl('https://demo.supabase.co/rest/v1')).toBe('https://demo.supabase.co');
    expect(normalizeSupabaseUrl('http://demo.supabase.co')).toBeNull();
    expect(normalizeSupabaseUrl('not-a-url')).toBeNull();
    expect(normalizeSupabaseUrl('')).toBeNull();
  });

  it('merges rows using Last-Write-Wins on updatedAt timestamp', () => {
    interface Row {
      id: string;
      value: number;
      updatedAt?: string;
    }

    const local: Row[] = [
      { id: 'only-local', value: 1, updatedAt: '2026-12-25T10:00:00.000Z' },
      { id: 'local-newer', value: 5, updatedAt: '2026-12-25T12:00:00.000Z' },
      { id: 'remote-newer', value: 2, updatedAt: '2026-12-25T09:00:00.000Z' },
      { id: 'same-ts', value: 3, updatedAt: '2026-12-25T08:00:00.000Z' },
    ];

    const remote: Row[] = [
      { id: 'only-remote', value: 9, updatedAt: '2026-12-25T10:00:00.000Z' },
      { id: 'local-newer', value: 4, updatedAt: '2026-12-25T11:00:00.000Z' },
      { id: 'remote-newer', value: 7, updatedAt: '2026-12-25T13:00:00.000Z' },
      { id: 'same-ts', value: 3, updatedAt: '2026-12-25T08:00:00.000Z' },
    ];

    const result = mergeByUpdatedAt(local, remote, (r) => r.id);

    expect(result.toPushRemote.map((r) => r.id).sort()).toEqual(['local-newer', 'only-local']);
    expect(result.toWriteLocal.map((r) => r.id).sort()).toEqual(['only-remote', 'remote-newer']);
    expect(result.toWriteLocal.find((r) => r.id === 'remote-newer')?.value).toBe(7);
  });
});
