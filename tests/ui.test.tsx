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

  it('renders seeded habits, toggles completion, and steps numeric targets', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Cold Code & GitHub Commit')).toBeInTheDocument();
    expect(screen.getByText('AM / PM Skincare Routine')).toBeInTheDocument();

    // Toggle boolean habit
    const skincareBtn = screen.getByRole('button', { name: /^AM \/ PM Skincare Routine/i });
    await user.click(skincareBtn);
    await waitFor(() => {
      expect(skincareBtn).toHaveAttribute('aria-pressed', 'true');
    });

    // Step numeric habit
    const incCode = screen.getByRole('button', {
      name: /Increase Cold Code & GitHub Commit/i,
    });
    await user.click(incCode);
    await waitFor(() => {
      expect(screen.getByText('0.5 hrs')).toBeInTheDocument();
    });
  });

  it('switches preset mode and creates + archives + undoes custom habit', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Cold Code & GitHub Commit')).toBeInTheDocument();

    // Switch to Sprint 6.0h preset
    await user.click(screen.getByRole('button', { name: 'Sprint · 6.0h' }));
    expect(await screen.findByText('Track 1 · Python & DataFrames')).toBeInTheDocument();

    // Create custom habit
    await user.click(screen.getByRole('button', { name: 'New Habit' }));
    await user.type(screen.getByLabelText('Habit Title'), 'Read System Design');
    await user.click(screen.getByRole('button', { name: 'Create Habit' }));
    expect(await screen.findByText('Read System Design')).toBeInTheDocument();

    // Archive custom habit and click Undo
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

    expect(await screen.findByText('Daily execution')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: '2027 Ledger' })[0]!);
    expect(await screen.findByText('Weekday Consistency')).toBeInTheDocument();
    expect(screen.getByText('Habit Breakdown')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Vault & Habits' })[0]!);
    expect(await screen.findByText('Local Data Vault')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download JSON Backup' })).toBeInTheDocument();
  });
});
