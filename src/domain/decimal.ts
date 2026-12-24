/**
 * Integer-scaled decimal arithmetic to eliminate IEEE-754 drift (e.g. 0.1 + 0.2 = 0.3).
 */
export function stepDecimal(
  current: number,
  delta: number,
  min = 0,
  max = 999,
  precision = 2,
): number {
  const scale = 10 ** precision;
  const raw = Math.round(current * scale) + Math.round(delta * scale);
  const minScaled = Math.round(min * scale);
  const maxScaled = Math.round(max * scale);
  const clamped = Math.min(maxScaled, Math.max(minScaled, raw));
  return clamped / scale;
}

export function roundDecimal(value: number, precision = 2): number {
  const scale = 10 ** precision;
  return Math.round((value + Number.EPSILON) * scale) / scale;
}
