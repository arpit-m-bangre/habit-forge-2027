import { roundDecimal } from './decimal.ts';

export interface FocusTimerState {
  habitId: string | null;
  running: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
}

export const INITIAL_TIMER_STATE: FocusTimerState = {
  habitId: null,
  running: false,
  startedAtMs: null,
  accumulatedSec: 0,
};

export function startTimer(
  current: FocusTimerState,
  habitId: string,
  nowMs: number = Date.now(),
): FocusTimerState {
  if (current.habitId === habitId && current.running) {
    return current;
  }
  if (current.habitId === habitId && !current.running) {
    return {
      habitId,
      running: true,
      startedAtMs: nowMs,
      accumulatedSec: current.accumulatedSec,
    };
  }
  return {
    habitId,
    running: true,
    startedAtMs: nowMs,
    accumulatedSec: 0,
  };
}

export function pauseTimer(
  current: FocusTimerState,
  nowMs: number = Date.now(),
): FocusTimerState {
  if (!current.running || current.startedAtMs === null) {
    return current;
  }
  const deltaSec = Math.max(0, Math.floor((nowMs - current.startedAtMs) / 1000));
  return {
    habitId: current.habitId,
    running: false,
    startedAtMs: null,
    accumulatedSec: current.accumulatedSec + deltaSec,
  };
}

export function resetTimer(): FocusTimerState {
  return { ...INITIAL_TIMER_STATE };
}

export function getElapsedSeconds(
  state: FocusTimerState,
  nowMs: number = Date.now(),
): number {
  if (!state.running || state.startedAtMs === null) {
    return state.accumulatedSec;
  }
  const liveSec = Math.max(0, Math.floor((nowMs - state.startedAtMs) / 1000));
  return state.accumulatedSec + liveSec;
}

export function formatTimerClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Converts elapsed seconds into a clean habit increment (rounded to nearest 0.25h or step).
 */
export function elapsedToHabitIncrement(
  totalSec: number,
  unit: string,
  step: number,
): number {
  if (totalSec <= 0) return 0;
  if (unit === 'min') {
    const mins = Math.max(1, Math.round(totalSec / 60));
    return mins;
  }
  const rawHours = totalSec / 3600;
  const quarterHours = Math.round(rawHours * 4) / 4;
  if (quarterHours >= step) return roundDecimal(quarterHours, 2);
  // If user ran >= 5 minutes, allow at least 0.25 hrs
  return totalSec >= 300 ? 0.25 : 0;
}
