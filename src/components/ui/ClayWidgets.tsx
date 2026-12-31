import { useId } from 'react';

/**
 * Cute 3D-sculpted Terracotta Ribbon Crest for Active Study Streak
 */
export function StreakCrestWidget({ days }: { days: number }) {
  const uid = useId();
  const bodyGrad = `streak-body-${uid}`;
  const flameGrad = `streak-flame-${uid}`;

  return (
    <div
      className="crest-widget relative inline-flex h-[96px] w-[78px] shrink-0 select-none items-center justify-center sm:h-[106px] sm:w-[86px]"
      title={`Active study streak: ${days} day${days === 1 ? '' : 's'}`}
    >
      <svg viewBox="0 0 86 106" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={bodyGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--crest-streak-top)" />
            <stop offset="55%" stopColor="var(--crest-streak-mid)" />
            <stop offset="100%" stopColor="var(--crest-streak-bot)" />
          </linearGradient>
          <linearGradient id={flameGrad} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="var(--crest-streak-flame-a)" />
            <stop offset="100%" stopColor="var(--crest-streak-flame-b)" />
          </linearGradient>
        </defs>

        {/* Outer tactile 3D ribbon crest */}
        <path
          d="M14 5 H72 C77.5 5 81 8.5 81 14 V71 C81 79 76 85 69 89 L43 102 L17 89 C10 85 5 79 5 71 V14 C5 8.5 8.5 5 14 5 Z"
          fill={`url(#${bodyGrad})`}
          stroke="var(--crest-streak-rim)"
          strokeWidth="2.2"
        />
        {/* Inner embossed matte frame */}
        <path
          d="M17 10 H69 C73 10 76 12.8 76 17 V70 C76 76 72 80.8 66.5 84 L43 96 L19.5 84 C14 80.8 10 76 10 70 V17 C10 12.8 13 10 17 10 Z"
          fill="none"
          stroke="var(--crest-streak-rim)"
          strokeWidth="1.2"
          opacity="0.58"
        />
        {/* Soft top highlight */}
        <ellipse cx="43" cy="17" rx="22" ry="5.5" fill="var(--clay-cream)" opacity="0.16" />

        {/* Cute 3D sculpted Flame */}
        <path
          d="M43.5 19 C43.5 19 54.5 27.5 54.5 38.5 C54.5 45.2 49.5 50 43 50 C36.5 50 31.5 45.2 31.5 38.5 C31.5 33.4 34.4 29.2 36.8 26.8 C36.5 30.2 38 32 39.7 32 C39 27.5 40.9 22.3 43.5 19 Z"
          fill={`url(#${flameGrad})`}
        />
        <path
          d="M43 33 C43 33 48 37 48 42 C48 45.2 45.7 47.4 43 47.4 C40.3 47.4 38 45.2 38 42 C38 38.6 40.5 35.2 43 33 Z"
          fill="var(--clay-cream)"
          opacity="0.72"
        />

        {/* SVG-locked label (never overflows on any Android DPI or font scale) */}
        <text
          x="43"
          y="74"
          textAnchor="middle"
          fill="var(--clay-cream)"
          fontFamily="var(--font-display)"
          fontSize="19"
          fontWeight="800"
        >
          {days}d
        </text>
      </svg>
      <span className="sr-only">{days}d streak</span>
    </div>
  );
}

/**
 * Cute 3D-sculpted Warm Gold Ribbon Crest for Grace Shields (Clickable)
 */
