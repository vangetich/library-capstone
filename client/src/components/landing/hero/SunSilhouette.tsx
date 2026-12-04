import React from 'react';
import { getRayFragments, RayTextMode } from './classicalRaysText';

interface SunSilhouetteProps {
  className?: string;
  strokeColor?: string;
  baseOpacity?: number;
  firstRayColor?: string;
  secondaryRayColor?: string;
  firstRayOpacity?: number;
  secondaryRayOpacity?: number;
  rayTextMode?: RayTextMode;
  isDark?: boolean;
}

const ORIGIN_X = 24;
const ORIGIN_Y = 24;

// Helper to construct clean radial vectors outward from (24, 24)
function radialPath(angleDeg: number, length: number): string {
  const rad = (angleDeg * Math.PI) / 180;
  const x2 = +(ORIGIN_X + Math.cos(rad) * length).toFixed(1);
  const y2 = +(ORIGIN_Y + Math.sin(rad) * length).toFixed(1);
  return `M ${ORIGIN_X} ${ORIGIN_Y} L ${x2} ${y2}`;
}

// First large hero ray pointing diagonally toward Athena (~45°)
const PRIMARY_RAY_DEFS = [
  { id: 'sun-primary-path-0', angle: 39, length: 470, fontSize: 9.5, staticOffset: 98 },
  { id: 'sun-primary-path-1', angle: 45, length: 500, fontSize: 11, staticOffset: 112 },
  { id: 'sun-primary-path-2', angle: 51, length: 470, fontSize: 9.5, staticOffset: 102 },
];

// Fainter flanking classical rays
const SECONDARY_RAY_DEFS = [
  { id: 'sun-secondary-path-0', angle: 11, length: 350, fontSize: 8.5, staticOffset: 96 },
  { id: 'sun-secondary-path-1', angle: 24, length: 365, fontSize: 8.5, staticOffset: 104 },
  { id: 'sun-secondary-path-2', angle: 66, length: 365, fontSize: 8.5, staticOffset: 104 },
  { id: 'sun-secondary-path-3', angle: 79, length: 350, fontSize: 8.5, staticOffset: 96 },
];

