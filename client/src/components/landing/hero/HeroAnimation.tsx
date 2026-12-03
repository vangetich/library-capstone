"use client";

import { RefObject, useEffect } from "react";
import gsap from "gsap";
import { waveReachedSpear } from "./types";

interface HeroAnimationProps {
  waveRef: RefObject<SVGCircleElement>;
  spearRef: RefObject<SVGRectElement>;
  reducedMotion: boolean;
}

const MOBILE_BREAKPOINT = 768;

export default function HeroAnimation({
  waveRef,
  spearRef,
  reducedMotion,
}: HeroAnimationProps) {
  useEffect(() => {
    if (reducedMotion) return;
    if (!waveRef.current || !spearRef.current) return;

    const wave = waveRef.current;
    const spear = spearRef.current;
    const waveSvg = wave.ownerSVGElement;
    const isMobile =
      typeof window !== "undefined" && window.innerWidth < MOBILE_BREAKPOINT;

    const rippleLine = document.getElementById("ripple-line");
    const impactRing = document.getElementById("impact-ring");
    const impactGlow = document.getElementById("impact-glow");

    let triggered = false;
    let nextWaveTimer: ReturnType<typeof setTimeout> | null = null;
    let spearTimeline: gsap.core.Timeline | null = null;

    gsap.set(wave, {
      attr: { r: 0 },
      opacity: 0,
    });

    function getRippleThreshold() {
      return isMobile ? 140 : 90;
    }

    function activateRipple(element: HTMLElement) {
      if (element.dataset.rippleActive) return;

      element.dataset.rippleActive = "true";

      gsap
        .timeline({
          onComplete() {
            delete element.dataset.rippleActive;
          },
        })
        .to(element, {
          scale: 1.02,
          filter: "brightness(1.35)",
          boxShadow:
            "0 0 12px rgba(244,185,66,0.3), 0 0 32px rgba(91,192,190,0.25)",
          duration: 0.15,
          ease: "power2.out",
        })
        .to(element, {
          scale: 1,
          filter: "brightness(1)",
          boxShadow: "none",
          duration: 0.6,
          ease: "power2.inOut",
        });
    }

    function illuminateTargets() {
      if (!rippleLine) return;

      const rippleRect = rippleLine.getBoundingClientRect();
      const rippleX = rippleRect.left + rippleRect.width / 2;

      gsap.set(".ripple-afterglow", {
        x: rippleX - 150,
      });

      document.querySelectorAll("[data-ripple]").forEach((element) => {
        const el = element as HTMLElement;
        const rect = el.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const distance = Math.abs(rippleX - center);

        if (distance < getRippleThreshold()) {
          activateRipple(el);
        }
      });
    }

    function triggerImpactRing() {
      if (impactRing) {
        gsap.fromTo(
          impactRing,
          { scale: 0, opacity: 0.85 },
          {
            scale: isMobile ? 8 : 16,
            opacity: 0,
            duration: 1.4,
            ease: "power2.out",
          }
        );
      }

      if (impactGlow) {
        gsap.fromTo(
          impactGlow,
          { opacity: 0.35 },
          { opacity: 0, duration: 2, ease: "power2.out" }
        );
      }
    }

    function triggerKnowledgeWave() {
      if (!rippleLine) return;

      const width = window.innerWidth;

      gsap.set(rippleLine, {
        opacity: 1,
        x: -width,
      });
      gsap.set(".ripple-afterglow", {
        opacity: 1,
      });

      gsap.to(rippleLine, {
        x: width + 100,
        duration: isMobile ? 1.8 : 2.8,
        ease: "none",
        onUpdate() {
          illuminateTargets();
        },
        onComplete() {
          gsap.set(rippleLine, { opacity: 0 });
          gsap.set(".ripple-afterglow", { opacity: 0 });
        },
      });
    }

    function triggerImpactSequence() {
      triggerImpactRing();
      triggerKnowledgeWave();
    }

    function liftSpear() {
      if (isMobile) {
        gsap.to(spear, {
          y: -8,
          duration: 0.4,
          yoyo: true,
          repeat: 1,
          onComplete: triggerImpactSequence,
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
        .call(triggerImpactSequence);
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
      gsap.killTweensOf(".ripple-afterglow");
      if (rippleLine) gsap.killTweensOf(rippleLine);
      if (impactRing) gsap.killTweensOf(impactRing);
      if (impactGlow) gsap.killTweensOf(impactGlow);
      document.querySelectorAll("[data-ripple]").forEach((el) => {
        gsap.killTweensOf(el);
        delete (el as HTMLElement).dataset.rippleActive;
      });
    };
  }, [reducedMotion, waveRef, spearRef]);

  return null;
}
