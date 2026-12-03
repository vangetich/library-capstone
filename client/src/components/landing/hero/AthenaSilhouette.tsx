import { forwardRef } from "react";

export const AthenaSilhouette = forwardRef<SVGRectElement>(
  function AthenaSilhouette(_, spearRef) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-[2%] z-10 h-[320px] w-[185px] select-none text-[#7A5B21] sm:right-[4%] sm:h-[420px] sm:w-[240px] lg:h-[500px] lg:w-[285px] dark:text-[#F4B942]"
      >
        <svg viewBox="0 0 400 700" className="h-full w-full overflow-visible">
          <g fill="currentColor">
            {/* Corinthian Helmet Crest & Head */}
            <path
              d="M192 92 C216 86, 236 100, 240 124 C228 118, 218 118, 208 126 L206 144 C206 158, 196 170, 182 174 L174 186 L166 174 C156 162, 160 138, 172 124 C178 106, 182 96, 192 92 Z"
              opacity=".24"
            />

            {/* Classical Sculptural Peplos & Grounded Feet */}
            <path
              d="M158 192 L214 196 L236 286 L224 396 L238 684 L152 684 L162 406 L146 312 L154 220 Z"
              opacity=".20"
            />

            {/* Raised Forearm Guiding Spear */}
            <path
              d="M208 216 L296 296 L288 308 L196 234 Z"
              opacity=".22"
            />

            {/* Resting Hoplite Shield */}
            <ellipse
              cx="126"
              cy="404"
              rx="58"
              ry="96"
              opacity=".16"
            />
            <ellipse
              cx="126"
              cy="404"
              rx="42"
              ry="72"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              opacity=".18"
            />

            {/* Ground Pedestal Line at Bottom Edge of Screen */}
            <line
              x1="64"
              y1="686"
              x2="344"
              y2="686"
              stroke="currentColor"
              strokeWidth="2"
              opacity=".22"
            />

            {/* Ceremonial Spear (rests on ground at y=686, lifts & stamps on wave contact) */}
            <rect
              ref={spearRef}
              x="294"
              y="76"
              width="7"
              height="610"
              rx="3"
              opacity=".34"
            />
          </g>
        </svg>
      </div>
    );
  }
);
