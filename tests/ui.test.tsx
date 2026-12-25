import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { db } from '../src/db/database.ts';

describe('Habit Forge 2027 UI Integration', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.habits, db.dailyLogs, db.freezes, db.settings, async () => {
      await db.habits.clear();
      await db.dailyLogs.clear();
      await db.freezes.clear();
      await db.settings.clear();
    });
    window.history.replaceState({}, '', '/');
  });

  it('renders Daily 6-Hour Study Plan habits and updates study hours on step/complete', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();
    expect(screen.getByText('2. Python + Pandas')).toBeInTheDocument();
    expect(screen.getByText('3. Live Class')).toBeInTheDocument();
    expect(screen.getByText('4. Notes + Practice')).toBeInTheDocument();
    expect(screen.getByText('5. Reading Notes')).toBeInTheDocument();
    expect(screen.getByText('6. SQL 650 Code Bank')).toBeInTheDocument();
    expect(screen.getByText('0.0 / 6.0 hrs')).toBeInTheDocument();

    const incSql = screen.getByRole('button', {
      name: /Increase 1\. SQL \+ Unix \+ ELT/i,
    });
    await user.click(incSql);
    await waitFor(() => {
      expect(screen.getByText('0.5 / 6.0 hrs')).toBeInTheDocument();
    });

    const completeNotes = screen.getByRole('button', {
      name: /^Complete 4\. Notes \+ Practice/i,
    });
    await user.click(completeNotes);
    await waitFor(() => {
      expect(screen.getByText('2.0 / 6.0 hrs')).toBeInTheDocument();
    });
  });

  it('switches preset mode and creates + archives + undoes custom habit', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Workday · 3.0h' }));
    expect(await screen.findByText('Evening Deep Work & DSA')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New Habit' }));
    await user.type(screen.getByLabelText('Habit Title'), 'Read System Design');
    await user.click(screen.getByRole('button', { name: 'Create Habit' }));
    expect(await screen.findByText('Read System Design')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Archive Read System Design' }));
    await waitFor(() => {
      expect(screen.queryByText('Read System Design')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Read System Design')).toBeInTheDocument();
  });

  it('navigates between Today, 2027 Ledger, and Vault & Habits views', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(/Stay focused\. Stay calm\. Be consistent\./i)).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: '2027 Ledger' })[0]!);
    expect(await screen.findByText('Weekday Consistency')).toBeInTheDocument();
    expect(screen.getByText('Habit Breakdown')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Vault & Habits' })[0]!);
    expect(await screen.findByText('Local Data Vault')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download JSON Backup' })).toBeInTheDocument();
  });
});
