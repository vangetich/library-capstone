import React from 'react';
import { KnowledgeWave } from './KnowledgeWave';

interface AthenaAnimationProps {
  spearGroupRef: React.RefObject<SVGGElement>;
  spearTipGlowRef: React.RefObject<SVGCircleElement>;
  primaryWaveRef: React.RefObject<SVGCircleElement>;
  impactWaveRef: React.RefObject<SVGCircleElement>;
  impactEchoRef: React.RefObject<SVGCircleElement>;
}

export const AthenaAnimation: React.FC<AthenaAnimationProps> = ({
  spearGroupRef,
  spearTipGlowRef,
  primaryWaveRef,
  impactWaveRef,
  impactEchoRef,
}) => {
  return (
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

        <KnowledgeWave
          mode="impact"
          primaryWaveRef={primaryWaveRef}
          impactWaveRef={impactWaveRef}
          impactEchoRef={impactEchoRef}
        />

        {/* Minimalist Monumental Sculpture Silhouette */}
        <g className="opacity-[0.09] dark:opacity-[0.13]">
          <path
            d="M168 48 C184 44, 198 54, 200 72 C192 68, 184 68, 178 74 L177 86 C177 96, 170 104, 160 106 L154 114 L148 106 C142 98, 144 82, 152 72 C156 60, 160 51, 168 48 Z"
            fill="currentColor"
          />
          <path
            d="M148 118 L178 122 L192 178 L184 246 L192 414 L138 414 L144 252 L134 196 L142 136 Z"
            fill="currentColor"
          />
          <path d="M150 138 L128 192 L136 198 L160 152 Z" fill="currentColor" />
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
          <ellipse cx="198" cy="252" rx="22" ry="34" stroke="currentColor" strokeWidth="1" />
          <line x1="96" y1="416" x2="236" y2="416" stroke="currentColor" strokeWidth="1" />
        </g>

        {/* Animated Ceremonial Spear (rotates around grip pivot 132, 195) */}
        <g ref={spearGroupRef} className="opacity-[0.14] dark:opacity-[0.2]">
          <line x1="132" y1="52" x2="132" y2="416" stroke="currentColor" strokeWidth="1.5" />
          <path d="M132 28 L138 56 L132 52 L126 56 Z" fill="currentColor" />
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
  );
};
