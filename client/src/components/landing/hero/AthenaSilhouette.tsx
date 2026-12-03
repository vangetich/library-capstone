import { forwardRef } from "react";

export const AthenaSilhouette = forwardRef<SVGRectElement>(
  function AthenaSilhouette(_, spearRef) {
    return (
      <svg
        viewBox="0 0 400 700"
        className="athena-svg overflow-visible"
        fill="none"
      >
        <defs>
          <linearGradient
            id="athena-monument-grad"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#F4B942" />
            <stop offset="100%" stopColor="#5BC0BE" />
          </linearGradient>
        </defs>

        <g fill="url(#athena-monument-grad)">
          {/* Classical Sculptural Peplos & Monumental Figure */}
          <path d="M130 180L110 470H270L250 180Z" opacity=".75" />

          {/* Hoplite Shield */}
          <ellipse cx="80" cy="330" rx="55" ry="90" opacity=".55" />

          {/* Extended Vertical Ceremonial Spear + Tip Marker */}
          <g id="athena-spear-group" className="athena-spear">
            <rect
              ref={spearRef}
              x="300"
              y="-40"
              width="6"
              height="680"
              rx="4"
            />
            <circle
              id="athena-spear-tip"
              cx="303"
              cy="-40"
              r="2"
              fill="transparent"
            />
          </g>
        </g>
      </svg>
    );
  }
);