export function ShieldCrestWidget({
  remaining,
  max,
  active,
  onClick,
}: {
  remaining: number;
  max: number;
  active: boolean;
  onClick: () => void;
}) {
  const uid = useId();
  const bodyGrad = `shield-body-${uid}`;
  const emblemGrad = `shield-emblem-${uid}`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={
        active
          ? `Shield Active — Grace Shield (${remaining}/${max} left)`
          : `Grace Shield (${remaining}/${max} left)`
      }
      className={`crest-widget interactive-surface relative inline-flex h-[96px] w-[78px] shrink-0 select-none items-center justify-center rounded-[18px] sm:h-[106px] sm:w-[86px] ${
        active ? 'ring-2 ring-[var(--shield-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]' : ''
      }`}
    >
      <svg viewBox="0 0 86 106" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={bodyGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--crest-shield-top)" />
            <stop offset="55%" stopColor="var(--crest-shield-mid)" />
            <stop offset="100%" stopColor="var(--crest-shield-bot)" />
          </linearGradient>
          <linearGradient id={emblemGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--crest-shield-rim)" />
            <stop offset="100%" stopColor="var(--crest-shield-bot)" />
          </linearGradient>
        </defs>

        {/* Outer tactile 3D golden ribbon crest */}
        <path
          d="M14 5 H72 C77.5 5 81 8.5 81 14 V71 C81 79 76 85 69 89 L43 102 L17 89 C10 85 5 79 5 71 V14 C5 8.5 8.5 5 14 5 Z"
          fill={`url(#${bodyGrad})`}
          stroke="var(--crest-shield-rim)"
          strokeWidth="2.2"
        />
        {/* Inner embossed matte frame */}
        <path
          d="M17 10 H69 C73 10 76 12.8 76 17 V70 C76 76 72 80.8 66.5 84 L43 96 L19.5 84 C14 80.8 10 76 10 70 V17 C10 12.8 13 10 17 10 Z"
          fill="none"
          stroke="var(--crest-shield-rim)"
          strokeWidth="1.2"
          opacity="0.65"
        />
        {/* Soft specular sheen */}
        <ellipse cx="43" cy="17" rx="22" ry="5.5" fill="var(--clay-cream)" opacity="0.22" />

        {/* Cute 3D Mini Shield Emblem */}
        <path
          d="M43 19 L54.5 23.2 V33.2 C54.5 40.3 49.4 45.8 43 48 C36.6 45.8 31.5 40.3 31.5 33.2 V23.2 L43 19 Z"
          fill={`url(#${emblemGrad})`}
          stroke="var(--crest-shield-rim)"
          strokeWidth="1.4"
        />
        <path
          d="M43 22.2 V44.8 C38.4 42.9 34.8 38.6 34.8 33.2 V25.2 L43 22.2 Z"
          fill="var(--clay-cream)"
          opacity="0.26"
        />

        {/* SVG-locked fraction & label (always centered inside inner shield rim) */}
        <text
          x="43"
          y="67"
          textAnchor="middle"
          fill="var(--crest-shield-ink)"
          fontFamily="var(--font-display)"
          fontSize="16.5"
          fontWeight="800"
        >
          {remaining}/{max}
        </text>
        <text
          x="43"
          y="80"
          textAnchor="middle"
          fill="var(--crest-shield-ink)"
          fontFamily="var(--font-display)"
          fontSize="10"
          fontWeight="700"
          opacity="0.92"
        >
          {active ? 'Active' : 'Shields'}
        </text>
      </svg>
    </button>
  );
}

/**
 * Luminous Cute 3D Glowing Emerald Energy Orb
 */
export function EnergyOrb3D({ locked = false, size = 34 }: { locked?: boolean; size?: number }) {
  const uid = useId();
  const orbGrad = `energy-orb-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={`shrink-0 ${locked ? '' : 'energy-orb-pulse'}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={orbGrad} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="var(--clay-cream)" />
          <stop offset="32%" stopColor="var(--orb-core)" />
          <stop offset="72%" stopColor="var(--orb-mid)" />
          <stop offset="100%" stopColor="var(--orb-edge)" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="16" fill={`url(#${orbGrad})`} opacity={locked ? '0.62' : '1'} />
      <ellipse cx="14.5" cy="13.5" rx="5.2" ry="3.2" transform="rotate(-24 14.5 13.5)" fill="var(--clay-cream)" opacity="0.72" />
      <circle cx="25.5" cy="26.5" r="2.2" fill="var(--orb-core)" opacity="0.55" />
    </svg>
  );
}

/**
 * Tactile Matte 3D Clay Icons for Matcha Kyoto Sidebar
 */
export type ClayIconKind = 'brand' | 'today' | 'routine' | 'analytics' | 'energy' | 'vault';

