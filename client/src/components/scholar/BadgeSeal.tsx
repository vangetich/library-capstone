import React from 'react';

export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD';

interface BadgeSealProps {
  tier: BadgeTier;
  category: string;
  earned: boolean;
  size?: 'sm' | 'md';
}

const TIER_COLORS: Record<
  BadgeTier,
  { stroke: string; fill: string; label: string; badgeClass: string }
> = {
  BRONZE: {
    stroke: '#8C6239',
    fill: 'rgba(140, 98, 57, 0.14)',
    label: 'BRONZE',
    badgeClass: 'border-[#8C6239]/50 text-[#8C6239] dark:border-[#D49B54]/50 dark:text-[#D49B54]',
  },
  SILVER: {
    stroke: '#5E6B73',
    fill: 'rgba(94, 107, 115, 0.14)',
    label: 'SILVER',
    badgeClass: 'border-stone-400 text-[var(--ink-primary)] dark:border-stone-500',
  },
  GOLD: {
    stroke: '#3F4D3A',
    fill: 'rgba(63, 77, 58, 0.16)',
    label: 'GOLD',
    badgeClass: 'border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]',
  },
};

export function getTierBadgeClass(tier: BadgeTier): string {
  return TIER_COLORS[tier]?.badgeClass || TIER_COLORS.BRONZE.badgeClass;
}

export const BadgeSeal: React.FC<BadgeSealProps> = ({
  tier,
  category,
  earned,
  size = 'md',
}) => {
  const palette = TIER_COLORS[tier] || TIER_COLORS.BRONZE;
  const dims = size === 'sm' ? 'h-7 w-7' : 'h-11 w-11';
  const stroke = earned ? palette.stroke : 'currentColor';
  const fill = earned ? palette.fill : 'transparent';

  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={`${dims} shrink-0 ${earned ? '' : 'opacity-40'}`}
    >
      {/* Outer octagonal/archival seal */}
      <polygon
        points="20,2 32,7 38,20 32,33 20,38 8,33 2,20 8,7"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
      />
      {/* Inner hairline ring */}
      <circle cx="20" cy="20" r="12.5" fill="none" stroke={stroke} strokeWidth="0.8" strokeDasharray={earned ? undefined : '2 2'} />
      {/* Category glyph */}
      {category === 'STREAK' || category === 'HABIT' ? (
        <path
          d="M20 11 C23 15 25 18 24 22 C23.3 25 21.8 27 20 28 C18.2 27 16.7 25 16 22 C15 18 17 15 20 11 Z"
          fill={earned ? stroke : 'none'}
          stroke={stroke}
          strokeWidth="1.25"
        />
      ) : category === 'COLLECTION' ? (
        <path
          d="M20 11 L23 17 L29 18 L24.5 22.5 L25.5 28.5 L20 25.5 L14.5 28.5 L15.5 22.5 L11 18 L17 17 Z"
          fill={earned ? stroke : 'none'}
          stroke={stroke}
          strokeWidth="1.2"
        />
      ) : category === 'REVIEWING' ? (
        <path
          d="M14 26 L26 14 M22 14 L26 14 L26 18 M14 26 L16 22"
          fill="none"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinecap="square"
        />
      ) : (
        <path
          d="M13 15 C16 14 18.5 14.5 20 16 C21.5 14.5 24 14 27 15 V26 C24 25 21.5 25.5 20 27 C18.5 25.5 16 25 13 26 Z M20 16 V27"
          fill="none"
          stroke={stroke}
          strokeWidth="1.3"
        />
      )}
    </svg>
  );
};
