"use client";

import { RefObject, useEffect } from "react";
import gsap from "gsap";
import { waveReachedSpear } from "./types";

interface Props {
  waveRef: RefObject<SVGCircleElement>;
  spearRef: RefObject<SVGRectElement>;
  reducedMotion: boolean;
}

export default function HeroAnimation({
  waveRef,
  spearRef,
  reducedMotion,
}: Props) {
  useEffect(() => {
    if (reducedMotion) return;
    if (!waveRef.current || !spearRef.current) return;

    const wave = waveRef.current;
    const spear = spearRef.current;
    const waveSvg = wave.ownerSVGElement;

    let triggered = false;
    let nextWaveTimer: ReturnType<typeof setTimeout> | null = null;
    let spearTimeline: gsap.core.Timeline | null = null;

    gsap.set(wave, {
      attr: { r: 0 },
      opacity: 0,
    });

    function triggerImpactWave() {
      gsap.to(".hero-glow", {
        boxShadow: "0 0 48px rgba(91,192,190,0.32)",
        duration: 0.8,
        yoyo: true,
        repeat: 1,
      });

      gsap.to("[data-ripple]", {
        boxShadow: "0 0 20px rgba(244,185,66,0.25)",
        duration: 0.6,
        stagger: 0.1,
        yoyo: true,
        repeat: 1,
      });
    }

    function liftSpear() {
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

      if (isMobile) {
        gsap.to(spear, {
          y: -8,
          duration: 0.4,
          yoyo: true,
          repeat: 1,
          onComplete: triggerImpactWave,
        });
        return;
      }

      spearTimeline = gsap
        .timeline()
        .to(spear, {
          rotate: -8,
          transformOrigin: "bottom center",
          duration: 0.8,
          ease: "power2.out",
        })
        .to(spear, {
          rotate: -8,
          duration: 0.4,
        })
        .to(spear, {
          rotate: 0,
          duration: 0.3,
          ease: "power2.in",
        })
        .call(triggerImpactWave);
    }

    const emitWave = () => {
      triggered = false;

      gsap.fromTo(
        wave,
        {
          attr: { r: 0 },
          opacity: 0.25,
        },
        {
          attr: { r: 1800 },
          opacity: 0,
          duration: 4,
          ease: "none",
          onUpdate() {
            const svgRadius = Number(wave.getAttribute("r")) || 0;
            const spearBox = spear.getBoundingClientRect();
            const svgBox = waveSvg?.getBoundingClientRect();

            if (!svgBox || svgBox.width === 0) return;

            const scale = svgBox.width / 1920;
            const screenRadius = svgRadius * scale;
            const waveOriginX = svgBox.left + 180 * scale;
            const waveOriginY = svgBox.top + 140 * scale;

            if (
              !triggered &&
              waveReachedSpear(
                screenRadius,
                waveOriginX,
                waveOriginY,
                spearBox.left + spearBox.width / 2,
                spearBox.top
              )
            ) {
              triggered = true;
              liftSpear();
            }
          },
          onComplete() {
            nextWaveTimer = setTimeout(emitWave, 5000 + Math.random() * 3000);
          },
        }
      );
    };

    emitWave();

    return () => {
      if (nextWaveTimer) clearTimeout(nextWaveTimer);
      spearTimeline?.kill();
      gsap.killTweensOf(wave);
      gsap.killTweensOf(spear);
      gsap.killTweensOf(".hero-glow");
      gsap.killTweensOf("[data-ripple]");
    };
  }, [reducedMotion, waveRef, spearRef]);

  return null;
}