export function ClayNavIcon({ kind, active = false }: { kind: ClayIconKind; active?: boolean }) {
  const uid = useId();
  const leafGrad = `clay-leaf-${uid}`;
  const woodGrad = `clay-wood-${uid}`;

  if (kind === 'brand') {
    return (
      <svg width="30" height="30" viewBox="0 0 32 32" className="shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={leafGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--clay-leaf-light)" />
            <stop offset="100%" stopColor="var(--clay-leaf-dark)" />
          </linearGradient>
        </defs>
        <path d="M16 26 V14" stroke="var(--clay-leaf-dark)" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M16 18 C8 18 5 11 7 6 C13 6 17 11 16 18 Z" fill={`url(#${leafGrad})`} />
        <path d="M16 16 C23 16 27 10 25 5 C19 5 15.5 9.5 16 16 Z" fill="var(--clay-leaf-light)" />
        <ellipse cx="10.5" cy="10.5" rx="2.2" ry="1.1" transform="rotate(-30 10.5 10.5)" fill="var(--clay-cream)" opacity="0.45" />
      </svg>
    );
  }

  if (kind === 'today') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={leafGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={active ? 'var(--clay-cream)' : 'var(--clay-leaf-light)'} />
            <stop offset="100%" stopColor={active ? 'var(--accent-soft)' : 'var(--clay-leaf-dark)'} />
          </linearGradient>
        </defs>
        <rect x="4" y="6" width="20" height="18" rx="5" fill={active ? 'var(--clay-cream)' : 'var(--clay-cream)'} stroke="var(--clay-leaf-dark)" strokeWidth="1.2" opacity={active ? '0.96' : '1'} />
        <path d="M4 11 C4 7.8 6.2 6 9 6 H19 C21.8 6 24 7.8 24 11 V12 H4 V11 Z" fill={`url(#${leafGrad})`} />
        <rect x="9" y="3.5" width="2.6" height="4.5" rx="1.3" fill="var(--clay-wood-dark)" />
        <rect x="16.4" y="3.5" width="2.6" height="4.5" rx="1.3" fill="var(--clay-wood-dark)" />
        <path d="M10.2 17.4 L12.8 19.8 L18.2 14.5" fill="none" stroke="var(--clay-leaf-dark)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === 'routine') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={woodGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--clay-wood-light)" />
            <stop offset="100%" stopColor="var(--clay-wood-dark)" />
          </linearGradient>
        </defs>
        <circle cx="14" cy="14" r="10.5" fill={`url(#${woodGrad})`} />
        <circle cx="14" cy="14" r="7.5" fill="var(--clay-cream)" />
        <path d="M14 9.5 V14 L17.4 16" fill="none" stroke="var(--clay-wood-dark)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14" cy="14" r="1.4" fill="var(--focus-spark)" />
      </svg>
    );
  }

  if (kind === 'analytics') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={woodGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--clay-wood-light)" />
            <stop offset="100%" stopColor="var(--clay-wood-dark)" />
          </linearGradient>
        </defs>
        <rect x="6" y="4.5" width="16.5" height="19" rx="3.5" fill={`url(#${woodGrad})`} />
        <rect x="6" y="4.5" width="4" height="19" rx="2" fill="var(--clay-wood-dark)" opacity="0.55" />
        <rect x="12" y="9" width="7.5" height="2.2" rx="1.1" fill="var(--clay-cream)" opacity="0.88" />
        <rect x="12" y="13.2" width="6" height="2" rx="1" fill="var(--clay-cream)" opacity="0.7" />
        <rect x="12" y="17.2" width="7" height="2" rx="1" fill="var(--clay-leaf-light)" />
      </svg>
    );
  }

  if (kind === 'energy') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={woodGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--clay-wood-light)" />
            <stop offset="100%" stopColor="var(--clay-wood-dark)" />
          </linearGradient>
        </defs>
        <rect x="3.5" y="8" width="19" height="12" rx="3.5" fill={`url(#${woodGrad})`} />
        <rect x="22.8" y="11.2" width="2.4" height="5.6" rx="1.2" fill="var(--clay-wood-dark)" />
        <rect x="5.6" y="10" width="14.8" height="8" rx="2" fill="var(--clay-cream)" opacity="0.88" />
        <path d="M13.8 10.6 L10.6 14.4 H13.2 L12.2 17.4 L15.6 13.6 H13 L13.8 10.6 Z" fill="var(--clay-leaf-dark)" />
      </svg>
    );
  }

  return (
    <svg width="24" height="24" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={woodGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--clay-wood-light)" />
          <stop offset="100%" stopColor="var(--clay-wood-dark)" />
        </linearGradient>
      </defs>
      <rect x="4.5" y="5.5" width="19" height="17" rx="4" fill={`url(#${woodGrad})`} />
      <rect x="7" y="8" width="14" height="12" rx="2.5" fill="var(--clay-cream)" opacity="0.3" />
      <circle cx="14" cy="14" r="3.6" fill="var(--clay-cream)" stroke="var(--clay-wood-dark)" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="1.3" fill="var(--clay-wood-dark)" />
    </svg>
  );
}
