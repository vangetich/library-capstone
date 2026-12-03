import { forwardRef } from 'react';

export interface AthenaSilhouetteProps {
  className?: string;
  strokeColor?: string;
}

export const AthenaSilhouette = forwardRef<SVGGElement, AthenaSilhouetteProps>(
  function AthenaSilhouette(
    { className = '', strokeColor = '#B86B52' },
    spearRef
  ) {
    return (
      <svg
        viewBox="0 0 360 520"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none ${className}`}
      >
        <g
          stroke={strokeColor}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Athena Figure: Corinthian helmet, classical profile, peplos drapery & guiding arm */}
          <g id="athena-figure">
            {/* Corinthian helmet crest, bowl & brow visor */}
            <path
              d="M 226 66 C 248 56, 272 68, 278 96 C 266 90, 256 92, 248 100"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M 248 100 C 246 82, 224 72, 206 82 C 194 89, 190 104, 194 118 L 184 124 L 194 130 C 196 144, 208 154, 224 154 L 236 168"
              vectorEffect="non-scaling-stroke"
            />
            {/* Cheek guard & classical neck contour */}
            <path
              d="M 214 116 L 208 134 M 212 154 L 204 176"
              vectorEffect="non-scaling-stroke"
            />

            {/* Draped Peplos / Columnar Silhouette */}
            <path
              d="M 204 176 C 228 178, 248 188, 260 212 L 284 316 L 272 496 M 204 176 L 184 218 L 176 336 L 186 496"
              vectorEffect="non-scaling-stroke"
            />
            {/* Minimal vertical chiton folds */}
            <path
              d="M 218 228 L 210 496 M 242 238 L 248 496"
              vectorEffect="non-scaling-stroke"
            />

            {/* Extended forearm reaching forward to hold the spear shaft */}
            <path
              d="M 192 204 L 146 238 L 116 228"
              vectorEffect="non-scaling-stroke"
            />

            {/* Ground horizon / plinth anchor */}
            <line
              x1="72"
              y1="496"
              x2="316"
              y2="496"
              vectorEffect="non-scaling-stroke"
            />
          </g>

          {/* Isolated Spear Group for independent lift, strike & contact animations */}
          <g id="athena-spear" ref={spearRef}>
            {/* Spearhead Tip */}
            <path
              d="M 116 30 L 122 64 L 116 58 L 110 64 Z"
              vectorEffect="non-scaling-stroke"
            />

            {/* Vertical Spear Shaft */}
            <line
              x1="116"
              y1="58"
              x2="116"
              y2="476"
              vectorEffect="non-scaling-stroke"
            />

            {/* Butt-Spike (Sauroter) */}
            <path
              d="M 113 476 L 116 496 L 119 476 Z"
              vectorEffect="non-scaling-stroke"
            />

            {/* Upper-mid shaft wave contact anchor */}
            <circle
              id="spear-contact-point"
              cx="116"
              cy="184"
              r="2"
              stroke="none"
              fill="none"
            />

            {/* Ground impact ripple anchor */}
            <ellipse
              id="spear-base-ripple"
              cx="116"
              cy="496"
              rx="18"
              ry="5"
              opacity="0"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </g>
      </svg>
    );
  }
);

export default AthenaSilhouette;
