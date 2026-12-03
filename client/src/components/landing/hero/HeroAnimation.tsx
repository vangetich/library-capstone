"use client";

import { RefObject, useEffect } from "react";
import gsap from "gsap";

interface HeroAnimationProps {
  waveRef: RefObject<SVGCircleElement | null>;
  spearRef: RefObject<SVGRectElement | null>;
  reducedMotion: boolean;
}

const MOBILE_BREAKPOINT = 768;

export default function HeroAnimation({
  waveRef,
  spearRef,
  reducedMotion,
}: HeroAnimationProps) {
  useEffect(() => {
    const wave = waveRef.current;
    const spear = spearRef.current;

    if (!wave || !spear) {
      return;
    }

    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.set(wave, { opacity: 0.08 });
        gsap.to(".sun-ring-1", {
          opacity: 0.2,
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        return;
      }

      const isMobile = window.innerWidth < MOBILE_BREAKPOINT;
      const sunElement = document.getElementById("sun-glyph");
      const rippleLine = document.getElementById("ripple-line");
      const impactRing = document.getElementById("impact-ring");
      const impactGlow = document.getElementById("impact-glow");

      let activeWaveTween: gsap.core.Tween | null = null;
      let repeatTimeout: number | null = null;
      let spearTriggered = false;

      const getSunCenter = () => {
        if (!sunElement) {
          return { x: 0, y: 0 };
        }
        const rect = sunElement.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      };

      const getSpearTip = () => {
        const rect = spear.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top,
        };
      };

      const getTravelDistance = () => {
        const sun = getSunCenter();
        const spearTip = getSpearTip();
        return Math.hypot(spearTip.x - sun.x, spearTip.y - sun.y);
      };

      const getWaveRadiusPx = () => {
        const svg = wave.ownerSVGElement;
        if (!svg) return 0;

        const ctm = svg.getScreenCTM();
        const scale = ctm
          ? ctm.a
          : svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;

        const radius = Number(wave.getAttribute("r")) || 0;
        return radius * scale;
      };

      const syncWaveOriginToSun = () => {
        const svg = wave.ownerSVGElement;
        if (!svg || !sunElement) return;

        const ctm = svg.getScreenCTM();
        if (!ctm) return;

        const sun = getSunCenter();
        const pt = svg.createSVGPoint();
        pt.x = sun.x;
        pt.y = sun.y;
        const svgPt = pt.matrixTransform(ctm.inverse());
        wave.setAttribute("cx", svgPt.x.toFixed(1));
        wave.setAttribute("cy", svgPt.y.toFixed(1));
      };

      const hasWaveHitSpear = () => {
        const radiusPx = getWaveRadiusPx();
        const distance = getTravelDistance();
        return Math.abs(radiusPx - distance) < 15 || radiusPx >= distance;
      };

      /*
       ---------------------------------------
       SUN ROTATION
       ---------------------------------------
      */
      gsap.to(".sun-ring-1", {
        rotation: 360,
        duration: 80,
        repeat: -1,
        ease: "none",
        transformOrigin: "130px 130px",
      });

      gsap.to(".sun-ring-2", {
        rotation: -360,
        duration: 120,
        repeat: -1,
        ease: "none",
        transformOrigin: "130px 130px",
      });

      gsap.to(".sun-ring-3", {
        rotation: 360,
        duration: 160,
        repeat: -1,
        ease: "none",
        transformOrigin: "130px 130px",
      });

      /*
       ---------------------------------------
       HELPERS
       ---------------------------------------
      */
      const getRippleThreshold = () => (isMobile ? 140 : 90);

      const activateRipple = (element: HTMLElement) => {
        if (element.dataset.rippleActive) {
          return;
        }

        element.dataset.rippleActive = "true";

        gsap
          .timeline({
            onComplete() {
              delete element.dataset.rippleActive;
            },
          })
          .to(element, {
            scale: 1.03,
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
            duration: 0.5,
            ease: "power2.out",
          });
      };

      const illuminateTargets = () => {
        if (!rippleLine) return;

        const rippleRect = rippleLine.getBoundingClientRect();
        const rippleX = rippleRect.left + rippleRect.width / 2;

        gsap.set(".ripple-afterglow", {
          x: rippleX - 150,
        });

        document.querySelectorAll("[data-ripple]").forEach((node) => {
          const target = node as HTMLElement;
          const rect = target.getBoundingClientRect();
          const center = rect.left + rect.width / 2;
          const distance = Math.abs(rippleX - center);

          if (distance < getRippleThreshold()) {
            activateRipple(target);
          }
        });
      };

      /*
       ---------------------------------------
       IMPACT RING
       ---------------------------------------
      */
      const triggerImpactRing = () => {
        if (!impactRing || !impactGlow) return;

        gsap.killTweensOf(impactRing);
        gsap.killTweensOf(impactGlow);

        gsap.fromTo(
          impactRing,
          { scale: 0, opacity: 0.95 },
          {
            scale: isMobile ? 8 : 16,
            opacity: 0,
            duration: 1.4,
            ease: "power2.out",
          }
        );

        gsap.fromTo(
          impactGlow,
          { opacity: 0.45, scale: 0.5 },
          {
            opacity: 0,
            scale: 2,
            duration: 2,
            ease: "power2.out",
          }
        );
      };

      /*
       ---------------------------------------
       KNOWLEDGE RIPPLE
       ---------------------------------------
      */
      const triggerKnowledgeWave = () => {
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
          x: width + 400,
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
      };

      const triggerImpactSequence = () => {
        triggerImpactRing();
        triggerKnowledgeWave();
      };

      /*
       ---------------------------------------
       SPEAR ANIMATION
       ---------------------------------------
      */
      const liftSpear = () => {
        gsap.killTweensOf(spear);

        if (isMobile) {
          gsap
            .timeline()
            .to(spear, { y: -8, duration: 0.4 })
            .to(spear, { y: 0, duration: 0.3 })
            .call(() => {
              triggerImpactSequence();
            });
          return;
        }

        gsap
          .timeline()
          .to(spear, {
            rotate: -8,
            duration: 0.8,
            transformOrigin: "bottom center",
            ease: "power2.out",
          })
          .to(spear, {
            rotate: -8,
            duration: 0.3,
          })
          .to(spear, {
            rotate: 0,
            duration: 0.25,
            ease: "power3.in",
          })
          .call(() => {
            triggerImpactSequence();
          });
      };

      /*
       ---------------------------------------
       WAVE COLLISION DETECTION
       ---------------------------------------
      */
      const emitWave = () => {
        spearTriggered = false;
        syncWaveOriginToSun();

        gsap.set(wave, {
          attr: { r: 0 },
          opacity: 0.25,
        });

        activeWaveTween = gsap.to(wave, {
          attr: { r: 1800 },
          opacity: 0,
          duration: 4,
          ease: "none",
          onUpdate() {
            if (!spearTriggered && hasWaveHitSpear()) {
              spearTriggered = true;
              liftSpear();
            }
          },
          onComplete() {
            repeatTimeout = window.setTimeout(
              emitWave,
              isMobile ? 9000 : 6500
            );
          },
        });
      };

      emitWave();

      return () => {
        activeWaveTween?.kill();
        if (repeatTimeout) {
          clearTimeout(repeatTimeout);
        }
        document.querySelectorAll("[data-ripple]").forEach((el) => {
          delete (el as HTMLElement).dataset.rippleActive;
        });
      };
    });

    return () => {
      ctx.revert();
    };
  }, [waveRef, spearRef, reducedMotion]);

  return null;
}