export const SunSilhouette: React.FC<SunSilhouetteProps> = ({
  className = '',
  strokeColor = '#B86B52',
  baseOpacity = 0.22,
  firstRayColor = '#DE967D',
  secondaryRayColor = '#C96A4B',
  firstRayOpacity = 0.26,
  secondaryRayOpacity = 0.15,
  rayTextMode = 'latin',
  isDark = false,
}) => {
  const corpus = getRayFragments(rayTextMode);

  return (
    <svg
      viewBox="0 0 520 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`overflow-visible select-none ${
        isDark ? 'mix-blend-screen' : 'mix-blend-normal'
      } ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Radial paths for the lighter first large ray */}
        {PRIMARY_RAY_DEFS.map((ray) => (
          <path key={ray.id} id={ray.id} d={radialPath(ray.angle, ray.length)} />
        ))}

        {/* Radial paths for flanking secondary rays */}
        {SECONDARY_RAY_DEFS.map((ray) => (
          <path key={ray.id} id={ray.id} d={radialPath(ray.angle, ray.length)} />
        ))}

        {/* Extended radial fade gradient for the first large ray */}
        <radialGradient
          id="sun-primary-fade-grad"
          gradientUnits="userSpaceOnUse"
          cx={ORIGIN_X}
          cy={ORIGIN_Y}
          r="465"
        >
          <stop offset="0%" stopColor="#000000" />
          <stop offset="16%" stopColor="#000000" />
          <stop offset="25%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#000000" />
        </radialGradient>

        <mask id="sun-primary-ray-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="520">
          <rect x="0" y="0" width="520" height="520" fill="url(#sun-primary-fade-grad)" />
        </mask>

        {/* Shorter radial fade gradient for secondary rays */}
        <radialGradient
          id="sun-secondary-fade-grad"
          gradientUnits="userSpaceOnUse"
          cx={ORIGIN_X}
          cy={ORIGIN_Y}
          r="345"
        >
          <stop offset="0%" stopColor="#000000" />
          <stop offset="22%" stopColor="#000000" />
          <stop offset="34%" stopColor="#FFFFFF" />
          <stop offset="66%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#000000" />
        </radialGradient>

        <mask id="sun-secondary-ray-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="520">
          <rect x="0" y="0" width="520" height="520" fill="url(#sun-secondary-fade-grad)" />
        </mask>

        {/* Subtle sunlit warmth blur for the primary hero ray */}
        <filter id="sun-primary-text-soft" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="0.35" />
        </filter>
      </defs>

      {/* Hidden anchors for exact ResizeObserver wave origin & rim radius measurement */}
      <circle id="sun-origin-point" cx={ORIGIN_X} cy={ORIGIN_Y} r="1" fill="none" stroke="none" />
      <circle id="sun-rim-edge-point" cx="106" cy={ORIGIN_Y} r="1" fill="none" stroke="none" />

      {/* Whisper-thin hairline guide traces behind the flanking rays */}
      <g mask="url(#sun-secondary-ray-mask)" opacity="0.09">
        {SECONDARY_RAY_DEFS.map((ray) => (
          <path
            key={`${ray.id}-guide`}
            className="sun-ray-guide"
            d={radialPath(ray.angle, ray.length * 0.72)}
            stroke={secondaryRayColor}
            strokeWidth="0.6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      {/* Secondary Flanking Typographic Rays */}
      <g
        id="sun-secondary-rays"
        mask="url(#sun-secondary-ray-mask)"
        fill={secondaryRayColor}
        opacity={secondaryRayOpacity}
        style={{
          fontFamily: 'var(--font-cormorant), "Cormorant Garamond", "EB Garamond", Georgia, serif',
          fontWeight: 300,
          letterSpacing: '0.24em',
        }}
      >
        {SECONDARY_RAY_DEFS.map((ray, idx) => (
          <text
            key={ray.id}
            className="sun-ray-secondary-item"
            fontSize={ray.fontSize}
          >
            <textPath
              href={`#${ray.id}`}
              className="sun-ray-secondary-text"
              startOffset={ray.staticOffset}
            >
              {corpus.secondaryRayWords[idx % corpus.secondaryRayWords.length]}
            </textPath>
          </text>
        ))}
      </g>

      {/* First Large Diagonal Ray (Lighter Reddish Ochre, Longer Classical Sentences) */}
      <g
        id="sun-primary-rays"
        mask="url(#sun-primary-ray-mask)"
        fill={firstRayColor}
        opacity={firstRayOpacity}
        style={{
          fontFamily: 'var(--font-cormorant), "Cormorant Garamond", "EB Garamond", Georgia, serif',
          fontWeight: 400,
          letterSpacing: '0.2em',
        }}
      >
        {/* Dedicated pulse group so wave-exhale breathing never conflicts with theme cross-fades */}
        <g id="sun-primary-rays-pulse" opacity="0.82">
          {PRIMARY_RAY_DEFS.map((ray, idx) => (
            <text
              key={ray.id}
              className="sun-ray-primary-item"
              fontSize={ray.fontSize}
              filter={idx === 1 ? 'url(#sun-primary-text-soft)' : undefined}
            >
              <textPath
                href={`#${ray.id}`}
                className="sun-ray-primary-text"
                startOffset={ray.staticOffset}
              >
                {corpus.primaryRayLines[idx % corpus.primaryRayLines.length]}
              </textPath>
            </text>
          ))}
        </g>
      </g>

      {/* Minimalist Outlined Quarter-Sun Rim */}
      <g id="sun-arcs-theme" stroke={strokeColor} opacity={baseOpacity}>
        <g
          id="sun-geometry"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M 24 106 A 82 82 0 0 0 106 24"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M 24 88 A 64 64 0 0 0 88 24"
            strokeOpacity="0.5"
            vectorEffect="non-scaling-stroke"
          />
          {/* Soft exhale rim glow animated on each wave emission */}
          <path
            id="sun-rim-exhale"
            d="M 24 106 A 82 82 0 0 0 106 24"
            stroke={firstRayColor}
            strokeWidth="2.4"
            opacity="0"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </g>
    </svg>
  );
};

export default SunSilhouette;
