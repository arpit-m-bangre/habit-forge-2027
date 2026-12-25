export interface CycleStageInfo {
  hasCycle: boolean;
  stageLabel: string;
  dayInStage: number;
  stageTarget: number;
  totalCompletedDays: number;
}

const CYCLE_HABIT_IDS = new Set([
  'plan6h_1_sql_unix_elt',
  'plan6h_2_python_pandas',
]);

/**
 * Computes the current 30-day -> 15-day -> 7-day mastery stage for Habits 1 & 2.
 */
export function computeStudyCycleStage(
  habitId: string,
  completedDaysCount: number,
): CycleStageInfo {
  if (!CYCLE_HABIT_IDS.has(habitId)) {
    return {
      hasCycle: false,
      stageLabel: '',
      dayInStage: 0,
      stageTarget: 0,
      totalCompletedDays: completedDaysCount,
    };
  }

  const total = Math.max(0, completedDaysCount);
  if (total <= 30) {
    return {
      hasCycle: true,
      stageLabel: `30-Day Plan · Day ${total}/30`,
      dayInStage: total,
      stageTarget: 30,
      totalCompletedDays: total,
    };
  }

  if (total <= 45) {
    const day = total - 30;
    return {
      hasCycle: true,
      stageLabel: `15-Day Plan · Day ${day}/15`,
      dayInStage: day,
      stageTarget: 15,
      totalCompletedDays: total,
    };
  }

  if (total <= 52) {
    const day = total - 45;
    return {
      hasCycle: true,
      stageLabel: `7-Day Plan · Day ${day}/7`,
      dayInStage: day,
      stageTarget: 7,
      totalCompletedDays: total,
    };
  }

  return {
    hasCycle: true,
    stageLabel: `Mastery Loop · ${total}d Total`,
    dayInStage: total,
    stageTarget: 7,
    totalCompletedDays: total,
  };
}
