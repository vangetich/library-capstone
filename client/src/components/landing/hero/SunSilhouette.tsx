import React from 'react';

export interface SunSilhouetteProps {
  className?: string;
  strokeColor?: string;
}

const SOLAR_RAYS: Array<{ angleDeg: number; inner: number; outer: number }> = [
  { angleDeg: 10, inner: 108, outer: 184 },
  { angleDeg: 22, inner: 108, outer: 142 },
  { angleDeg: 35, inner: 108, outer: 204 },
  { angleDeg: 47, inner: 108, outer: 148 },
  { angleDeg: 58, inner: 108, outer: 196 },
  { angleDeg: 70, inner: 108, outer: 140 },
  { angleDeg: 81, inner: 108, outer: 178 },
];

export const SunSilhouette: React.FC<SunSilhouetteProps> = ({
  className = '',
  strokeColor = '#B86B52',
}) => {
  return (
    <svg
      viewBox="0 0 280 280"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none opacity-20 ${className}`}
    >
      <g
        stroke={strokeColor}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Inner quarter-sun core arc */}
        <path
          d="M 56 0 A 56 56 0 0 1 0 56"
          vectorEffect="non-scaling-stroke"
        />

        {/* Primary quarter-to-half solar horizon arc */}
        <path
          d="M 92 0 A 92 92 0 0 1 0 92"
          vectorEffect="non-scaling-stroke"
        />

        {/* Sparse alternating long & short geometric rays toward bottom-right */}
        {SOLAR_RAYS.map(({ angleDeg, inner, outer }) => {
          const rad = (angleDeg * Math.PI) / 180;
          const x1 = (Math.cos(rad) * inner).toFixed(2);
          const y1 = (Math.sin(rad) * inner).toFixed(2);
          const x2 = (Math.cos(rad) * outer).toFixed(2);
          const y2 = (Math.sin(rad) * outer).toFixed(2);

          return (
            <line
              key={angleDeg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </g>
    </svg>
  );
};

export default SunSilhouette;
