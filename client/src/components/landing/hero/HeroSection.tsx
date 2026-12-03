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

  const isStandalone = !children;

  return (
    <section
      id="hero"
      className={`relative isolate overflow-hidden ${
        isStandalone ? "min-h-screen bg-[#0B132B]" : ""
      } ${className}`}
    >
      {/* Background Gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-50 bg-[radial-gradient(circle_at_top_left,rgba(244,185,66,0.12),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(91,192,190,0.10),transparent_40%)]"
      />

      {/* Subtle 64px Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-40 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)
          `,
          backgroundSize: "64px 64px",
        }}
      />

      {/* Ambient Blurs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 -z-30 h-[700px] w-[700px] rounded-full bg-[#F4B942] opacity-[0.06] blur-[200px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 -z-30 h-[700px] w-[700px] rounded-full bg-[#5BC0BE] opacity-[0.05] blur-[220px]"
      />

      {/* Sun Glyph */}
      <SunGlyph reducedMotion={reducedMotion} />

      {/* Knowledge Wave Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
      >
        <KnowledgeWave ref={waveRef} />
      </div>

      {/* Athena Silhouette */}
      <AthenaSilhouette ref={spearRef} />

      {/* Floating Particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="particle particle-1" />
        <div className="particle particle-2" />
        <div className="particle particle-3" />
        <div className="particle particle-4" />
      </div>

      {/* Ripple Afterglow Aura */}
      <div
        aria-hidden="true"
        className="ripple-afterglow pointer-events-none top-[45%] z-20 -translate-y-1/2 opacity-0"
      />

      {/* Visible Sweeping Knowledge Ripple Line */}
      <div id="ripple-line" aria-hidden="true" />

      {/* Strong Spear Impact Ring & Glow */}
      <div id="impact-ring" aria-hidden="true" />
      <div id="impact-glow" aria-hidden="true" />

      {/* Hero Content */}
      <div className="relative z-20">{children ?? <HeroContent />}</div>

      {/* GSAP Animation Controller */}
      <HeroAnimation
        waveRef={waveRef}
        spearRef={spearRef}
        reducedMotion={reducedMotion}
      />

      {/* Bottom Fade (standalone dark hero) */}
      {isStandalone && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 h-40 bg-gradient-to-t from-[#0B132B] to-transparent"
        />
      )}
    </section>
  );
}

export default HeroSection;
