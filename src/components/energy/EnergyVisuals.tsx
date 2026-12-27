import { useState } from 'react';
import {
  formatCompactDuration,
  formatHourAmPm,
  type Heatmap30DayCell,
  type HourlyRadarBucket,
  type NextMilestoneInfo,
  type ResetGapStats,
  type Trend14DayPoint,
} from '../../domain/energy.ts';

interface MilestoneRingProps {
  info: NextMilestoneInfo;
}

export function MilestoneRing({ info }: MilestoneRingProps) {
  const size = 128;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(1, info.progressPct / 100));

  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-4 py-3 text-center">
      <div className="relative h-[128px] w-[128px]">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${info.progressPct}% toward ${info.title}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="ring-progress"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono tabular text-2xl font-bold text-[var(--text-primary)]">
            {info.progressPct}%
          </span>
          <span className="text-xs font-semibold text-[var(--accent-primary)]">{info.title}</span>
        </div>
      </div>
      <p className="font-mono tabular mt-1.5 text-xs text-[var(--text-muted)]">
        {info.allReached
          ? 'Baseline unlocked'
          : `${formatCompactDuration(info.remainingSec)} left`}
      </p>
    </div>
  );
}

interface CleanHeatmap30dProps {
  cells: Heatmap30DayCell[];
  cleanDays: number;
  trackedDays: number;
}

const LEVEL_BG: Record<Heatmap30DayCell['level'], string> = {
  untracked: 'bg-[var(--heat-0)] border-[var(--border-subtle)]/50',
  clean: 'bg-[var(--heat-2)] border-[var(--heat-3)]/50',
  strong: 'bg-[var(--heat-4)] border-[var(--accent-primary)]',
  reset: 'bg-[var(--focus-spark)] border-[var(--danger-primary)]/70',
};

const MOOD_LABEL: Record<string, string> = {
  calm: 'Calm',
  steady: 'Steady',
  tense: 'Tense',
};

export function CleanHeatmap30d({ cells, cleanDays, trackedDays }: CleanHeatmap30dProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(
    cells[cells.length - 1]?.dateKey ?? null,
  );
  const activeCell = cells.find((c) => c.dateKey === selectedKey) ?? cells[cells.length - 1];

  return (
    <section
      aria-label="30-day clean heatmap"
      className="studio-panel rounded-[var(--radius-lg)] border p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            30-Day Consistency Map
          </h3>
          <p className="text-xs text-[var(--text-muted)]">Tap any tile to inspect day details</p>
        </div>
        <span className="font-mono tabular rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
          {cleanDays} / {Math.max(trackedDays, 1)} clean
        </span>
      </div>

      <div className="mt-4 grid grid-cols-10 gap-1.5 sm:gap-2">
        {cells.map((cell) => {
          const isSelected = activeCell?.dateKey === cell.dateKey;
          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => setSelectedKey(cell.dateKey)}
              aria-label={`${cell.shortLabel}: ${cell.level}`}
              aria-pressed={isSelected}
              title={`${cell.shortLabel} · ${cell.level}`}
              className={`aspect-square w-full rounded-[6px] border transition-transform hover:scale-105 ${
                LEVEL_BG[cell.level]
              } ${isSelected ? 'ring-2 ring-[var(--focus-ring)] ring-offset-1 ring-offset-[var(--bg-surface)]' : ''}`}
            />
          );
        })}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--heat-0)]" /> Untracked
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--heat-2)]" /> Clean
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--heat-4)]" /> Pledged/Won
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--focus-spark)]" /> Reset
          </span>
        </div>

        {activeCell ? (
          <div className="font-mono tabular rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
            {activeCell.shortLabel}
            {activeCell.resets > 0 ? ` · ${activeCell.resets} reset` : ''}
            {activeCell.urgesWon > 0 ? ` · ${activeCell.urgesWon} won` : ''}
            {activeCell.pledged ? ' · Pledged' : ''}
            {activeCell.mood ? ` · ${MOOD_LABEL[activeCell.mood] ?? activeCell.mood}` : ''}
            {activeCell.level === 'untracked' ? ' · Untracked' : ''}
            {activeCell.level === 'clean' && !activeCell.pledged && activeCell.urgesWon === 0
              ? ' · Clean'
              : ''}
          </div>
        ) : null}
      </div>
    </section>
  );
}

interface HourlyRiskRadarProps {
  buckets: HourlyRadarBucket[];
  peakResetHour: number | null;
  peakResetCount: number;
}

