export type BuddyMood =
  | 'WATCHING'
  | 'FOCUSING'
  | 'CHEERING'
  | 'VICTORY_6H'
  | 'SHIELDED'
  | 'RESTING'
  | 'COACHING_TIP';

export interface BuddyContextInput {
  isTimerRunning: boolean;
  activeTimerHabitTitle: string | null;
  recentCheerMessage: string | null;
  loggedHours: number;
  targetHours: number;
  isDayFrozen: boolean;
  currentHourLocal: number;
  tipRequested: boolean;
  tipIndex: number;
  remainingHabitTitles: string[];
}

export interface BuddyStateOutput {
  mood: BuddyMood;
  headline: string;
  speech: string;
}

export interface PupilOffset {
  x: number;
  y: number;
}

/**
 * Clamps eye pupil offset within `maxRadius` toward target coordinates.
 */
export function computePupilOffset(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  maxRadius = 4.2,
): PupilOffset {
  const dx = targetX - originX;
  const dy = targetY - originY;
  const dist = Math.hypot(dx, dy);
  if (dist < 1 || !Number.isFinite(dist)) {
    return { x: 0, y: 0 };
  }
  const angle = Math.atan2(dy, dx);
  const clamped = Math.min(maxRadius, dist * 0.025);
  return {
    x: Number((Math.cos(angle) * clamped).toFixed(2)),
    y: Number((Math.sin(angle) * clamped).toFixed(2)),
  };
}

export function deriveBuddyState(input: BuddyContextInput): BuddyStateOutput {
  if (input.recentCheerMessage) {
    return {
      mood: 'CHEERING',
      headline: 'Block Banked',
      speech: input.recentCheerMessage,
    };
  }

  if (input.isTimerRunning && input.activeTimerHabitTitle) {
    return {
      mood: 'FOCUSING',
      headline: 'Deep Focus Active',
      speech: `Locked in on ${input.activeTimerHabitTitle}. Zero tab-hopping until the bell.`,
    };
  }

  if (input.targetHours > 0 && input.loggedHours >= input.targetHours) {
    return {
      mood: 'VICTORY_6H',
      headline: 'Full Day Conquered',
      speech: `All ${input.targetHours.toFixed(1)} hrs logged cleanly. Rest proud tonight.`,
    };
  }

  if (input.tipRequested) {
    const nextHabit = input.remainingHabitTitles[0];
    const tips = [
      nextHabit
        ? `Next clean win: start ${nextHabit} and hit Focus for one uninterrupted block.`
        : 'Every scheduled block is done — review tomorrow’s plan calmly.',
      'Consistency beats marathon cramming: 6 focused hours daily compounds into mastery.',
      'Keep your 30-day → 15-day → 7-day SQL & Python cadence cold without skipping recall.',
    ];
    const safeTip = tips[input.tipIndex % tips.length] ?? tips[0]!;
    return {
      mood: 'COACHING_TIP',
      headline: 'Kavi’s Study Note',
      speech: safeTip,
    };
  }

  if (input.isDayFrozen) {
    return {
      mood: 'SHIELDED',
      headline: 'Grace Shield Active',
      speech: 'Streak protected for recovery today. Come back sharp tomorrow.',
    };
  }

  if (input.currentHourLocal >= 23 || input.currentHourLocal < 5) {
    return {
      mood: 'RESTING',
      headline: 'Night Wind-Down',
      speech: 'Late hours — protect your 7.5h sleep so tomorrow’s 6h recall stays razor-sharp.',
    };
  }

  const remaining = Math.max(0, input.targetHours - input.loggedHours);
  return {
    mood: 'WATCHING',
    headline: 'Kavi Watching Desk',
    speech:
      input.loggedHours > 0
        ? `${input.loggedHours.toFixed(1)} hrs banked so far — ${remaining.toFixed(1)} hrs left to lock today.`
        : 'Desk is clear. Pick block 1 and tap Focus whenever you are ready.',
  };
}
