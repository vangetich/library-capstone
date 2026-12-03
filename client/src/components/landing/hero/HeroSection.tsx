import { useRef, type ReactNode } from "react";
import { AthenaSilhouette } from "./AthenaSilhouette";
import HeroAnimation from "./HeroAnimation";
import HeroContent from "./HeroContent";
import { KnowledgeWave } from "./KnowledgeWave";
import { SunGlyph } from "./SunGlyph";
import { useReducedMotion } from "./useReducedMotion";

interface HeroSectionProps {
  children?: ReactNode;
  className?: string;
}

export function HeroSection({ children, className = "" }: HeroSectionProps) {
  const waveRef = useRef<SVGCircleElement>(null);
  const spearRef = useRef<SVGRectElement>(null);
  const reducedMotion = useReducedMotion();

  return (
    <section className={`relative overflow-hidden ${className}`}>
      <SunGlyph reducedMotion={reducedMotion} />
      <KnowledgeWave ref={waveRef} />
      <AthenaSilhouette ref={spearRef} />
      <HeroAnimation
        waveRef={waveRef}
        spearRef={spearRef}
        reducedMotion={reducedMotion}
      />
      <div className="relative z-10">{children ?? <HeroContent />}</div>
    </section>
  );
}
