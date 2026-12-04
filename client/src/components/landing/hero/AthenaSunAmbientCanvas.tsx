import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { SunSilhouette } from './SunSilhouette';
import { AthenaSilhouette } from './AthenaSilhouette';
import { getRayFragments, RayTextMode } from './classicalRaysText';
import {
  formatStaticMidPassage,
  getNextPassageIndex,
  getProgressivePassage,
  getProgressivePassages,
  ProgressiveShimmerPassage,
  ShimmerLanguageMode,
  VerseCycleMode,
} from './progressiveShimmerCorpus';

const WAVE_POOL_SIZE = 4;
const ARC_SPAN_DEGREES = 94; // 92° down to -2°

interface WaveArcGeometry {
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function buildWaveArcGeometry(cx: number, cy: number, r: number): WaveArcGeometry {
  const startRad = (92 * Math.PI) / 180;
  const endRad = (-2 * Math.PI) / 180;
  const x1 = +(cx + Math.cos(startRad) * r).toFixed(2);
  const y1 = +(cy + Math.sin(startRad) * r).toFixed(2);
  const x2 = +(cx + Math.cos(endRad) * r).toFixed(2);
  const y2 = +(cy + Math.sin(endRad) * r).toFixed(2);

  return {
    d: `M ${x1} ${y1} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${x2} ${y2}`,
    x1,
    y1,
    x2,
    y2,
  };
}

/** Pure helper: live arc length and clamped [0, 1] travel ratio from Sun rim to Spear */
function computeArcCapacity(
  r: number,
  startRadius: number,
  impactRadius: number,
  angleDeg = ARC_SPAN_DEGREES
): { arcLength: number; u: number } {
  const arcLength = ((angleDeg * Math.PI) / 180) * r;
  const span = Math.max(1, impactRadius - startRadius);
  const u = Math.min(1, Math.max(0, (r - startRadius) / span));
  return { arcLength, u };
}

/** Smooth cubic ramp from 0 -> 1 between edge0 and edge1 */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export type AmbientTheme = 'light' | 'dark' | 'system';

export interface AmbientAnimationConfig {
  shimmerColor: string;
  shimmerHighlight: string;
  shimmerEchoColor: string;
  silhouetteColor: string;
  baseOpacity: number;
  /** Top-left drifting sun ray script */
  rayTextMode: RayTextMode;
  /** Expanding shimmer wave category (defaults to rayTextMode when omitted) */
  shimmerLanguageMode?: ShimmerLanguageMode;
  firstRayColor: string;
  secondaryRayColor: string;
  firstRayOpacity: number;
  secondaryRayOpacity: number;
  rayDriftDuration: number;
  /** Optional override passages for custom progressive sequences */
  customProgressivePassages?: ProgressiveShimmerPassage[];
  verseCycleMode: VerseCycleMode;
  /** Relative luminance scale for Tiers 2–4 vs Tier 1 core */
  outerTierOpacityScale: number;
  poeticWaveFontSize: number;
  poeticWaveEdgeFadePx: number;
  waveDuration: number;
  spearLiftPx: number;
  restDelay: number;
  enableTouchTrigger: boolean;
  enableScrollTrigger: boolean;
  scrollStepPx: number;
  triggerCooldownMs: number;
  ignoreInteractiveTargets: boolean;
  reducedMotionStaticVerse: boolean;
}

export const LIGHT_ANIMATION_CONFIG: AmbientAnimationConfig = {
  shimmerColor: '#C96A4B',       // Light reddish ochre core
  shimmerHighlight: '#E29275',   // Soft sunlit highlight
  shimmerEchoColor: '#B85E42',
  silhouetteColor: '#B86B52',
  baseOpacity: 0.22,
  rayTextMode: 'latin',
  firstRayColor: '#DE967D',      // Lighter reddish ochre first large ray
  secondaryRayColor: '#C96A4B',
  firstRayOpacity: 0.26,
  secondaryRayOpacity: 0.15,
  rayDriftDuration: 13,
  verseCycleMode: 'sequential',
  outerTierOpacityScale: 0.78,   // Subtle depth contrast on parchment light mode
  poeticWaveFontSize: 8.6,
  poeticWaveEdgeFadePx: 88,
  waveDuration: 6.0,
  spearLiftPx: 16,
  restDelay: 1.9,
  enableTouchTrigger: true,
  enableScrollTrigger: true,
  scrollStepPx: 480,
  triggerCooldownMs: 1400,
  ignoreInteractiveTargets: false,
  reducedMotionStaticVerse: true,
};

export const DARK_ANIMATION_CONFIG: AmbientAnimationConfig = {
  ...LIGHT_ANIMATION_CONFIG,
  shimmerColor: '#DE7E5D',       // Luminous light reddish ochre
  shimmerHighlight: '#F3B39B',   // Warm sunlit spear glint
  shimmerEchoColor: '#B55D41',
  silhouetteColor: '#D88A6E',
  baseOpacity: 0.28,
  firstRayColor: '#F2BCAA',      // Pale warm ochre for first large ray in dusk
  secondaryRayColor: '#DE7E5D',
  firstRayOpacity: 0.3,
  secondaryRayOpacity: 0.18,
  outerTierOpacityScale: 0.84,   // Gently lifted outer tiers in nocturnal screen blend
};

export const DEFAULT_ANIMATION_CONFIG = LIGHT_ANIMATION_CONFIG;

export interface AthenaSunAmbientHandle {
  /** Summon a progressive poetic wave; pass bypassCooldown: true for explicit UI buttons */
  triggerShimmer: (options?: { bypassCooldown?: boolean }) => void;
}

interface GeometryMetrics {
  width: number;
  height: number;
  sunX: number;
  sunY: number;
  spearX: number;
  spearY: number;
  impactRadius: number;
  startRadius: number;
}

interface PoeticWaveSlotRefs {
  arcPath: SVGPathElement | null;
  arcGrad: SVGLinearGradientElement | null;
  stopInnerLeft: SVGStopElement | null;
  stopInnerRight: SVGStopElement | null;
  text: SVGTextElement | null;
  glow: SVGCircleElement | null;
  t4L: SVGTSpanElement | null;
  t3L: SVGTSpanElement | null;
  t2L: SVGTSpanElement | null;
  t1: SVGTSpanElement | null;
  t2R: SVGTSpanElement | null;
  t3R: SVGTSpanElement | null;
  t4R: SVGTSpanElement | null;
}

interface AthenaSunAmbientCanvasProps {
  theme?: AmbientTheme;
  transitionDurationMs?: number;
  config?: Partial<AmbientAnimationConfig>;
  className?: string;
}

export const AthenaSunAmbientCanvas = forwardRef<
  AthenaSunAmbientHandle,
  AthenaSunAmbientCanvasProps
>(({ theme = 'light', transitionDurationMs = 700, config, className = '' }, ref) => {
  const [isDark, setIsDark] = useState<boolean>(theme === 'dark');

  useEffect(() => {
    if (theme === 'dark') {
      setIsDark(true);
      return;
    }
    if (theme === 'light') {
      setIsDark(false);
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;

    const syncTheme = () => {
      if (root.classList.contains('dark')) setIsDark(true);
      else if (root.classList.contains('light')) setIsDark(false);
      else setIsDark(mediaQuery.matches);
    };

    syncTheme();
    const classObserver = new MutationObserver(syncTheme);
    classObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
    mediaQuery.addEventListener('change', syncTheme);

    return () => {
      classObserver.disconnect();
      mediaQuery.removeEventListener('change', syncTheme);
    };
  }, [theme]);

  const settings: AmbientAnimationConfig = {
    ...(isDark ? DARK_ANIMATION_CONFIG : LIGHT_ANIMATION_CONFIG),
    ...config,
  };

  const activeLanguageMode: ShimmerLanguageMode =
    settings.shimmerLanguageMode ?? settings.rayTextMode;

  const initialTokensRef = useRef({
    silhouetteColor: settings.silhouetteColor,
    shimmerColor: settings.shimmerColor,
    shimmerHighlight: settings.shimmerHighlight,
    baseOpacity: settings.baseOpacity,
    firstRayColor: settings.firstRayColor,
    secondaryRayColor: settings.secondaryRayColor,
    firstRayOpacity: settings.firstRayOpacity,
    secondaryRayOpacity: settings.secondaryRayOpacity,
    blurStdDev: isDark ? 3.4 : 2.6,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const athenaWrapperRef = useRef<HTMLDivElement>(null);
  const wavePoolRefs = useRef<PoeticWaveSlotRefs[]>(
    Array.from({ length: WAVE_POOL_SIZE }, () => ({
      arcPath: null,
      arcGrad: null,
      stopInnerLeft: null,
      stopInnerRight: null,
      text: null,
      glow: null,
      t4L: null,
      t3L: null,
      t2L: null,
      t1: null,
      t2R: null,
      t3R: null,
      t4R: null,
    }))
  );

  const nextSlotIndexRef = useRef(0);
  // Independent per-language passage indices so switching categories feels curated
  const passageIndicesRef = useRef<Record<ShimmerLanguageMode, number>>({
    latin: -1,
    oldEnglish: -1,
    mixed: -1,
  });
  const activeTimelinesRef = useRef<Set<gsap.core.Timeline>>(new Set());
  const rayTimelinesRef = useRef<Set<gsap.core.Timeline>>(new Set());
  const isSpearBusyRef = useRef(false);
  const lastManualTriggerRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const isTabHiddenRef = useRef(false);
  const prevThemeKeyRef = useRef<string | null>(null);

  const [metrics, setMetrics] = useState<GeometryMetrics | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const languageModeRef = useRef(activeLanguageMode);
  languageModeRef.current = activeLanguageMode;
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  // 1. Respect prefers-reduced-motion dynamically
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // 2. Measure exact viewport coordinates of Sun origin, Sun rim, & Athena's spear
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;

    const measure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const containerRect = container.getBoundingClientRect();
        const sunAnchor = container.querySelector('#sun-origin-point');
        const sunRimEdge = container.querySelector('#sun-rim-edge-point');
        const spearAnchor = container.querySelector('#spear-contact-point');

        if (!sunAnchor || !spearAnchor) return;

        const sunRect = sunAnchor.getBoundingClientRect();
        const spearRect = spearAnchor.getBoundingClientRect();

        const sunX = sunRect.left - containerRect.left + sunRect.width / 2;
        const sunY = sunRect.top - containerRect.top + sunRect.height / 2;
        const spearX = spearRect.left - containerRect.left + spearRect.width / 2;
        const spearY = spearRect.top - containerRect.top + spearRect.height / 2;

        const impactRadius = Math.hypot(spearX - sunX, spearY - sunY);

        let startRadius = 64;
        if (sunRimEdge) {
          const rimRect = sunRimEdge.getBoundingClientRect();
          const rimX = rimRect.left - containerRect.left + rimRect.width / 2;
          const rimY = rimRect.top - containerRect.top + rimRect.height / 2;
          startRadius = Math.max(28, Math.hypot(rimX - sunX, rimY - sunY));
        }

        setMetrics({
          width: containerRect.width,
          height: containerRect.height,
          sunX,
          sunY,
          spearX,
          spearY,
          impactRadius,
          startRadius,
        });
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  // 3. Seamless 700ms GSAP cross-fade of Dawn/Dusk tokens without interrupting active waves
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const themeKey = [
      isDark,
      settings.silhouetteColor,
      settings.shimmerColor,
      settings.shimmerHighlight,
      settings.baseOpacity,
      settings.firstRayColor,
      settings.secondaryRayColor,
      settings.firstRayOpacity,
      settings.secondaryRayOpacity,
    ].join('|');

    const isInitialSync = prevThemeKeyRef.current === null;
    const isThemeChange = prevThemeKeyRef.current !== themeKey;
    prevThemeKeyRef.current = themeKey;

    const duration =
      isInitialSync || !isThemeChange || reducedMotion ? 0 : transitionDurationMs / 1000;
    const ease = 'power2.inOut';

    const sunArcsTheme = container.querySelector('#sun-arcs-theme');
    const sunRimExhale = container.querySelector('#sun-rim-exhale');
    const athenaFigure = container.querySelector('#athena-figure');
    const athenaSpear = container.querySelector('#athena-spear');
    const baseRipple = container.querySelector('#spear-base-ripple');

    const staticStrokeTargets = [sunArcsTheme, athenaFigure].filter(Boolean);
    if (athenaSpear && !isSpearBusyRef.current) {
      staticStrokeTargets.push(athenaSpear);
    }

    if (staticStrokeTargets.length) {
      gsap.to(staticStrokeTargets, {
        stroke: settings.silhouetteColor,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (sunArcsTheme) {
      gsap.to(sunArcsTheme, {
        opacity: settings.baseOpacity,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (sunRimExhale) {
      gsap.to(sunRimExhale, {
        stroke: settings.firstRayColor,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (baseRipple) {
      gsap.to(baseRipple, {
        stroke: settings.shimmerColor,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (athenaWrapperRef.current) {
      gsap.to(athenaWrapperRef.current, {
        opacity: Math.min(1, settings.baseOpacity + 0.04),
        duration,
        ease,
        overwrite: 'auto',
      });
    }

    const primaryRays = container.querySelector('#sun-primary-rays');
    const secondaryRays = container.querySelector('#sun-secondary-rays');
    const rayGuides = container.querySelectorAll('.sun-ray-guide');

    if (primaryRays) {
      gsap.to(primaryRays, {
        fill: settings.firstRayColor,
        opacity: settings.firstRayOpacity,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (secondaryRays) {
      gsap.to(secondaryRays, {
        fill: settings.secondaryRayColor,
        opacity: settings.secondaryRayOpacity,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (rayGuides.length) {
      gsap.to(rayGuides, {
        stroke: settings.secondaryRayColor,
        duration,
        ease,
        overwrite: 'auto',
      });
    }

    // Shared gradient stops, halo glow, & layer opacity for all 7-tier waves
    const stop0 = container.querySelector('#ochre-stop-0');
    const stop55 = container.querySelector('#ochre-stop-55');
    const stop100 = container.querySelector('#ochre-stop-100');
    const blurNode = container.querySelector('#ochre-blur-node');
    const glowCircles = container.querySelectorAll('.ochre-wave-glow');
    const poeticWaveLayer = container.querySelector('#poetic-waves-theme-layer');

    if (stop0 && stop100) {
      gsap.to([stop0, stop100], {
        stopColor: settings.shimmerHighlight,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (stop55) {
      gsap.to(stop55, {
        stopColor: settings.shimmerColor,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (glowCircles.length) {
      gsap.to(glowCircles, {
        stroke: settings.shimmerColor,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (blurNode) {
      gsap.to(blurNode, {
        attr: { stdDeviation: isDark ? 3.4 : 2.6 },
        duration,
        ease,
        overwrite: 'auto',
      });
    }
    if (poeticWaveLayer) {
      gsap.to(poeticWaveLayer, {
        opacity: isDark ? 1 : 0.88,
        duration,
        ease,
        overwrite: 'auto',
      });
    }
  }, [
    isDark,
    metrics,
    reducedMotion,
    transitionDurationMs,
    settings.baseOpacity,
    settings.firstRayColor,
    settings.firstRayOpacity,
    settings.secondaryRayColor,
    settings.secondaryRayOpacity,
    settings.shimmerColor,
    settings.shimmerHighlight,
    settings.silhouetteColor,
  ]);

  // 4. Slow radial drift & phrase cycling for the top-left Sun typographic rays
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const corpus = getRayFragments(settings.rayTextMode);
    const primaryTexts = Array.from(
      container.querySelectorAll<SVGTextElement>('.sun-ray-primary-item')
    );
    const secondaryTexts = Array.from(
      container.querySelectorAll<SVGTextElement>('.sun-ray-secondary-item')
    );

    if (reducedMotion) {
      primaryTexts.forEach((textEl, idx) => {
        const tp = textEl.querySelector<SVGTextPathElement>('.sun-ray-primary-text');
        gsap.set(textEl, { opacity: 1 });
        if (tp) {
          tp.textContent = corpus.primaryRayLines[idx % corpus.primaryRayLines.length];
          tp.setAttribute('startOffset', String(idx === 1 ? 112 : 100));
        }
      });
      secondaryTexts.forEach((textEl, idx) => {
        const tp = textEl.querySelector<SVGTextPathElement>('.sun-ray-secondary-text');
        gsap.set(textEl, { opacity: 1 });
        if (tp) {
          tp.textContent = corpus.secondaryRayWords[idx % corpus.secondaryRayWords.length];
          tp.setAttribute('startOffset', '100');
        }
      });
      return;
    }

    const baseDrift = Math.max(6, settings.rayDriftDuration);
    const localTimelines: gsap.core.Timeline[] = [];

    primaryTexts.forEach((textEl, idx) => {
      const tp = textEl.querySelector<SVGTextPathElement>('.sun-ray-primary-text');
      if (!tp) return;

      let phraseIdx = idx % corpus.primaryRayLines.length;
      tp.textContent = corpus.primaryRayLines[phraseIdx];

      const duration = baseDrift + (idx === 1 ? 0 : idx === 0 ? 1.8 : 2.6);
      const startOffset = idx === 1 ? 58 : 66;
      const endOffset = idx === 1 ? 255 : 225;

      const tl = gsap.timeline({
        repeat: -1,
        onRepeat: () => {
          phraseIdx = (phraseIdx + primaryTexts.length) % corpus.primaryRayLines.length;
          tp.textContent = corpus.primaryRayLines[phraseIdx];
        },
      });

      tl.fromTo(
        tp,
        { attr: { startOffset } },
        { attr: { startOffset: endOffset }, duration, ease: 'none' },
        0
      )
        .fromTo(
          textEl,
          { opacity: 0 },
          { opacity: 1, duration: duration * 0.22, ease: 'sine.out' },
          0
        )
        .to(
          textEl,
          { opacity: 0, duration: duration * 0.26, ease: 'sine.in' },
          duration * 0.74
        );

      tl.progress(idx === 1 ? 0.24 : idx === 0 ? 0.56 : 0.82);

      if (isTabHiddenRef.current) tl.pause();
      rayTimelinesRef.current.add(tl);
      localTimelines.push(tl);
    });

    secondaryTexts.forEach((textEl, idx) => {
      const tp = textEl.querySelector<SVGTextPathElement>('.sun-ray-secondary-text');
      if (!tp) return;

      let phraseIdx = idx % corpus.secondaryRayWords.length;
      tp.textContent = corpus.secondaryRayWords[phraseIdx];

      const duration = baseDrift * 1.18 + (idx % 2) * 2.2;
      const startOffset = 68;
      const endOffset = 205;

      const tl = gsap.timeline({
        repeat: -1,
        onRepeat: () => {
          phraseIdx = (phraseIdx + secondaryTexts.length) % corpus.secondaryRayWords.length;
          tp.textContent = corpus.secondaryRayWords[phraseIdx];
        },
      });

      tl.fromTo(
        tp,
        { attr: { startOffset } },
        { attr: { startOffset: endOffset }, duration, ease: 'none' },
        0
      )
        .fromTo(
          textEl,
          { opacity: 0 },
          { opacity: 1, duration: duration * 0.24, ease: 'sine.out' },
          0
        )
        .to(
          textEl,
          { opacity: 0, duration: duration * 0.28, ease: 'sine.in' },
          duration * 0.72
        );

      tl.progress((idx * 0.27 + 0.14) % 1);

      if (isTabHiddenRef.current) tl.pause();
      rayTimelinesRef.current.add(tl);
      localTimelines.push(tl);
    });

    return () => {
      localTimelines.forEach((tl) => {
        tl.kill();
        rayTimelinesRef.current.delete(tl);
      });
    };
  }, [reducedMotion, settings.rayDriftDuration, settings.rayTextMode]);

  const registerTimeline = useCallback((tl: gsap.core.Timeline) => {
    activeTimelinesRef.current.add(tl);
    tl.eventCallback('onComplete', () => {
      activeTimelinesRef.current.delete(tl);
    });
    return tl;
  }, []);

  // 5. Athena's spear lift-and-thud choreography (with mid-motion glint guard)
  const handleSpearContact = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const cfg = settingsRef.current;
    const spearGroup = container.querySelector('#athena-spear');
    const baseRipple = container.querySelector('#spear-base-ripple');
    if (!spearGroup || !baseRipple) return;

    if (isSpearBusyRef.current) {
      const glintTl = gsap.timeline({
        onComplete: () => {
          activeTimelinesRef.current.delete(glintTl);
          gsap.to(spearGroup, {
            stroke: settingsRef.current.silhouetteColor,
            duration: 0.25,
            overwrite: 'auto',
          });
        },
      });
      activeTimelinesRef.current.add(glintTl);
      glintTl
        .to(spearGroup, {
          stroke: cfg.shimmerHighlight,
          duration: 0.16,
          ease: 'power1.out',
          overwrite: 'auto',
        })
        .to(spearGroup, {
          stroke: cfg.silhouetteColor,
          duration: 0.35,
          ease: 'sine.inOut',
        });
      return;
    }

    isSpearBusyRef.current = true;

    const liftDuration = 0.48;
    const apexHold = 0.14;
    const thudDuration = 0.19;
    const thudStart = liftDuration + apexHold;
    const groundContactTime = thudStart + thudDuration;

    const spearTl = gsap.timeline({
      onComplete: () => {
        isSpearBusyRef.current = false;
        activeTimelinesRef.current.delete(spearTl);
        gsap.to(spearGroup, {
          stroke: settingsRef.current.silhouetteColor,
          duration: 0.25,
          overwrite: 'auto',
        });
      },
    });

    activeTimelinesRef.current.add(spearTl);

    spearTl
      .to(spearGroup, { stroke: cfg.shimmerHighlight, duration: 0.2, ease: 'power1.out' }, 0)
      .to(spearGroup, { y: -cfg.spearLiftPx, duration: liftDuration, ease: 'power2.out' }, 0)
      .to(spearGroup, { stroke: cfg.silhouetteColor, duration: 0.48, ease: 'sine.inOut' }, 0.3)
      .to(spearGroup, { y: 0, duration: thudDuration, ease: 'power4.in' }, thudStart)
      .to(spearGroup, { y: -1.2, duration: 0.06, ease: 'power1.out' }, groundContactTime)
      .to(spearGroup, { y: 0, duration: 0.08, ease: 'power2.in' }, groundContactTime + 0.06)
      .fromTo(
        baseRipple,
        { transformOrigin: '50% 50%', scaleX: 0.2, scaleY: 0.5, opacity: 0.48 },
        {
          scaleX: 2.35,
          scaleY: 1.35,
          opacity: 0,
          duration: 0.72,
          ease: 'power2.out',
        },
        groundContactTime
      );
  }, []);

  // 6. Universal 4-tier incrementally expanding shimmer emitter
  const emitWave = useCallback(
    (source: 'ambient' | 'interactive') => {
      const currentMetrics = metricsRef.current;
      const container = containerRef.current;
      if (!currentMetrics || !container || reducedMotionRef.current || isTabHiddenRef.current) {
        return;
      }

      const cfg = settingsRef.current;
      const mode = languageModeRef.current;
      const slotIndex = nextSlotIndexRef.current % WAVE_POOL_SIZE;
      nextSlotIndexRef.current += 1;

      const slot = wavePoolRefs.current[slotIndex];
      if (
        !slot?.arcPath ||
        !slot?.arcGrad ||
        !slot?.stopInnerLeft ||
        !slot?.stopInnerRight ||
        !slot?.text ||
        !slot?.glow ||
        !slot?.t1 ||
        !slot?.t2L ||
        !slot?.t2R ||
        !slot?.t3L ||
        !slot?.t3R ||
        !slot?.t4L ||
        !slot?.t4R
      ) {
        return;
      }

      // Advance passage index for the currently selected category
      const customList =
        cfg.customProgressivePassages && cfg.customProgressivePassages.length > 0
          ? cfg.customProgressivePassages
          : undefined;
      const totalPassages = customList
        ? customList.length
        : getProgressivePassages(mode).length;
      const nextIdx = getNextPassageIndex(
        passageIndicesRef.current[mode],
        totalPassages,
        cfg.verseCycleMode
      );
      passageIndicesRef.current[mode] = nextIdx;

      const passage = getProgressivePassage(mode, nextIdx, customList);
      const isCompactViewport = currentMetrics.width < 640;

      // Populate all 7 symmetric <tspan> nodes once upfront (zero horizontal jitter on reveal)
      slot.t4L.textContent = isCompactViewport ? '' : `${passage.tier4Left}  ·  `;
      slot.t3L.textContent = `${passage.tier3Left}  ·  `;
      slot.t2L.textContent = `${passage.tier2Left}  ·  `;
      slot.t1.textContent = passage.tier1Core;
      slot.t2R.textContent = `  ·  ${passage.tier2Right}`;
      slot.t3R.textContent = `  ·  ${passage.tier3Right}`;
      slot.t4R.textContent = isCompactViewport ? '' : `  ·  ${passage.tier4Right}`;

      // Reset all tier opacities to 0 before launching
      [slot.t4L, slot.t3L, slot.t2L, slot.t1, slot.t2R, slot.t3R, slot.t4R].forEach((node) => {
        node.setAttribute('fill-opacity', '0');
      });

      const { impactRadius, startRadius, sunX, sunY } = currentMetrics;
      const endRadius = impactRadius * 1.15;
      const hitRadius = impactRadius * 0.96;

      // Exact analytical inversion of GSAP power1.out easing so spear reacts on exact touch
      const normalizedHit = Math.min(
        0.99,
        Math.max(0.05, (hitRadius - startRadius) / Math.max(1, endRadius - startRadius))
      );
      const power1HitProgress = 1 - Math.sqrt(1 - normalizedHit);

      const duration = source === 'interactive' ? cfg.waveDuration * 0.84 : cfg.waveDuration;
      const peakTextOpacity = source === 'interactive' ? 0.6 : 0.52;
      const peakGlowOpacity = source === 'interactive' ? 0.24 : 0.18;
      const waveStartTime = source === 'interactive' ? 0.08 : 0.3;
      const impactTime = waveStartTime + power1HitProgress * duration;

      const sunGeometry = container.querySelector('#sun-geometry');
      const sunRimExhale = container.querySelector('#sun-rim-exhale');
      const primaryRayPulse = container.querySelector('#sun-primary-rays-pulse');

      gsap.killTweensOf([slot.text, slot.glow], 'opacity,attr');
      const initialArc = buildWaveArcGeometry(sunX, sunY, startRadius);
      slot.arcPath.setAttribute('d', initialArc.d);
      slot.arcGrad.setAttribute('x1', String(initialArc.x1));
      slot.arcGrad.setAttribute('y1', String(initialArc.y1));
      slot.arcGrad.setAttribute('x2', String(initialArc.x2));
      slot.arcGrad.setAttribute('y2', String(initialArc.y2));
      slot.stopInnerLeft.setAttribute('offset', '34%');
      slot.stopInnerRight.setAttribute('offset', '66%');

      const radiusProxy = { r: startRadius };
      const { arcPath, arcGrad, stopInnerLeft, stopInnerRight, t1, t2L, t2R, t3L, t3R, t4L, t4R } =
        slot;

      const waveTl = gsap.timeline();
      registerTimeline(waveTl);

      // Sun rim exhale + subtle swell in the lighter first large ray
      if (sunGeometry) {
        waveTl
          .to(
            sunGeometry,
            {
              transformOrigin: '24px 24px',
              scale: source === 'interactive' ? 1.035 : 1.025,
              duration: 0.65,
              ease: 'sine.out',
              overwrite: 'auto',
            },
            0
          )
          .to(
            sunGeometry,
            { scale: 1, duration: 0.95, ease: 'sine.inOut', overwrite: 'auto' },
            0.65
          );
      }

      if (sunRimExhale) {
        waveTl
          .to(
            sunRimExhale,
            {
              opacity: source === 'interactive' ? 0.68 : 0.5,
              duration: 0.55,
              ease: 'sine.out',
              overwrite: 'auto',
            },
            0
          )
          .to(
            sunRimExhale,
            { opacity: 0, duration: 1.05, ease: 'sine.inOut', overwrite: 'auto' },
            0.55
          );
      }

      if (primaryRayPulse) {
        waveTl
          .to(
            primaryRayPulse,
            { opacity: 1, duration: 0.75, ease: 'sine.inOut', overwrite: 'auto' },
            0.05
          )
          .to(
            primaryRayPulse,
            { opacity: 0.82, duration: 1.35, ease: 'sine.inOut', overwrite: 'auto' },
            0.8
          );
      }

      // Whisper-soft reddish ochre aura gliding behind the expanding word tiers
      waveTl
        .fromTo(
          slot.glow,
          { attr: { r: startRadius }, opacity: 0 },
          { attr: { r: endRadius }, duration, ease: 'power1.out' },
          waveStartTime
        )
        .to(slot.glow, { opacity: peakGlowOpacity, duration: 0.65, ease: 'sine.out' }, waveStartTime)
        .to(
          slot.glow,
          { opacity: 0, duration: duration * 0.36, ease: 'sine.in' },
          waveStartTime + duration * 0.64
        );

      // Incremental word sequence reveal + widening aperture mask
      waveTl
        .to(
          radiusProxy,
          {
            r: endRadius,
            duration,
            ease: 'power1.out',
            onUpdate: () => {
              const arc = buildWaveArcGeometry(sunX, sunY, radiusProxy.r);
              arcPath.setAttribute('d', arc.d);
              arcGrad.setAttribute('x1', String(arc.x1));
              arcGrad.setAttribute('y1', String(arc.y1));
              arcGrad.setAttribute('x2', String(arc.x2));
              arcGrad.setAttribute('y2', String(arc.y2));

              const { u } = computeArcCapacity(radiusProxy.r, startRadius, impactRadius);
              const outerScale = settingsRef.current.outerTierOpacityScale;

              // Staggered outward reveal of Tiers 1 -> 2 -> 3 -> 4
              const op1 = smoothstep(0.0, 0.12, u);
              const op2 = smoothstep(0.18, 0.36, u) * outerScale;
              const op3 = smoothstep(0.42, 0.62, u) * outerScale;
              const op4 = isCompactViewport ? 0 : smoothstep(0.66, 0.86, u) * outerScale;

              t1.setAttribute('fill-opacity', op1.toFixed(3));
              t2L.setAttribute('fill-opacity', op2.toFixed(3));
              t2R.setAttribute('fill-opacity', op2.toFixed(3));
              t3L.setAttribute('fill-opacity', op3.toFixed(3));
              t3R.setAttribute('fill-opacity', op3.toFixed(3));
              t4L.setAttribute('fill-opacity', op4.toFixed(3));
              t4R.setAttribute('fill-opacity', op4.toFixed(3));

              // Smoothly widen feather aperture from 34%–66% (near Sun) to 10%–90% (at Spear)
              const innerLeftPct = +(34 - 24 * u).toFixed(1);
              const innerRightPct = +(100 - innerLeftPct).toFixed(1);
              stopInnerLeft.setAttribute('offset', `${innerLeftPct}%`);
              stopInnerRight.setAttribute('offset', `${innerRightPct}%`);
            },
          },
          waveStartTime
        )
        .fromTo(
          slot.text,
          { opacity: 0 },
          { opacity: peakTextOpacity, duration: 0.6, ease: 'sine.out' },
          waveStartTime + 0.05
        )
        .to(
          slot.text,
          { opacity: 0, duration: duration * 0.28, ease: 'sine.in' },
          waveStartTime + duration * 0.72
        )
        .call(() => handleSpearContact(), [], impactTime);
    },
    [handleSpearContact, registerTimeline]
  );

  const triggerManualShimmer = useCallback(
    (options?: { bypassCooldown?: boolean }) => {
      const now = performance.now();
      if (
        !options?.bypassCooldown &&
        now - lastManualTriggerRef.current < settingsRef.current.triggerCooldownMs
      ) {
        return;
      }
      lastManualTriggerRef.current = now;
      emitWave('interactive');
    },
    [emitWave]
  );

  useImperativeHandle(
    ref,
    () => ({
      triggerShimmer: triggerManualShimmer,
    }),
    [triggerManualShimmer]
  );

  // 7. Continuous ambient scheduler & unified tab visibility pause/resume
  useEffect(() => {
    if (!metrics || reducedMotion || !containerRef.current) return;

    const container = containerRef.current;
    const spearGroup = container.querySelector('#athena-spear');
    const baseRipple = container.querySelector('#spear-base-ripple');

    if (spearGroup) gsap.set(spearGroup, { y: 0 });
    if (baseRipple) gsap.set(baseRipple, { opacity: 0, scaleX: 0.2, scaleY: 0.5 });

    const ambientCycleDuration = settings.waveDuration + 1.55 + settings.restDelay;

    const scheduler = gsap.timeline({ repeat: -1 });
    scheduler
      .call(() => emitWave('ambient'), [], 0)
      .to({}, { duration: ambientCycleDuration });

    activeTimelinesRef.current.add(scheduler);

    const handleVisibilityChange = () => {
      const hidden = document.visibilityState === 'hidden';
      isTabHiddenRef.current = hidden;

      const toggleSet = (set: Set<gsap.core.Timeline>) => {
        set.forEach((tl) => {
          if (hidden) tl.pause();
          else tl.resume();
        });
      };

      toggleSet(activeTimelinesRef.current);
      toggleSet(rayTimelinesRef.current);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      activeTimelinesRef.current.forEach((tl) => tl.kill());
      activeTimelinesRef.current.clear();
      isSpearBusyRef.current = false;
    };
  }, [metrics, reducedMotion, emitWave, settings.restDelay, settings.waveDuration]);

  // 8. Unified touch/click (pointerdown) & scroll triggers
  useEffect(() => {
    if (reducedMotion || !metrics) return;

    lastScrollYRef.current = window.scrollY;

    const handlePointerDown = (e: PointerEvent) => {
      const cfg = settingsRef.current;
      if (!cfg.enableTouchTrigger) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (
          cfg.ignoreInteractiveTargets &&
          target.closest('a, button, [role="button"], label')
        ) {
          return;
        }
      }

      triggerManualShimmer();
    };

    const handleScroll = () => {
      const cfg = settingsRef.current;
      if (!cfg.enableScrollTrigger) return;

      const currentY = window.scrollY;
      if (Math.abs(currentY - lastScrollYRef.current) >= cfg.scrollStepPx) {
        lastScrollYRef.current = currentY;
        triggerManualShimmer();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [metrics, reducedMotion, triggerManualShimmer]);

  const initial = initialTokensRef.current;

  const isCompactViewport = (metrics?.width ?? 1024) < 640;
  const responsiveFontSize = metrics
    ? +Math.min(
        settings.poeticWaveFontSize,
        Math.max(7.2, settings.poeticWaveFontSize * (metrics.width / 1024))
      ).toFixed(2)
    : settings.poeticWaveFontSize;
  const responsiveLetterSpacing = isCompactViewport ? '0.15em' : '0.2em';

  const edgeFadeFar = metrics
    ? Math.min(settings.poeticWaveEdgeFadePx, metrics.width * 0.16, metrics.height * 0.16)
    : 72;
  const edgeFadeNear = edgeFadeFar * 0.72;

  const initialArc = metrics
    ? buildWaveArcGeometry(metrics.sunX, metrics.sunY, metrics.startRadius)
    : null;

  const staticReducedArc =
    metrics && reducedMotion && settings.reducedMotionStaticVerse
      ? buildWaveArcGeometry(metrics.sunX, metrics.sunY, metrics.impactRadius * 0.56)
      : null;

  const staticReducedText = staticReducedArc
    ? formatStaticMidPassage(
        getProgressivePassage(activeLanguageMode, 0, settings.customProgressivePassages)
      )
    : '';

  const shouldRenderWaveSvg = Boolean(
    metrics && (!reducedMotion || settings.reducedMotionStaticVerse)
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      {/* Top-Left Outlined Sun + Slow Classical Typographic Rays */}
      <div className="absolute top-0 left-0 w-[340px] sm:w-[440px] md:w-[540px] lg:w-[620px]">
        <SunSilhouette
          className="h-auto w-full"
          strokeColor={initial.silhouetteColor}
          baseOpacity={initial.baseOpacity}
          firstRayColor={initial.firstRayColor}
          secondaryRayColor={initial.secondaryRayColor}
          firstRayOpacity={initial.firstRayOpacity}
          secondaryRayOpacity={initial.secondaryRayOpacity}
          rayTextMode={settings.rayTextMode}
          isDark={isDark}
        />
      </div>

      {/* Pooled Full-Viewport Incrementally Expanding Poetic Shimmer Waves */}
      {shouldRenderWaveSvg && metrics && (
        <svg
          width={metrics.width}
          height={metrics.height}
          viewBox={`0 0 ${metrics.width} ${metrics.height}`}
          fill="none"
          className={`absolute inset-0 h-full w-full ${
            isDark ? 'mix-blend-screen' : 'mix-blend-normal'
          }`}
        >
          <defs>
            {/* Shared light reddish ochre gradient cross-faded smoothly over 700ms */}
            <linearGradient
              id="ochre-shimmer-gradient"
              gradientUnits="userSpaceOnUse"
              x1={metrics.sunX}
              y1={metrics.sunY}
              x2={metrics.spearX}
              y2={metrics.spearY}
            >
              <stop
                id="ochre-stop-0"
                offset="0%"
                stopColor={initial.shimmerHighlight}
                stopOpacity="0.45"
              />
              <stop
                id="ochre-stop-55"
                offset="55%"
                stopColor={initial.shimmerColor}
                stopOpacity="1"
              />
              <stop
                id="ochre-stop-100"
                offset="100%"
                stopColor={initial.shimmerHighlight}
                stopOpacity="0.92"
              />
            </linearGradient>

            <filter id="ochre-shimmer-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur id="ochre-blur-node" stdDeviation={initial.blurStdDev} />
            </filter>

            {/* Shared four-sided viewport edge feather mask */}
            <linearGradient id="poetic-edge-top" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#000000" stopOpacity="1" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="poetic-edge-bottom" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#000000" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="poetic-edge-left" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000000" stopOpacity="1" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="poetic-edge-right" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000000" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="1" />
            </linearGradient>

            <mask
              id="poetic-viewport-edge-mask"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={metrics.width}
              height={metrics.height}
            >
              <rect x="0" y="0" width={metrics.width} height={metrics.height} fill="#FFFFFF" />
              <rect
                x="0"
                y="0"
                width={metrics.width}
                height={edgeFadeNear}
                fill="url(#poetic-edge-top)"
              />
              <rect
                x="0"
                y={metrics.height - edgeFadeFar}
                width={metrics.width}
                height={edgeFadeFar}
                fill="url(#poetic-edge-bottom)"
              />
              <rect
                x="0"
                y="0"
                width={edgeFadeNear}
                height={metrics.height}
                fill="url(#poetic-edge-left)"
              />
              <rect
                x={metrics.width - edgeFadeFar}
                y="0"
                width={edgeFadeFar}
                height={metrics.height}
                fill="url(#poetic-edge-right)"
              />
            </mask>

            {/* Per-slot dynamic arc paths & widening directional aperture masks */}
            {!reducedMotion &&
              initialArc &&
              Array.from({ length: WAVE_POOL_SIZE }).map((_, idx) => (
                <React.Fragment key={idx}>
                  <path
                    ref={(el) => {
                      wavePoolRefs.current[idx].arcPath = el;
                    }}
                    id={`poetic-arc-path-${idx}`}
                    d={initialArc.d}
                    fill="none"
                  />
                  <linearGradient
                    ref={(el) => {
                      wavePoolRefs.current[idx].arcGrad = el;
                    }}
                    id={`poetic-arc-grad-${idx}`}
                    gradientUnits="userSpaceOnUse"
                    x1={initialArc.x1}
                    y1={initialArc.y1}
                    x2={initialArc.x2}
                    y2={initialArc.y2}
                  >
                    <stop offset="0%" stopColor="#000000" />
                    <stop
                      ref={(el) => {
                        wavePoolRefs.current[idx].stopInnerLeft = el;
                      }}
                      offset="34%"
                      stopColor="#FFFFFF"
                    />
                    <stop
                      ref={(el) => {
                        wavePoolRefs.current[idx].stopInnerRight = el;
                      }}
                      offset="66%"
                      stopColor="#FFFFFF"
                    />
                    <stop offset="100%" stopColor="#000000" />
                  </linearGradient>
                  <mask
                    id={`poetic-arc-mask-${idx}`}
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width={metrics.width}
                    height={metrics.height}
                  >
                    <rect
                      x="0"
                      y="0"
                      width={metrics.width}
                      height={metrics.height}
                      fill={`url(#poetic-arc-grad-${idx})`}
                    />
                  </mask>
                </React.Fragment>
              ))}

            {/* Calm static arc for prefers-reduced-motion */}
            {staticReducedArc && (
              <>
                <path id="poetic-static-arc-path" d={staticReducedArc.d} fill="none" />
                <linearGradient
                  id="poetic-static-arc-grad"
                  gradientUnits="userSpaceOnUse"
                  x1={staticReducedArc.x1}
                  y1={staticReducedArc.y1}
                  x2={staticReducedArc.x2}
                  y2={staticReducedArc.y2}
                >
                  <stop offset="0%" stopColor="#000000" />
                  <stop offset="18%" stopColor="#FFFFFF" />
                  <stop offset="82%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#000000" />
                </linearGradient>
                <mask
                  id="poetic-static-arc-mask"
                  maskUnits="userSpaceOnUse"
                  x="0"
                  y="0"
                  width={metrics.width}
                  height={metrics.height}
                >
                  <rect
                    x="0"
                    y="0"
                    width={metrics.width}
                    height={metrics.height}
                    fill="url(#poetic-static-arc-grad)"
                  />
                </mask>
              </>
            )}
          </defs>

          {/* Subtle reddish ochre aura circles riding behind active poetry arcs */}
          {!reducedMotion &&
            Array.from({ length: WAVE_POOL_SIZE }).map((_, idx) => (
              <circle
                key={`glow-${idx}`}
                ref={(el) => {
                  wavePoolRefs.current[idx].glow = el;
                }}
                className="ochre-wave-glow"
                cx={metrics.sunX}
                cy={metrics.sunY}
                r={metrics.startRadius}
                stroke={initial.shimmerColor}
                strokeWidth="2.8"
                filter="url(#ochre-shimmer-glow)"
                opacity="0"
              />
            ))}

          {/* Theme-synced 7-tier progressive poetry layer */}
          <g id="poetic-waves-theme-layer" opacity={isDark ? 1 : 0.88}>
            <g mask="url(#poetic-viewport-edge-mask)">
              {!reducedMotion &&
                Array.from({ length: WAVE_POOL_SIZE }).map((_, idx) => (
                  <text
                    key={`verse-${idx}`}
                    ref={(el) => {
                      wavePoolRefs.current[idx].text = el;
                    }}
                    mask={`url(#poetic-arc-mask-${idx})`}
                    fill="url(#ochre-shimmer-gradient)"
                    fontSize={responsiveFontSize}
                    opacity="0"
                    style={{
                      fontFamily: 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif',
                      fontWeight: 400,
                      letterSpacing: responsiveLetterSpacing,
                    }}
                  >
                    <textPath
                      href={`#poetic-arc-path-${idx}`}
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t4L = el;
                        }}
                        className="tier-4-left"
                        fillOpacity="0"
                      />
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t3L = el;
                        }}
                        className="tier-3-left"
                        fillOpacity="0"
                      />
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t2L = el;
                        }}
                        className="tier-2-left"
                        fillOpacity="0"
                      />
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t1 = el;
                        }}
                        className="tier-1-core"
                        fontWeight="500"
                        fillOpacity="0"
                      />
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t2R = el;
                        }}
                        className="tier-2-right"
                        fillOpacity="0"
                      />
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t3R = el;
                        }}
                        className="tier-3-right"
                        fillOpacity="0"
                      />
                      <tspan
                        ref={(el) => {
                          wavePoolRefs.current[idx].t4R = el;
                        }}
                        className="tier-4-right"
                        fillOpacity="0"
                      />
                    </textPath>
                  </text>
                ))}

              {staticReducedArc && (
                <text
                  mask="url(#poetic-static-arc-mask)"
                  fill="url(#ochre-shimmer-gradient)"
                  fontSize={responsiveFontSize}
                  opacity="0.34"
                  style={{
                    fontFamily: 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif',
                    fontWeight: 400,
                    letterSpacing: responsiveLetterSpacing,
                  }}
                >
                  <textPath
                    href="#poetic-static-arc-path"
                    startOffset="50%"
                    textAnchor="middle"
                  >
                    {staticReducedText}
                  </textPath>
                </text>
              )}
            </g>
          </g>
        </svg>
      )}

      {/* Bottom-Right Outlined Athena Silhouette */}
      <div
        ref={athenaWrapperRef}
        className="absolute right-2 bottom-0 w-44 sm:right-6 sm:w-56 md:right-10 md:w-64 lg:right-14 lg:w-72"
        style={{ opacity: Math.min(1, initial.baseOpacity + 0.04) }}
      >
        <AthenaSilhouette
          className="h-auto w-full"
          strokeColor={initial.silhouetteColor}
          shimmerColor={initial.shimmerColor}
          opacity={1}
        />
      </div>
    </div>
  );
});

AthenaSunAmbientCanvas.displayName = 'AthenaSunAmbientCanvas';

export default AthenaSunAmbientCanvas;
