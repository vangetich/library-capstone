import { useEffect, useRef } from "react";
import gsap from "gsap";

interface SunGlyphProps {
  reducedMotion: boolean;
}

export function SunGlyph({ reducedMotion }: SunGlyphProps) {
  const ring1Ref = useRef<SVGGElement | null>(null);
  const ring2Ref = useRef<SVGGElement | null>(null);
  const ring3Ref = useRef<SVGGElement | null>(null);
  const glowRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const tweens: gsap.core.Tween[] = [];

    if (ring1Ref.current) {
      tweens.push(
        gsap.to(ring1Ref.current, {
          rotation: 360,
          transformOrigin: "130px 130px",
          duration: 48,
          ease: "none",
          repeat: -1,
        })
      );
    }
    if (ring2Ref.current) {
      tweens.push(
        gsap.to(ring2Ref.current, {
          rotation: -360,
          transformOrigin: "130px 130px",
          duration: 72,
          ease: "none",
          repeat: -1,
        })
      );
    }
    if (ring3Ref.current) {
      tweens.push(
        gsap.to(ring3Ref.current, {
          rotation: 360,
          transformOrigin: "130px 130px",
          duration: 96,
          ease: "none",
          repeat: -1,
        })
      );
    }
    if (glowRef.current) {
      tweens.push(
        gsap.to(glowRef.current, {
          opacity: 0.92,
          duration: 3,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        })
      );
    }

    return () => {
      tweens.forEach((t) => t.kill());
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-[5%] top-[5%] h-[220px] w-[220px] select-none sm:h-[260px] sm:w-[260px] lg:h-[290px] lg:w-[290px]"
    >
      <svg viewBox="0 0 260 260" fill="none" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="athena-sun-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(244, 185, 66, 0.28)" />
            <stop offset="48%" stopColor="rgba(255, 220, 120, 0.14)" />
            <stop offset="100%" stopColor="rgba(244, 185, 66, 0)" />
          </radialGradient>
        </defs>

        <circle ref={glowRef} cx="130" cy="130" r="122" fill="url(#athena-sun-core)" />
        <circle cx="130" cy="130" r="16" stroke="rgba(244, 185, 66, 0.42)" strokeWidth="1.25" />

        <g ref={ring1Ref}>
          <circle
            cx="130"
            cy="130"
            r="42"
            stroke="rgba(244, 185, 66, 0.34)"
            strokeWidth="1.25"
            strokeDasharray="6 10"
          />
          <circle cx="172" cy="130" r="1.75" fill="rgba(244, 185, 66, 0.55)" />
          <circle cx="88" cy="130" r="1.5" fill="rgba(91, 192, 190, 0.48)" />
        </g>

        <g ref={ring2Ref}>
          <circle
            cx="130"
            cy="130"
            r="68"
            stroke="rgba(244, 185, 66, 0.25)"
            strokeWidth="1.15"
            strokeDasharray="2 14"
          />
          <path
            d="M130 56 V64 M130 196 V204 M56 130 H64 M196 130 H204"
            stroke="rgba(244, 185, 66, 0.36)"
            strokeWidth="1.25"
          />
        </g>

        <g ref={ring3Ref}>
          <circle
            cx="130"
            cy="130"
            r="98"
            stroke="rgba(244, 185, 66, 0.19)"
            strokeWidth="1"
            strokeDasharray="18 22"
          />
          <circle cx="130" cy="32" r="1.6" fill="rgba(244, 185, 66, 0.5)" />
          <circle cx="199" cy="199" r="1.4" fill="rgba(91, 192, 190, 0.45)" />
        </g>
      </svg>
    </div>
  );
}
