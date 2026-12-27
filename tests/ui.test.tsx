import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { db } from '../src/db/database.ts';

describe('Habit Forge 2027 UI Integration', () => {
  beforeEach(async () => {
    localStorage.clear();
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

  it('hides Workday 3.0h option and creates + archives + undoes custom habit', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Workday/i })).not.toBeInTheDocument();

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
  }, 15000);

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

  it('drives Kavi Buddy states on Focus click, Buddy tap, and past-date DateRibbon paging', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Kavi Watching Desk')).toBeInTheDocument();

    // Start Focus timer on Habit 1 -> Buddy switches to FOCUSING
    await user.click(await screen.findByRole('button', { name: 'Focus on 1. SQL + Unix + ELT' }));
    expect(await screen.findByText('Deep Focus Active')).toBeInTheDocument();

    // Pause timer and click Kavi for coaching tip
    await user.click(screen.getByRole('button', { name: 'Pause focus on 1. SQL + Unix + ELT' }));
    await user.click(screen.getByRole('button', { name: /Kavi study buddy/i }));
    expect(await screen.findByText('Kavi’s Study Note')).toBeInTheDocument();

    // Navigate 16 days into the past -> selected date stays visible on the 14-day ribbon
    const prevBtn = screen.getByRole('button', { name: 'Previous day' });
    for (let i = 0; i < 16; i++) {
      await user.click(prevBtn);
    }
    expect(screen.getByRole('button', { name: 'Jump to Today' })).toBeInTheDocument();
    const pressedDays = screen.getAllByRole('button', { pressed: true }).filter((el) =>
      el.getAttribute('aria-label')?.includes('completed'),
    );
    expect(pressedDays).toHaveLength(1);
  }, 15000);

  it('toggles light/dark theme and closes New Habit dialog on Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();

    const toLightBtn = screen.getByRole('button', { name: 'Switch to light theme' });
    await user.click(toLightBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New Habit' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('renders separate 24 hr AM/PM routine and 2.5 hr Fiverr Work sections without polluting Study hours', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('24 hr')).toBeInTheDocument();
    expect(screen.getByText('0/15 done')).toBeInTheDocument();
    expect(screen.getByText('7:00 AM – 7:15 AM')).toBeInTheDocument();
    expect(screen.getByText('11:30 PM – 7:00 AM')).toBeInTheDocument();

    expect(screen.getByText('2.5 hr Fiverr Work')).toBeInTheDocument();
    expect(screen.getByText('0.0 / 2.5 hrs')).toBeInTheDocument();
    expect(screen.getByText('0.0 / 6.0 hrs')).toBeInTheDocument();

    // Check off first 24 hr routine item
    await user.click(screen.getByText('Fresh up'));
    await waitFor(() => {
      expect(screen.getByText('1/15 done')).toBeInTheDocument();
    });

    // Increment Fiverr client work by 0.5 hr -> Study hours stays 0.0 / 6.0 hrs
    await user.click(
      screen.getByRole('button', { name: /Increase 1\. Fiverr Client \/ Gig Work/i }),
    );
    await waitFor(() => {
      expect(screen.getByText('0.5 / 2.5 hrs')).toBeInTheDocument();
    });
    expect(screen.getByText('0.0 / 6.0 hrs')).toBeInTheDocument();
  });

  it('opens discreet Energy tab, records pledge/urge/reset, and locks with 4-digit PIN', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Energy' })[0]!);
    expect(await screen.findByText('Energy & Discipline')).toBeInTheDocument();

    // Daily pledge
    await user.click(screen.getByRole('button', { name: 'Daily Pledge' }));
    expect(await screen.findByText('Daily Pledge Signed')).toBeInTheDocument();

    // Urge surfed
    await user.click(screen.getByRole('button', { name: 'Urge Surfed (+1)' }));
    await user.click(screen.getByRole('button', { name: 'Record Win' }));
    expect(await screen.findByText('Activity History (1)')).toBeInTheDocument();

    // Log Reset
    await user.click(screen.getByRole('button', { name: 'Log Reset' }));
    await user.click(screen.getByRole('button', { name: 'Save & Restart Clock' }));
    expect(await screen.findByText('Activity History (2)')).toBeInTheDocument();

    // New visual trackers & daily state check
    expect(screen.getByText('30-Day Consistency Map')).toBeInTheDocument();
    expect(screen.getByText('24-Hour Risk Radar (AM/PM)')).toBeInTheDocument();
    expect(screen.getByText('14-Day Trend')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Calm' }));
    expect(screen.getByRole('button', { name: 'Calm' })).toHaveAttribute('aria-pressed', 'true');

    // History filter pills
    await user.click(screen.getByRole('button', { name: 'Resets' }));
    expect(screen.getByRole('button', { name: 'Resets' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'All' }));

    // Setup PIN and lock
    await user.click(screen.getByRole('button', { name: 'Set PIN' }));
    await user.type(screen.getByLabelText('New 4-digit PIN'), '2580');
    await user.type(screen.getByLabelText('Confirm 4-digit PIN'), '2580');
    await user.click(screen.getByRole('button', { name: 'Save PIN' }));

    await user.click(await screen.findByRole('button', { name: 'Lock Energy view' }));
    expect(await screen.findByText(/Protected view/i)).toBeInTheDocument();

    // Unlock with PIN
    await user.type(screen.getByLabelText('4-digit privacy PIN'), '2580');
    await user.click(screen.getByRole('button', { name: 'Unlock' }));
    expect(await screen.findByText('Energy & Discipline')).toBeInTheDocument();
  });
});
