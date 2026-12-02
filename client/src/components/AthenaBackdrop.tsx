import React from 'react';

/**
 * Architectural line-art / geometric bas-relief silhouette of the Statue of Pallas Athena.
 * Anchored fixed at the bottom-right from mid-viewport to bottom-0 in the extreme background (z-0),
 * rendered with dual-offset embossed/debossed layers so it reads as pressed into cotton paper
 * in light mode (#FAF8F5) and carved into obsidian slate in dark mode (#0F1115).
 */
export const AthenaBackdrop: React.FC = () => {
  return (
    <div aria-hidden="true" className="athena-backdrop-layer">
      {/* Subtle ambient editorial vignette */}
      <div className="athena-backdrop-vignette" />

      {/* Pallas Athena architectural silhouette anchored bottom-right */}
      <div className="athena-backdrop-anchor">
        <svg
          viewBox="0 0 460 640"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="athena-backdrop-silhouette athena-relief"
        >
          <defs>
            {/* Reusable architectural line-art geometry of Pallas Athena */}
            <g id="pallas-athena-geometry">
              {/* Vertical Architectural Spear & Geometric Spearhead */}
              <line x1="92" y1="36" x2="92" y2="636" strokeWidth="1.6" strokeLinecap="round" />
              <path
                d="M92 18 L104 54 L92 46 L80 54 Z"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <line x1="84" y1="68" x2="100" y2="68" strokeWidth="1.2" />
              <line x1="86" y1="76" x2="98" y2="76" strokeWidth="1.1" />

              {/* Subtle Classical Geometric Halo / Arch Construction Lines */}
              <path
                d="M150 185 A118 118 0 0 1 384 185"
                strokeWidth="0.9"
                strokeDasharray="3 5"
              />
              <circle cx="268" cy="185" r="88" strokeWidth="0.8" />

              {/* Corinthian Helmet Sweeping Horsehair Crest */}
              <path
                d="M214 96 C236 46, 306 38, 356 76 C394 105, 412 158, 404 224 C398 258, 386 286, 370 306"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M228 94 C252 58, 304 54, 344 86 C376 112, 392 160, 384 218 C379 250, 368 274, 354 292"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {/* Crest geometric plume ridges */}
              <path
                d="M250 72 L258 92 M276 62 L280 86 M304 62 L302 88 M332 72 L322 98 M356 92 L340 116 M374 120 L354 140 M386 154 L364 168 M390 190 L368 198 M384 226 L362 230"
                strokeWidth="0.95"
                strokeLinecap="round"
              />

              {/* Helmet Crown, Visor & Cheek Guard */}
              <path
                d="M188 158 C190 112, 224 84, 270 84 C316 84, 348 114, 348 158 C348 182, 336 202, 318 214"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Raised Corinthian visor & eye-cut geometry */}
              <path
                d="M188 158 L164 152 C176 126, 206 106, 248 106 C284 106, 314 122, 332 146"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M196 152 C210 138, 232 134, 248 144 C236 156, 212 158, 196 152 Z"
                strokeWidth="1.2"
              />
              <path
                d="M266 144 C284 134, 306 138, 318 152 C302 158, 278 156, 266 144 Z"
                strokeWidth="1.2"
              />

              {/* Classical Sculpted Profile (Facing Left toward the Spear) */}
              <path
                d="M204 166 L196 184 L184 204 L195 209 L190 220 L198 226 L196 238 C202 246, 216 250, 232 248"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Neck & Classical Chin/Jawline */}
              <path
                d="M226 248 L226 286 M298 216 C296 244, 294 268, 306 292"
                strokeWidth="1.6"
                strokeLinecap="round"
              />

              {/* Shoulders, Aegis Collar & Draped Peplos */}
              <path
                d="M226 286 C192 294, 158 312, 140 344 L112 430 L92 436"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M306 292 C346 300, 380 326, 396 368 L422 486 L432 636"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Geometric Aegis Mantle / Breastplate */}
              <path
                d="M186 306 C224 342, 296 342, 336 306"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M174 328 C218 378, 304 378, 348 328"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {/* Central Aegis Medallion (Architectural Owl / Shield Crest Motif) */}
              <circle cx="262" cy="364" r="18" strokeWidth="1.3" />
              <path
                d="M262 350 L272 364 L262 378 L252 364 Z"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />

              {/* Left Arm & Hand Resting Against Spear */}
              <path
                d="M140 344 L132 414 L100 422 C90 424, 86 436, 98 442 L138 444 L164 384"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Flowing Peplos Vertical Fluted Drapery Lines */}
              <path
                d="M164 384 L144 636"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M188 374 C180 462, 174 548, 170 636"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <path
                d="M216 382 C212 468, 206 552, 204 636"
                strokeWidth="1.15"
                strokeLinecap="round"
              />
              <path
                d="M244 388 C242 472, 240 554, 238 636"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <path
                d="M276 388 C278 472, 282 554, 286 636"
                strokeWidth="1.15"
                strokeLinecap="round"
              />
              <path
                d="M308 380 C316 466, 326 552, 336 636"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <path
                d="M342 364 C356 456, 372 546, 386 636"
                strokeWidth="1.4"
                strokeLinecap="round"
              />

              {/* Peplos Overfold (Apoptygma) Belt & Hem */}
              <path
                d="M160 456 C216 472, 304 472, 368 452"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <path
                d="M156 508 C218 528, 310 526, 378 504"
                strokeWidth="1.15"
                strokeLinecap="round"
              />

              {/* Subtle Classical Plinth Baseline */}
              <line x1="48" y1="636" x2="444" y2="636" strokeWidth="1.2" />
            </g>
          </defs>

          {/*
            Embossed / Debossed Bas-Relief Stack:
            1) Light highlight offset (-1px, -1px)
            2) Soft warm shadow offset (+1px, +1px)
            3) Crisp primary bronze/charcoal line-art at 5%–7% opacity
          */}
          <g className="dark:hidden">
            {/* 1px Light Highlight Offset (pressed cotton-paper rim) */}
            <use
              href="#pallas-athena-geometry"
              transform="translate(-1, -1)"
              stroke="#FFFFFF"
              strokeOpacity="0.85"
            />
            {/* 1px Warm Shadow Offset */}
            <use
              href="#pallas-athena-geometry"
              transform="translate(1, 1)"
              stroke="#5C4B37"
              strokeOpacity="0.065"
            />
            {/* Primary Architectural Relief Stroke */}
            <use
              href="#pallas-athena-geometry"
              stroke="#8C7355"
              strokeOpacity="0.06"
            />
          </g>

          <g className="hidden dark:inline">
            {/* 1px Subtle Warm Bronze Highlight Offset on Obsidian */}
            <use
              href="#pallas-athena-geometry"
              transform="translate(-1, -1)"
              stroke="#D6BE9E"
              strokeOpacity="0.06"
            />
            {/* 1px Deep Obsidian Shadow Offset */}
            <use
              href="#pallas-athena-geometry"
              transform="translate(1, 1)"
              stroke="#000000"
              strokeOpacity="0.45"
            />
            {/* Primary Architectural Relief Stroke */}
            <use
              href="#pallas-athena-geometry"
              stroke="#B89B78"
              strokeOpacity="0.07"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
