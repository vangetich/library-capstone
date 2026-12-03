import { forwardRef } from "react";

export const AthenaSilhouette = forwardRef<SVGRectElement>(
  function AthenaSilhouette(_, spearRef) {
    return (
      <svg
        viewBox="0 0 400 700"
        className="athena-svg overflow-visible text-[var(--ink-primary)]"
        fill="none"
      >
        <g fill="currentColor">
          {/* Classical Sculptural Peplos & Monumental Figure */}
          <path d="M130 180L110 470H270L250 180Z" opacity=".75" />

          {/* Hoplite Shield */}
          <ellipse cx="80" cy="330" rx="55" ry="90" opacity=".55" />

          {/* Ceremonial Spear + Transformed Spear Tip Marker */}
          <g id="athena-spear-group">
            <rect
              ref={spearRef}
              className="athena-spear"
              x="300"
              y="100"
              width="6"
              height="500"
              rx="3"
            />
            <circle
              id="athena-spear-tip"
              cx="303"
              cy="100"
              r="2"
              fill="transparent"
            />
            <circle
              className="athena-spear-tip"
              cx="303"
              cy="100"
              r="8"
              opacity="0"
            />
          </g>
        </g>
      </svg>
    );
  }
);
