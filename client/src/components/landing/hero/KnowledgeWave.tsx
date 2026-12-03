import { forwardRef } from "react";

export const KnowledgeWave = forwardRef<SVGCircleElement>(
  function KnowledgeWave(_, ref) {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F4B942" />
            <stop offset="100%" stopColor="#5BC0BE" />
          </linearGradient>
        </defs>

        <circle
          ref={ref}
          cx="180"
          cy="140"
          r="0"
          fill="none"
          stroke="url(#wave-gradient)"
          strokeWidth="1.4"
          opacity="0"
        />
      </svg>
    );
  }
);
