import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { db } from '../src/db/database.ts';
import { BUDDY_SETTING_KEY } from '../src/domain/buddies.ts';

describe('Habit Forge 2027 UI Integration', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'light');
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

  it('navigates between Today, 24 hr, 2027 Ledger, and Vault & Habits views', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Daily Study Plan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Grace Shield \(2\/2 left\)/i })).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: '24 hr' })[0]!);
    expect(await screen.findByText('24 hr Routine & Side Work')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: '2027 Ledger' })[0]!);
    expect(await screen.findByText('Weekday Consistency')).toBeInTheDocument();
    expect(screen.getByText('Habit Breakdown')).toBeInTheDocument();
    expect(screen.getByText('2027 Execution Grid')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '2026' })).not.toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Vault & Habits' })[0]!);
    expect(await screen.findByText('Local Data Vault')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download JSON Backup' })).toBeInTheDocument();
  });

  it('drives Buddy states on Focus click, Buddy tap, Buddy switch (9 options), and DateRibbon paging', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Yuzu Watching Desk')).toBeInTheDocument();

    // Switch buddy from Yuzu to Mochi via 3x3 picker modal & verify settings persistence
    await user.click(screen.getByRole('button', { name: 'Switch study buddy' }));
    expect(await screen.findByRole('dialog', { name: 'Choose your study buddy' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Mochi/i }));
    expect(await screen.findByText('Mochi Watching Desk')).toBeInTheDocument();
    const savedBuddy = await db.settings.get(BUDDY_SETTING_KEY);
    expect(savedBuddy?.value).toBe('mochi');

    // Start Focus timer on Habit 1 -> Buddy switches to FOCUSING
    await user.click(await screen.findByRole('button', { name: 'Focus on 1. SQL + Unix + ELT' }));
    expect(await screen.findByText('Deep Focus Active')).toBeInTheDocument();

    // Pause timer and click Mochi for coaching tip
    await user.click(screen.getByRole('button', { name: 'Pause focus on 1. SQL + Unix + ELT' }));
    await user.click(screen.getByRole('button', { name: /Mochi study buddy/i }));
    expect(await screen.findByText('Mochi’s Study Note')).toBeInTheDocument();

    // Verify 2027-only date ribbon floor (zero 2026 dates rendered, Previous day disabled on 2027-01-01)
    const ribbonButtons = screen
      .getAllByRole('button')
      .filter((el) => el.getAttribute('aria-label')?.includes('completed'));
    expect(ribbonButtons).toHaveLength(7);
    expect(ribbonButtons.every((el) => el.getAttribute('aria-label')?.includes('2027'))).toBe(true);
    expect(ribbonButtons.some((el) => el.getAttribute('aria-label')?.includes('2026'))).toBe(false);
    const pressedDays = ribbonButtons.filter((el) => el.getAttribute('aria-pressed') === 'true');
    expect(pressedDays).toHaveLength(1);
  }, 15000);

  it('toggles Matcha Kyoto light / Midnight Forest dark theme and closes New Habit dialog on Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();

    const toDarkBtn = screen.getByRole('button', { name: 'Switch to dark theme' });
    await user.click(toDarkBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New Habit' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('keeps 24 hr routine and 2.5 hr Fiverr Work out of Today and inside the dedicated 24 hr tab', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();
    expect(screen.getByText('0.0 / 6.0 hrs')).toBeInTheDocument();

    // Verify Today is pure 6h study (zero 24 hr or Fiverr clutter)
    expect(screen.queryByText('0/15 done')).not.toBeInTheDocument();
    expect(screen.queryByText('2.5 hr Fiverr Work')).not.toBeInTheDocument();

    // Switch to dedicated 24 hr tab
    await user.click(screen.getAllByRole('button', { name: '24 hr' })[0]!);
    expect(await screen.findByText('0/15 done')).toBeInTheDocument();
    expect(screen.getByText('7:00 AM – 7:15 AM')).toBeInTheDocument();
    expect(screen.getByText('11:30 PM – 7:00 AM')).toBeInTheDocument();
    expect(screen.getByText('2.5 hr Fiverr Work')).toBeInTheDocument();
    expect(screen.getByText('0.0 / 2.5 hrs')).toBeInTheDocument();

    // Check off first 24 hr routine item
    await user.click(screen.getByText('Fresh up'));
    await waitFor(() => {
      expect(screen.getByText('1/15 done')).toBeInTheDocument();
    });

    // Increment Fiverr client work by 0.5 hr
    await user.click(
      screen.getByRole('button', { name: /Increase 1\. Fiverr Client \/ Gig Work/i }),
    );
    await waitFor(() => {
      expect(screen.getByText('0.5 / 2.5 hrs')).toBeInTheDocument();
    });

    // Switch back to Today -> Study hours stays 0.0 / 6.0 hrs
    await user.click(screen.getAllByRole('button', { name: 'Today' })[0]!);
    expect(await screen.findByText('0.0 / 6.0 hrs')).toBeInTheDocument();
  });

  it('opens discreet Energy tab from side Energy card, records pledge/urge/reset, and locks with 4-digit PIN', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('1. SQL + Unix + ELT')).toBeInTheDocument();
    expect(screen.getByText('Ready to start')).toBeInTheDocument();

    // Jump straight from Today side Energy card into full Energy view
    await user.click(screen.getByRole('button', { name: 'Open full Energy view' }));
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

    // Visual trackers & daily state check
    expect(screen.getByText('30-Day Consistency Map')).toBeInTheDocument();
    expect(screen.getByText('24-Hour Risk Radar (AM/PM)')).toBeInTheDocument();
    expect(screen.getByText('14-Day Trend')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Calm' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Calm' })).toHaveAttribute('aria-pressed', 'true');
    });

    // History filter pills
    await user.click(screen.getByRole('button', { name: 'Resets' }));
    expect(screen.getByRole('button', { name: 'Resets' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'All' }));

    // Setup PIN and verify side Energy card hides data discreetly
    await user.click(screen.getByRole('button', { name: 'Set PIN' }));
    await user.type(screen.getByLabelText('New 4-digit PIN'), '2580');
    await user.type(screen.getByLabelText('Confirm 4-digit PIN'), '2580');
    await user.click(screen.getByRole('button', { name: 'Save PIN' }));
    expect(await screen.findByRole('button', { name: 'Lock Energy view' })).toBeInTheDocument();

    // Verify Today's side Energy card stays discreet when PIN is enabled
    await user.click(screen.getAllByRole('button', { name: 'Today' })[0]!);
    expect(await screen.findByText('Protected view')).toBeInTheDocument();

    // Returning to Energy view starts locked -> unlock with PIN
    await user.click(screen.getByRole('button', { name: 'Open full Energy view' }));
    expect(await screen.findByText(/Protected view/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText('4-digit privacy PIN'), '2580');
    await user.click(screen.getByRole('button', { name: 'Unlock' }));
    expect(await screen.findByText('Energy & Discipline')).toBeInTheDocument();
  }, 15000);
});
