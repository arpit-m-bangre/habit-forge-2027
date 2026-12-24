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
} from '../../db/database.ts';
import { parseBackupJson, type BackupDryRunResult } from '../../db/schema.ts';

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

  return (
    <div className="space-y-6">
      <section
        aria-label="Data backup and export"
        className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Local Data Vault</h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          All data stays in browser IndexedDB. Export JSON backups or CSV logs anytime.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="interactive-surface inline-flex min-h-[42px] items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="interactive-surface inline-flex min-h-[42px] items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV Logs</span>
          </button>

          <label className="interactive-surface inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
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
          <p role="alert" className="mt-3 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-3 py-2 text-xs font-medium text-[var(--danger-primary)]">
            {importError}
          </p>
        ) : null}

        {importStatus ? (
          <p role="status" className="mt-3 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent-primary)]">
            {importStatus}
          </p>
        ) : null}

        {dryRun ? (
          <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Backup verified: {dryRun.summary.habitsCount} habits, {dryRun.summary.logsCount} daily logs, {dryRun.summary.freezesCount} shields.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleConfirmImport('merge')}
                className="interactive-surface min-h-[38px] rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--text-on-accent)]"
              >
                Merge With Current
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmImport('replace')}
                className="interactive-surface min-h-[38px] rounded-[var(--radius-sm)] border border-[var(--danger-primary)] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger-primary)]"
              >
                Replace All Local Data
              </button>
              <button
                type="button"
                onClick={() => setDryRun(null)}
                className="interactive-surface min-h-[38px] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section
        aria-label="Active habits order"
        className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">
          Active Habits ({activeHabits.length})
        </h2>
        <ul className="divide-y divide-[var(--border-subtle)]">
          {activeHabits.map((h, index) => (
            <li key={h.id} className="flex items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[var(--text-primary)]">{h.title}</div>
                <div className="tabular text-xs text-[var(--text-muted)]">
                  {h.kind} · target {h.target} {h.unit}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => void actions.moveHabitOrder(h.id, 'up')}
                  aria-label={`Move ${h.title} up`}
                  className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={index === activeHabits.length - 1}
                  onClick={() => void actions.moveHabitOrder(h.id, 'down')}
                  aria-label={`Move ${h.title} down`}
                  className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(h)}
                  aria-label={`Edit ${h.title}`}
                  className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {archivedHabits.length > 0 ? (
        <section
          aria-label="Archived habits"
          className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">
            Archived Habits ({archivedHabits.length})
          </h2>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {archivedHabits.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[var(--text-secondary)]">{h.title}</div>
                  <div className="text-xs text-[var(--text-muted)]">{h.presetGroup}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void actions.restoreArchived(h.id)}
                    className="interactive-surface inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent-primary)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </button>

                  {confirmDeleteId === h.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        void actions.deleteHabit(h.id);
                        setConfirmDeleteId(null);
                      }}
                      className="interactive-surface min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-2.5 text-xs font-semibold text-[var(--danger-primary)]"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(h.id)}
                      aria-label={`Delete ${h.title} permanently`}
                      className="interactive-surface inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger-primary)]"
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
