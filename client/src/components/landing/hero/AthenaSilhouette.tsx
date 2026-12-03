import React from 'react';

interface AthenaSilhouetteProps {
  className?: string;
  strokeColor?: string;
  shimmerColor?: string;
  opacity?: number;
}

export const AthenaSilhouette: React.FC<AthenaSilhouetteProps> = ({
  className = '',
  strokeColor = '#B86B52',
  shimmerColor = '#C96A4B',
  opacity = 0.24,
}) => {
  return (
    <svg
      viewBox="0 0 260 370"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ opacity }}
      aria-hidden="true"
    >
      {/* Ground impact ripple at spear base (hidden until thud) */}
      <ellipse
        id="spear-base-ripple"
        cx="66"
        cy="346"
        rx="28"
        ry="5.5"
        stroke={shimmerColor}
        strokeWidth="1.25"
        opacity="0"
        vectorEffect="non-scaling-stroke"
      />

      {/* Independently animated vertical spear */}
      <g
        id="athena-spear"
        stroke={strokeColor}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Leaf-shaped classical spearhead */}
        <path
          d="M 66 20 C 61 36, 61 48, 66 58 C 71 48, 71 36, 66 20 Z"
          vectorEffect="non-scaling-stroke"
        />
        {/* Collar & long vertical shaft */}
        <line x1="63" y1="62" x2="69" y2="62" vectorEffect="non-scaling-stroke" />
        <line x1="66" y1="58" x2="66" y2="334" vectorEffect="non-scaling-stroke" />
        {/* Butt-spike (sauroter) */}
        <path
          d="M 64 334 L 66 346 L 68 334"
          vectorEffect="non-scaling-stroke"
        />
        {/* Hidden collision target along the upper-mid shaft */}
        <circle id="spear-contact-point" cx="66" cy="142" r="1" fill="none" stroke="none" />
      </g>

      {/* Static minimalist classical Athena silhouette */}
      <g
        id="athena-figure"
        stroke={strokeColor}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Corinthian helmet plume & sweeping crest */}
        <path
          d="M 134 52 C 144 36, 174 36, 190 54 C 204 70, 206 96, 198 118"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 142 54 C 154 44, 174 46, 185 60 C 194 73, 195 92, 190 108"
          strokeOpacity="0.55"
          vectorEffect="non-scaling-stroke"
        />

        {/* Helmet bowl, brow guard, & classical profile facing left */}
        <path
          d="M 132 76 C 132 58, 152 50, 168 58 C 178 64, 180 78, 174 92"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 132 76 L 122 80 L 130 84 L 126 92 L 133 95 L 133 102 C 138 106, 146 106, 152 103"
          vectorEffect="non-scaling-stroke"
        />
        {/* Neck & collar */}
        <path
          d="M 152 103 L 154 118 M 168 95 L 171 116"
          vectorEffect="non-scaling-stroke"
        />

        {/* Extended arm & minimal hand poised along the spear */}
        <path
          d="M 148 122 C 122 132, 96 154, 72 162"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 136 144 C 114 156, 92 166, 72 170"
          vectorEffect="non-scaling-stroke"
        />

        {/* Subtle circular shield arc behind her shoulder */}
        <path
          d="M 188 128 C 220 144, 232 186, 218 228 C 211 248, 198 262, 184 270"
          strokeOpacity="0.65"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 192 140 C 214 154, 222 188, 210 222"
          strokeOpacity="0.35"
          vectorEffect="non-scaling-stroke"
        />

        {/* Flowing classical peplos / drapery contours */}
        <path
          d="M 148 122 C 162 114, 182 118, 188 134 C 194 156, 188 186, 180 214 C 184 256, 188 302, 194 346"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 136 144 C 128 176, 124 206, 128 232 C 122 272, 118 310, 112 346"
          vectorEffect="non-scaling-stroke"
        />
        {/* Waist cinch & delicate vertical garment folds */}
        <path
          d="M 132 192 C 148 198, 166 198, 182 192"
          strokeOpacity="0.65"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 146 202 C 144 252, 140 300, 136 346"
          strokeOpacity="0.55"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 164 200 C 166 248, 170 298, 174 346"
          strokeOpacity="0.55"
          vectorEffect="non-scaling-stroke"
        />

        {/* Subtle grounding line */}
        <line
          x1="44"
          y1="346"
          x2="212"
          y2="346"
          strokeOpacity="0.35"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
};

export default AthenaSilhouette;
