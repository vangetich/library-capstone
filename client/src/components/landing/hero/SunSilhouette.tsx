import React from 'react';

interface SunSilhouetteProps {
  className?: string;
  strokeColor?: string;
  opacity?: number;
}

export const SunSilhouette: React.FC<SunSilhouetteProps> = ({
  className = '',
  strokeColor = '#B86B52',
  opacity = 0.22,
}) => {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ opacity }}
      aria-hidden="true"
    >
      {/* Hidden anchor for exact ResizeObserver wave origin measurement */}
      <circle id="sun-origin-point" cx="24" cy="24" r="1" fill="none" stroke="none" />

      <g
        id="sun-geometry"
        stroke={strokeColor}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Inner & outer delicate sun rim arcs */}
        <path
          d="M 24 106 A 82 82 0 0 0 106 24"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 24 88 A 64 64 0 0 0 88 24"
          strokeOpacity="0.5"
          vectorEffect="non-scaling-stroke"
        />

        {/* Sparse alternating classical rays radiating toward bottom-right */}
        <line x1="122" y1="28" x2="178" y2="30" vectorEffect="non-scaling-stroke" />
        <line x1="118" y1="50" x2="152" y2="59" strokeOpacity="0.7" vectorEffect="non-scaling-stroke" />
        <line x1="108" y1="72" x2="174" y2="108" vectorEffect="non-scaling-stroke" />
        <line x1="94" y1="94" x2="188" y2="188" vectorEffect="non-scaling-stroke" />
        <line x1="72" y1="108" x2="108" y2="174" vectorEffect="non-scaling-stroke" />
        <line x1="50" y1="118" x2="59" y2="152" strokeOpacity="0.7" vectorEffect="non-scaling-stroke" />
        <line x1="28" y1="122" x2="30" y2="178" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
};

export default SunSilhouette;
