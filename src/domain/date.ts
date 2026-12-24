/**
 * Local-calendar date helpers.
 * Never uses Date.prototype.toISOString() for day keys to avoid UTC midnight drift.
 */

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const parts = dateKey.split('-');
  const y = Number(parts[0] ?? 2027);
  const m = Number(parts[1] ?? 1);
  const d = Number(parts[2] ?? 1);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(dateKey: string, deltaDays: number): string {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

export function getDayOfWeek(dateKey: string): number {
  return parseLocalDateKey(dateKey).getDay();
}

export function isScheduledOn(scheduleDays: number[], dateKey: string): boolean {
  return scheduleDays.includes(getDayOfWeek(dateKey));
}

export function buildDateRibbon(endDateKey: string, count = 14): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    days.push(addDays(endDateKey, -i));
  }
  return days;
}

export function formatShortWeekday(dateKey: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(parseLocalDateKey(dateKey));
}

export function formatDayNumber(dateKey: string): string {
  return String(parseLocalDateKey(dateKey).getDate());
}

export function formatLongDate(dateKey: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseLocalDateKey(dateKey));
}

export interface YearGridCell {
  dateKey: string;
  inYear: boolean;
  weekIndex: number;
  dayOfWeek: number;
}

/**
 * Generates a 53-week x 7-row (Sun..Sat) calendar matrix covering Jan 1..Dec 31 of `year`.
 */
export function buildYearGrid(year = 2027): YearGridCell[] {
  const jan1 = `${year}-01-01`;
  const dec31 = `${year}-12-31`;
  const jan1Dow = getDayOfWeek(jan1);
  const gridStart = addDays(jan1, -jan1Dow);

  const cells: YearGridCell[] = [];
  for (let week = 0; week < 53; week++) {
    for (let dow = 0; dow < 7; dow++) {
      const offset = week * 7 + dow;
      const dateKey = addDays(gridStart, offset);
      const inYear = dateKey >= jan1 && dateKey <= dec31;
      cells.push({
        dateKey,
        inYear,
        weekIndex: week,
        dayOfWeek: dow,
      });
    }
  }
  return cells;
}

export function getMonthPrefix(dateKey: string): string {
  return dateKey.slice(0, 7);
}
