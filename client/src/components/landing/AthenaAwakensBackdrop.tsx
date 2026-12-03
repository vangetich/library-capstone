import React, { useEffect, useRef } from 'react';

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInQuad(t: number): number {
  return t * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const AthenaAwakensBackdrop: React.FC = () => {
  const ring1Ref = useRef<SVGGElement | null>(null);
  const ring2Ref = useRef<SVGGElement | null>(null);
  const ring3Ref = useRef<SVGGElement | null>(null);
  const sunGlowRef = useRef<SVGCircleElement | null>(null);
  const primaryWaveRef = useRef<SVGCircleElement | null>(null);
  const spearGroupRef = useRef<SVGGElement | null>(null);
  const spearTipGlowRef = useRef<SVGCircleElement | null>(null);
  const impactWaveRef = useRef<SVGCircleElement | null>(null);
  const impactEchoRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    let rafId = 0;
    const startTime = performance.now();
    let cycleStart = startTime;
    let cycleDuration = 10500 + Math.random() * 1500; // 10s - 12s randomized loop

    const tick = (now: number) => {
      const totalElapsed = now - startTime;
      let cycleElapsed = now - cycleStart;

      if (cycleElapsed >= cycleDuration) {
        cycleStart = now;
        cycleDuration = 10000 + Math.random() * 2000;
        cycleElapsed = 0;
      }

      // 1. Continuous Solar Emblem: 3 slow rotating rings + 6s 3-5% pulse
      if (ring1Ref.current) {
        const deg1 = (totalElapsed * 0.004) % 360;
        ring1Ref.current.setAttribute('transform', `rotate(${deg1.toFixed(2)} 130 130)`);
      }
      if (ring2Ref.current) {
        const deg2 = -(totalElapsed * 0.0025) % 360;
        ring2Ref.current.setAttribute('transform', `rotate(${deg2.toFixed(2)} 130 130)`);
      }
      if (ring3Ref.current) {
        const deg3 = (totalElapsed * 0.0015) % 360;
        ring3Ref.current.setAttribute('transform', `rotate(${deg3.toFixed(2)} 130 130)`);
      }
      if (sunGlowRef.current) {
        const pulse = 0.96 + 0.04 * (0.5 + 0.5 * Math.sin((totalElapsed / 6000) * Math.PI * 2));
        sunGlowRef.current.setAttribute('opacity', pulse.toFixed(3));
      }

      // 2. Knowledge Shimmer Wave (1s -> 5s, duration 4000ms)
      if (primaryWaveRef.current) {
        if (cycleElapsed >= 1000 && cycleElapsed <= 5000) {
          const p = (cycleElapsed - 1000) / 4000;
          const radius = 56 + easeOutCubic(p) * 1180;
          const opacity =
            p < 0.15
              ? (p / 0.15) * 0.22
              : 0.22 * (1 - clamp01((p - 0.15) / 0.85));
          primaryWaveRef.current.setAttribute('r', radius.toFixed(1));
          primaryWaveRef.current.setAttribute('opacity', opacity.toFixed(3));
        } else {
          primaryWaveRef.current.setAttribute('opacity', '0');
        }
      }

      // 3. Spear Tip Contact Glow (4.75s -> 5.45s)
      if (spearTipGlowRef.current) {
        if (cycleElapsed >= 4750 && cycleElapsed <= 5450) {
          const p = (cycleElapsed - 4750) / 700;
          const opacity = Math.sin(p * Math.PI) * 0.45;
          const r = 6 + Math.sin(p * Math.PI) * 12;
          spearTipGlowRef.current.setAttribute('opacity', opacity.toFixed(3));
          spearTipGlowRef.current.setAttribute('r', r.toFixed(1));
        } else {
          spearTipGlowRef.current.setAttribute('opacity', '0');
        }
      }

      // 4. Athena Spear Choreography:
      //    5.0s - 5.8s (800ms): Lift rotate(-8deg)
      //    5.8s - 6.2s (400ms): Deliberate pause at -8deg
      //    6.2s - 6.5s (300ms): Controlled thud back to 0deg
      if (spearGroupRef.current) {
        let angle = 0;
        if (cycleElapsed >= 5000 && cycleElapsed < 5800) {
          const p = easeOutCubic((cycleElapsed - 5000) / 800);
          angle = -8 * p;
        } else if (cycleElapsed >= 5800 && cycleElapsed < 6200) {
          angle = -8;
        } else if (cycleElapsed >= 6200 && cycleElapsed <= 6500) {
          const p = easeInQuad((cycleElapsed - 6200) / 300);
          angle = -8 * (1 - p);
        }
        spearGroupRef.current.setAttribute('transform', `rotate(${angle.toFixed(2)} 132 195)`);
      }

      // 5. Secondary Impact Knowledge Wave from Spear Base (6.5s -> 10.0s)
      if (impactWaveRef.current && impactEchoRef.current) {
        if (cycleElapsed >= 6500 && cycleElapsed <= 10000) {
          const p = (cycleElapsed - 6500) / 3500;
          const radius = 12 + easeOutCubic(p) * 1240;
          const opacity =
            p < 0.08
              ? (p / 0.08) * 0.24
              : 0.24 * (1 - clamp01((p - 0.08) / 0.92));

          impactWaveRef.current.setAttribute('r', radius.toFixed(1));
          impactWaveRef.current.setAttribute('opacity', opacity.toFixed(3));

          const echoRadius = Math.max(8, radius * 0.72);
          const echoOpacity = opacity * 0.5;
          impactEchoRef.current.setAttribute('r', echoRadius.toFixed(1));
          impactEchoRef.current.setAttribute('opacity', echoOpacity.toFixed(3));
        } else {
          impactWaveRef.current.setAttribute('opacity', '0');
          impactEchoRef.current.setAttribute('opacity', '0');
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Element One: Geometric Solar Emblem (top: 5%, left: 5%, 220px-300px) */}
      <div className="absolute left-[5%] top-[5%] h-[220px] w-[220px] sm:h-[260px] sm:w-[260px] lg:h-[290px] lg:w-[290px]">
        <svg
          viewBox="0 0 260 260"
          fill="none"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <radialGradient id="athena-sun-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(244, 185, 66, 0.16)" />
              <stop offset="48%" stopColor="rgba(255, 220, 120, 0.08)" />
              <stop offset="100%" stopColor="rgba(244, 185, 66, 0)" />
            </radialGradient>
            <linearGradient id="athena-shimmer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F4B942" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#5BC0BE" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#F4B942" stopOpacity="0.25" />
            </linearGradient>
            <filter id="athena-solar-noise" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.75"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="0.035" />
              </feComponentTransfer>
            </filter>
          </defs>

          {/* Center Glow + Subtle Noise */}
          <circle
            ref={sunGlowRef}
            cx="130"
            cy="130"
            r="122"
            fill="url(#athena-sun-core)"
          />
          <circle
            cx="130"
            cy="130"
            r="84"
            filter="url(#athena-solar-noise)"
            opacity="0.35"
          />
          <circle
            cx="130"
            cy="130"
            r="16"
            stroke="rgba(244, 185, 66, 0.24)"
            strokeWidth="1"
          />

          {/* 3 Concentric Independently Rotating Greek-Geometric Rings */}
          <g ref={ring1Ref}>
            <circle
              cx="130"
              cy="130"
              r="42"
              stroke="rgba(244, 185, 66, 0.18)"
              strokeWidth="1"
              strokeDasharray="6 10"
            />
            <circle cx="172" cy="130" r="1.5" fill="rgba(244, 185, 66, 0.35)" />
            <circle cx="88" cy="130" r="1.2" fill="rgba(91, 192, 190, 0.28)" />
          </g>

          <g ref={ring2Ref}>
            <circle
              cx="130"
              cy="130"
              r="68"
              stroke="rgba(244, 185, 66, 0.13)"
              strokeWidth="1"
              strokeDasharray="2 14"
            />
            <path
              d="M130 56 V64 M130 196 V204 M56 130 H64 M196 130 H204"
              stroke="rgba(244, 185, 66, 0.2)"
              strokeWidth="1"
            />
          </g>

          <g ref={ring3Ref}>
            <circle
              cx="130"
              cy="130"
              r="98"
              stroke="rgba(244, 185, 66, 0.1)"
              strokeWidth="1"
              strokeDasharray="18 22"
            />
            <circle cx="130" cy="32" r="1.4" fill="rgba(244, 185, 66, 0.3)" />
            <circle cx="199" cy="199" r="1.2" fill="rgba(91, 192, 190, 0.26)" />
          </g>

          {/* Element Two: Primary Knowledge Shimmer Wave */}
          <circle
            ref={primaryWaveRef}
            cx="130"
            cy="130"
            r="56"
            stroke="url(#athena-shimmer-grad)"
            strokeWidth="1"
            opacity="0"
          />
        </svg>
      </div>

      {/* Element Three: Minimalist Monumental Athena Silhouette + Spear */}
      <div className="absolute bottom-0 right-[3%] h-[340px] w-[220px] sm:right-[5%] sm:h-[400px] sm:w-[260px] lg:h-[450px] lg:w-[290px]">
        <svg
          viewBox="0 0 260 440"
          fill="none"
          className="h-full w-full overflow-visible text-[#8B6A2B] dark:text-[#F4B942]"
        >
          <defs>
            <linearGradient id="athena-impact-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F4B942" />
              <stop offset="100%" stopColor="#5BC0BE" />
            </linearGradient>
            <radialGradient id="athena-tip-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F4B942" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#5BC0BE" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#5BC0BE" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Secondary Impact Knowledge Wave originating at Spear Base */}
          <circle
            ref={impactWaveRef}
            cx="132"
            cy="416"
            r="12"
            stroke="url(#athena-impact-grad)"
            strokeWidth="1"
            opacity="0"
          />
          <circle
            ref={impactEchoRef}
            cx="132"
            cy="416"
            r="8"
            stroke="#5BC0BE"
            strokeWidth="0.75"
            opacity="0"
          />

          {/* Minimalist Monumental Sculpture Silhouette */}
          <g className="opacity-[0.09] dark:opacity-[0.13]">
            {/* Corinthian Helmet Crest & Head */}
            <path
              d="M168 48 C184 44, 198 54, 200 72 C192 68, 184 68, 178 74 L177 86 C177 96, 170 104, 160 106 L154 114 L148 106 C142 98, 144 82, 152 72 C156 60, 160 51, 168 48 Z"
              fill="currentColor"
            />
            {/* Peplos / Architectural Columnar Draped Figure */}
            <path
              d="M148 118 L178 122 L192 178 L184 246 L192 414 L138 414 L144 252 L134 196 L142 136 Z"
              fill="currentColor"
            />
            {/* Raised Forearm Guiding Spear */}
            <path
              d="M150 138 L128 192 L136 198 L160 152 Z"
              fill="currentColor"
            />
            {/* Resting Hoplite Shield */}
            <ellipse
              cx="198"
              cy="252"
              rx="32"
              ry="48"
              stroke="currentColor"
              strokeWidth="2"
              fill="currentColor"
              fillOpacity="0.35"
            />
            <ellipse
              cx="198"
              cy="252"
              rx="22"
              ry="34"
              stroke="currentColor"
              strokeWidth="1"
            />
            {/* Pedestal Baseline */}
            <line
              x1="96"
              y1="416"
              x2="236"
              y2="416"
              stroke="currentColor"
              strokeWidth="1"
            />
          </g>

          {/* Animated Ceremonial Spear (rotates around grip pivot 132, 195) */}
          <g ref={spearGroupRef} className="opacity-[0.14] dark:opacity-[0.2]">
            {/* Spear Shaft */}
            <line
              x1="132"
              y1="52"
              x2="132"
              y2="416"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            {/* Spearhead */}
            <path d="M132 28 L138 56 L132 52 L126 56 Z" fill="currentColor" />
            {/* Spear Tip Contact Glow */}
            <circle
              ref={spearTipGlowRef}
              cx="132"
              cy="34"
              r="8"
              fill="url(#athena-tip-glow)"
              opacity="0"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
