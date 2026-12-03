"use client";

import { RefObject, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface HeroAnimationProps {
  waveRef: RefObject<SVGCircleElement | null>;
  spearRef?: RefObject<SVGRectElement | null>;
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
    const spearTarget =
      document.getElementById("athena-spear-group") ?? spearRef?.current;

    if (!wave || !spearTarget) {
      return;
    }

    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.set(".athena-spear", { opacity: 0.15 });
        gsap.set(".athena-svg", { opacity: 0.055 });
        return;
      }

      let viewportWidth = window.innerWidth;
      let isMobile = viewportWidth < MOBILE_BREAKPOINT;

      const sunElement = document.getElementById("sun-glyph");
      const footerEl = document.getElementById("landing-footer");

      if (footerEl) {
        gsap.to(".athena-svg", {
          opacity: 0.04,
          scrollTrigger: {
            trigger: footerEl,
            start: "top bottom",
            end: "bottom bottom",
            scrub: true,
          },
        });
      }

      let activeWaveTween: gsap.core.Tween | null = null;
      let repeatTimeout: number | null = null;
      let glowTimeout: number | null = null;
      let spearTriggered = false;

      const getSunCenter = () => {
        if (!sunElement) return null;
        const rect = sunElement.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      };

      const getSpearTipPosition = () => {
        const spearTip = document.getElementById(
          "athena-spear-tip"
        ) as SVGCircleElement | null;

        if (!spearTip) return null;

        const ctm = spearTip.getScreenCTM();
        if (!ctm) return null;

        const point = spearTip.ownerSVGElement?.createSVGPoint();
        if (!point) return null;

        point.x = Number(spearTip.getAttribute("cx"));
        point.y = Number(spearTip.getAttribute("cy"));

        const transformed = point.matrixTransform(ctm);
        return { x: transformed.x, y: transformed.y };
      };

      const getWaveRadiusPx = (waveEl: SVGCircleElement) => {
        const svg = waveEl.ownerSVGElement;
        if (!svg) return 0;

        const ctm = svg.getScreenCTM();
        const scaleX = ctm
          ? ctm.a
          : svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;

        const radius = Number(waveEl.getAttribute("r")) || 0;
        return radius * scaleX;
      };

      const syncWaveOriginToSun = () => {
        const svg = wave.ownerSVGElement;
        if (!svg) return;

        const ctm = svg.getScreenCTM();
        const sun = getSunCenter();
        if (!ctm || !sun) return;

        const pt = svg.createSVGPoint();
        pt.x = sun.x;
        pt.y = sun.y;
        const svgPt = pt.matrixTransform(ctm.inverse());
        wave.setAttribute("cx", svgPt.x.toFixed(1));
        wave.setAttribute("cy", svgPt.y.toFixed(1));
      };

      const hasWaveHitSpear = (waveEl: SVGCircleElement) => {
        const sun = getSunCenter();
        const spearTip = getSpearTipPosition();
        if (!sun || !spearTip) return false;

        const distance = Math.hypot(spearTip.x - sun.x, spearTip.y - sun.y);
        const radiusPx = getWaveRadiusPx(waveEl);

        return Math.abs(radiusPx - distance) < 20 || radiusPx >= distance;
      };

      const handleResize = () => {
        viewportWidth = window.innerWidth;
        isMobile = viewportWidth < MOBILE_BREAKPOINT;
        syncWaveOriginToSun();
      };

      window.addEventListener("resize", handleResize);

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
       SUBTLE SPEAR GLOW ACKNOWLEDGEMENT
       ---------------------------------------
      */
      const triggerSpearGlow = () => {
        const spearEl = document.querySelector(".athena-spear");
        if (!spearEl) return;

        spearEl.classList.add("glow");
        if (glowTimeout) clearTimeout(glowTimeout);
        glowTimeout = window.setTimeout(() => {
          spearEl.classList.remove("glow");
        }, 1200);

        gsap
          .timeline()
          .to(spearEl, {
            opacity: 0.16,
            duration: 0.4,
            ease: "power1.out",
            filter:
              "drop-shadow(0 0 2px rgba(244,185,66,0.06)) drop-shadow(0 0 4px rgba(91,192,190,0.03))",
          })
          .to(spearEl, {
            opacity: 0.12,
            duration: 1.8,
            ease: "power1.out",
            filter: "none",
          });

        gsap.fromTo(
          ".athena-spear-tip",
          { opacity: 0 },
          {
            opacity: 0.15,
            duration: 0.4,
            yoyo: true,
            repeat: 1,
            ease: "power1.out",
          }
        );
      };

      /*
       ---------------------------------------
       SPEAR LIFT & RETURN
       ---------------------------------------
      */
      const liftSpear = () => {
        gsap.killTweensOf(spearTarget);

        if (isMobile) {
          gsap
            .timeline()
            .to(spearTarget, { y: -8, duration: 0.4, ease: "power2.out" })
            .to(spearTarget, { y: 0, duration: 0.3, ease: "power2.in" })
            .call(() => {
              triggerSpearGlow();
            });
          return;
        }

        gsap
          .timeline()
          .to(spearTarget, {
            rotate: -8,
            duration: 0.8,
            transformOrigin: "bottom center",
            ease: "power2.out",
          })
          .to(spearTarget, {
            rotate: 0,
            duration: 0.25,
            ease: "power2.in",
          })
          .call(() => {
            triggerSpearGlow();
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
          opacity: 0.22,
        });

        activeWaveTween = gsap.to(wave, {
          attr: { r: 1800 },
          opacity: 0,
          duration: 4.5,
          ease: "none",
          onUpdate() {
            if (!spearTriggered && hasWaveHitSpear(wave)) {
              spearTriggered = true;
              liftSpear();
            }
          },
          onComplete() {
            repeatTimeout = window.setTimeout(
              emitWave,
              isMobile ? 9500 : 7000
            );
          },
        });
      };

      emitWave();

      return () => {
        window.removeEventListener("resize", handleResize);
        activeWaveTween?.kill();
        if (repeatTimeout) {
          clearTimeout(repeatTimeout);
        }
        if (glowTimeout) {
          clearTimeout(glowTimeout);
        }
        document.querySelector(".athena-spear")?.classList.remove("glow");
      };
    });

    return () => {
      ctx.revert();
    };
  }, [waveRef, spearRef, reducedMotion]);

  return null;
}
