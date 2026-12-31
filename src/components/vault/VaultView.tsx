import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileSpreadsheet,
  Pencil,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useHabits } from '../../context/HabitProvider.tsx';
import {
  db,
  exportBackupJson,
  exportLogsCsv,
  importBackupJson,
  purgePre2027Data,
} from '../../db/database.ts';
import { parseBackupJson, type BackupDryRunResult } from '../../db/schema.ts';
import { CloudSyncCard } from './CloudSyncCard.tsx';

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function VaultView() {
  const { activeHabits, archivedHabits, openEditModal, actions } = useHabits();
  const visibleArchivedHabits = archivedHabits.filter((h) => h.presetGroup !== 'wfh_3h');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dryRun, setDryRun] = useState<BackupDryRunResult | null>(null);
  const [importError, setImportError] = useState('');
  const [importStatus, setImportStatus] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleExportJson = async () => {
    const payload = await exportBackupJson(db);
    downloadTextFile(
      `habit-forge-2027-backup-${payload.exportedAt.slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json',
    );
  };

  const handleExportCsv = async () => {
    const csv = await exportLogsCsv(db);
    downloadTextFile('habit-forge-2027-logs.csv', csv, 'text/csv;charset=utf-8');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    setImportStatus('');
    setDryRun(null);

    const file = e.target.files?.[0];
    if (!file) return;

    const raw = await file.text();
    const parsed = parseBackupJson(raw);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return;
    }
    setDryRun(parsed);
  };

  const handleConfirmImport = async (mode: 'merge' | 'replace') => {
    if (!dryRun) return;
    await importBackupJson(dryRun.payload, mode, db);
    setDryRun(null);
    setImportStatus(
      mode === 'replace'
        ? 'Backup restored (replaced existing local data).'
        : 'Backup merged into local ledger.',
    );
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePurgePre2027 = async () => {
    const res = await purgePre2027Data(db);
    const total = res.logsRemoved + res.freezesRemoved + (res.energyCleaned ? 1 : 0);
    setImportStatus(
      total > 0
        ? `Cleared pre-2027 data (${res.logsRemoved} logs, ${res.freezesRemoved} shields${res.energyCleaned ? ', Energy cleaned' : ''}).`
        : 'Ledger is already 100% 2027-only clean.',
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[1.75rem] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[2rem]">
          Vault &amp; Habits
        </h2>
      </div>

      <CloudSyncCard />

      <section
        aria-label="Data backup and export"
        className="studio-panel rounded-[var(--radius-lg)] border p-5 sm:p-6"
      >
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Local Data Vault
        </h2>
        <p className="mt-1.5 text-base leading-relaxed text-[var(--text-secondary)]">
          All data stays in browser IndexedDB. Export JSON backups or CSV logs anytime.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV Logs</span>
          </button>

          <button
            type="button"
            onClick={() => void handlePurgePre2027()}
            className="interactive-surface inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clean Pre-2027 Data</span>
          </button>

          <label className="interactive-surface inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import JSON Backup</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>
        </div>

        {importError ? (
          <p role="alert" className="mt-3 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--danger-primary)]">
            {importError}
          </p>
        ) : null}

        {importStatus ? (
          <p role="status" className="mt-3 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--accent-primary)]">
            {importStatus}
          </p>
        ) : null}

        {dryRun ? (
          <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              Backup verified: {dryRun.summary.habitsCount} habits, {dryRun.summary.logsCount} daily logs, {dryRun.summary.freezesCount} shields.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleConfirmImport('merge')}
                className="interactive-surface min-h-[40px] rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3.5 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                Merge With Current
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmImport('replace')}
                className="interactive-surface min-h-[40px] rounded-[var(--radius-sm)] border border-[var(--danger-primary)] bg-[var(--danger-soft)] px-3.5 text-sm font-semibold text-[var(--danger-primary)]"
              >
                Replace All Local Data
              </button>
              <button
                type="button"
                onClick={() => setDryRun(null)}
                className="interactive-surface min-h-[40px] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3.5 text-sm font-medium text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section
        aria-label="Active habits order"
        className="studio-panel rounded-[var(--radius-lg)] border p-5 sm:p-6"
      >
        <h2 className="font-display mb-3.5 text-lg font-semibold text-[var(--text-primary)]">
          Active Habits ({activeHabits.length})
        </h2>
        <ul className="divide-y divide-[var(--border-subtle)]">
          {activeHabits.map((h, index) => (
            <li key={h.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="font-display truncate text-[1.0625rem] font-semibold text-[var(--text-primary)]">
                  {h.title}
                </div>
                <div className="tabular text-sm text-[var(--text-muted)]">
                  {h.kind} · target {h.target} {h.unit}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => void actions.moveHabitOrder(h.id, 'up')}
                  aria-label={`Move ${h.title} up`}
                  className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={index === activeHabits.length - 1}
                  onClick={() => void actions.moveHabitOrder(h.id, 'down')}
                  aria-label={`Move ${h.title} down`}
                  className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(h)}
                  aria-label={`Edit ${h.title}`}
                  className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {visibleArchivedHabits.length > 0 ? (
        <section
          aria-label="Archived habits"
          className="studio-panel rounded-[var(--radius-lg)] border p-5 sm:p-6"
        >
          <h2 className="font-display mb-3.5 text-lg font-semibold text-[var(--text-primary)]">
            Archived Habits ({visibleArchivedHabits.length})
          </h2>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {visibleArchivedHabits.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="font-display truncate text-[1.0625rem] font-semibold text-[var(--text-secondary)]">
                    {h.title}
                  </div>
                  <div className="text-sm text-[var(--text-muted)]">{h.presetGroup}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void actions.restoreArchived(h.id)}
                    className="interactive-surface inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-3 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Restore</span>
                  </button>

                  {confirmDeleteId === h.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        void actions.deleteHabit(h.id);
                        setConfirmDeleteId(null);
                      }}
                      className="interactive-surface min-h-[40px] rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3 text-sm font-semibold text-[var(--danger-primary)]"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(h.id)}
                      aria-label={`Delete ${h.title} permanently`}
                      className="interactive-surface inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger-primary)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