export function HourlyRiskRadar({
  buckets,
  peakResetHour,
  peakResetCount,
}: HourlyRiskRadarProps) {
  const maxTotal = Math.max(1, ...buckets.map((b) => b.resets + b.urgesWon));
  const chartW = 480;
  const chartH = 92;
  const slotW = chartW / 24;

  return (
    <section
      aria-label="24-hour AM/PM risk radar"
      className="studio-panel rounded-[var(--radius-lg)] border p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            24-Hour Risk Radar (AM/PM)
          </h3>
          <p className="text-xs text-[var(--text-muted)]">Resets vs urges won by exact hour</p>
        </div>
        <span className="font-mono tabular rounded-full bg-[var(--focus-spark-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--focus-spark)]">
          {peakResetHour === null
            ? 'Zero reset spikes'
            : `Peak: ${formatHourAmPm(peakResetHour)} (${peakResetCount})`}
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartW} ${chartH + 22}`}
          className="h-auto w-full min-w-[300px]"
          role="img"
          aria-label="24-hour AM/PM distribution chart"
        >
          <line
            x1={0}
            y1={chartH}
            x2={chartW}
            y2={chartH}
            stroke="var(--border-subtle)"
            strokeWidth={1}
          />
          {buckets.map((b, i) => {
            const x = i * slotW + 3;
            const barW = slotW - 6;
            const resetH = b.resets > 0 ? Math.max(8, (b.resets / maxTotal) * (chartH - 12)) : 0;
            const urgeH = b.urgesWon > 0 ? Math.max(8, (b.urgesWon / maxTotal) * (chartH - 12)) : 0;
            const showLabel = i === 0 || i === 6 || i === 12 || i === 18 || i === 23;
            return (
              <g key={b.hour}>
                <title>{`${b.label} — Resets: ${b.resets}, Urges won: ${b.urgesWon}`}</title>
                <rect
                  x={x}
                  y={chartH - 4}
                  width={barW}
                  height={4}
                  rx={2}
                  fill="var(--bg-subtle)"
                />
                {urgeH > 0 ? (
                  <rect
                    x={x}
                    y={chartH - resetH - urgeH}
                    width={barW}
                    height={urgeH}
                    rx={2.5}
                    fill="var(--accent-primary)"
                  />
                ) : null}
                {resetH > 0 ? (
                  <rect
                    x={x}
                    y={chartH - resetH}
                    width={barW}
                    height={resetH}
                    rx={2.5}
                    fill="var(--focus-spark)"
                  />
                ) : null}
                {showLabel ? (
                  <text
                    x={x + barW / 2}
                    y={chartH + 16}
                    textAnchor="middle"
                    fontSize={10}
                    fill="var(--text-muted)"
                    className="font-mono"
                  >
                    {b.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex items-center gap-4 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--accent-primary)]" /> Urges Won
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--focus-spark)]" /> Resets
        </span>
      </div>
    </section>
  );
}

interface TrendChart14dProps {
  points: Trend14DayPoint[];
  gapStats: ResetGapStats;
  cleanDays30: number;
}

export function TrendChart14d({ points, gapStats, cleanDays30 }: TrendChart14dProps) {
  const maxTotal = Math.max(1, ...points.map((p) => p.resets + p.urgesWon));
  const chartW = 420;
  const chartH = 88;
  const slotW = chartW / points.length;

  return (
    <section
      aria-label="14-day trend"
      className="studio-panel rounded-[var(--radius-lg)] border p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            14-Day Trend
          </h3>
          <p className="text-xs text-[var(--text-muted)]">Daily urges won vs resets</p>
        </div>
        <span className="font-mono tabular text-xs text-[var(--text-muted)]">
          Dots = daily pledge
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartW} ${chartH + 26}`}
          className="h-auto w-full min-w-[280px]"
          role="img"
          aria-label="14-day trend bars"
        >
          <line
            x1={0}
            y1={chartH}
            x2={chartW}
            y2={chartH}
            stroke="var(--border-subtle)"
            strokeWidth={1}
          />
          {points.map((p, i) => {
            const x = i * slotW + 5;
            const barW = slotW - 10;
            const urgeH = p.urgesWon > 0 ? Math.max(10, (p.urgesWon / maxTotal) * (chartH - 14)) : 0;
            const resetH = p.resets > 0 ? Math.max(10, (p.resets / maxTotal) * (chartH - 14)) : 0;
            return (
              <g key={p.dateKey}>
                <title>{`${p.dateKey} — Urges won: ${p.urgesWon}, Resets: ${p.resets}${p.pledged ? ', Pledged' : ''}`}</title>
                <rect
                  x={x}
                  y={chartH - 4}
                  width={barW}
                  height={4}
                  rx={2}
                  fill="var(--bg-subtle)"
                />
                {urgeH > 0 ? (
                  <rect
                    x={x}
                    y={chartH - resetH - urgeH}
                    width={barW}
                    height={urgeH}
                    rx={3}
                    fill="var(--accent-primary)"
                  />
                ) : null}
                {resetH > 0 ? (
                  <rect
                    x={x}
                    y={chartH - resetH}
                    width={barW}
                    height={resetH}
                    rx={3}
                    fill="var(--focus-spark)"
                  />
                ) : null}
                {p.pledged ? (
                  <circle
                    cx={x + barW / 2}
                    cy={chartH + 7}
                    r={2.5}
                    fill="var(--shield-primary)"
                  />
                ) : null}
                <text
                  x={x + barW / 2}
                  y={chartH + 22}
                  textAnchor="middle"
                  fontSize={9.5}
                  fill="var(--text-muted)"
                  className="font-mono"
                >
                  {p.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-center">
        <div>
          <div className="text-[0.7rem] font-semibold text-[var(--text-muted)]">Avg Gap</div>
          <div className="font-mono tabular mt-0.5 text-sm font-bold text-[var(--text-primary)]">
            {gapStats.avgGapSec === null ? '—' : formatCompactDuration(gapStats.avgGapSec)}
          </div>
        </div>
        <div>
          <div className="text-[0.7rem] font-semibold text-[var(--text-muted)]">Longest Gap</div>
          <div className="font-mono tabular mt-0.5 text-sm font-bold text-[var(--accent-primary)]">
            {gapStats.longestGapSec === null ? '—' : formatCompactDuration(gapStats.longestGapSec)}
          </div>
        </div>
        <div>
          <div className="text-[0.7rem] font-semibold text-[var(--text-muted)]">30d Clean</div>
          <div className="font-mono tabular mt-0.5 text-sm font-bold text-[var(--text-primary)]">
            {cleanDays30}d
          </div>
        </div>
      </div>
    </section>
  );
}
