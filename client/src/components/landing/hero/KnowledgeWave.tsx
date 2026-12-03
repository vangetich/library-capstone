import React from 'react';

interface KnowledgeWaveProps {
  primaryWaveRef: React.RefObject<SVGCircleElement>;
  impactWaveRef: React.RefObject<SVGCircleElement>;
  impactEchoRef: React.RefObject<SVGCircleElement>;
  mode: 'solar' | 'impact';
}

export const KnowledgeWave: React.FC<KnowledgeWaveProps> = ({
  primaryWaveRef,
  impactWaveRef,
  impactEchoRef,
  mode,
}) => {
  if (mode === 'solar') {
    return (
      <circle
        ref={primaryWaveRef}
        cx="130"
        cy="130"
        r="56"
        stroke="url(#athena-shimmer-grad)"
        strokeWidth="1"
        opacity="0"
      />
    );
  }

  return (
    <>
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
    </>
  );
};
