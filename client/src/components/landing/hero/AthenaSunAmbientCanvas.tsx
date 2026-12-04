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

const WAVE_POOL_SIZE = 4;

interface WaveArcGeometry {
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Builds a bottom-left -> top-right circular arc centered on the sun
 * and returns its chord endpoints for dynamic directional fade masking.
 */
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

export type AmbientTheme = 'light' | 'dark' | 'system';

export interface AmbientAnimationConfig {
  shimmerColor: string;
  shimmerHighlight: string;
  shimmerEchoColor: string;
  silhouetteColor: string;
  baseOpacity: number;
  /** Typographic ray language corpus */
  rayTextMode: RayTextMode;
  /** Lighter reddish ochre tint for the first large diagonal ray */
  firstRayColor: string;
  /** Subtle reddish ochre tint for flanking secondary rays */
  secondaryRayColor: string;
  firstRayOpacity: number;
  secondaryRayOpacity: number;
  /** Seconds for one slow radial text drift pass */
  rayDriftDuration: number;
  /** Seconds for shimmer wave travel across the page */
  waveDuration: number;
  /** Verse rendered along the opening shimmer wave only */
  firstWavePoemText: string;
  /** Small classical font size in px for the opening poetic wave */
  firstWaveFontSize: number;
  /** Slight slowdown multiplier on the opening wave so the verse is unhurried */
  firstWaveSlowdown: number;
  /** Pixel distance from viewport edges where the poetic wave fades to 0 */
  firstWaveEdgeFadePx: number;
  /** Percentage of each arc tip feathered by the directional arc-end mask (4–40) */
  firstWaveArcFeatherPct: number;
  spearLiftPx: number;
  restDelay: number;
  enableClickTrigger: boolean;
  enableScrollTrigger: boolean;
  scrollStepPx: number;
  triggerCooldownMs: number;
  ignoreInteractiveTargets: boolean;
}

export const LIGHT_ANIMATION_CONFIG: AmbientAnimationConfig = {
  shimmerColor: '#C96A4B',       // Light reddish ochre core
  shimmerHighlight: '#E29275',   // Soft sunlit highlight
  shimmerEchoColor: '#B85E42',   // Subtle trailing wave echo
  silhouetteColor: '#B86B52',    // Unified minimalist stroke
  baseOpacity: 0.22,
  rayTextMode: 'latin',
  firstRayColor: '#DE967D',      // Lighter reddish ochre first large ray
  secondaryRayColor: '#C96A4B',
  firstRayOpacity: 0.26,
  secondaryRayOpacity: 0.15,
  rayDriftDuration: 13,          // Unhurried classical drift
  waveDuration: 5.2,             // Slower contemplative shimmer travel
  firstWavePoemText:
    'HOLD INFINITY IN A GRAIN OF LIGHT  ·  TRACE HEAVEN IN THE QUIET BLOOM  ·  WATCH RADIANCE DRIFT ACROSS THE HOUR  ·  AND WAKE THE STEADY SPEAR',
  firstWaveFontSize: 8.2,
  firstWaveSlowdown: 1.25,
  firstWaveEdgeFadePx: 88,
  firstWaveArcFeatherPct: 18,
  spearLiftPx: 16,
  restDelay: 1.8,
  enableClickTrigger: true,
  enableScrollTrigger: true,
  scrollStepPx: 420,
  triggerCooldownMs: 900,
  ignoreInteractiveTargets: false,
};

export const DARK_ANIMATION_CONFIG: AmbientAnimationConfig = {
  ...LIGHT_ANIMATION_CONFIG,
  shimmerColor: '#DE7E5D',       // Luminous light reddish ochre
  shimmerHighlight: '#F3B39B',   // Warm sunlit spear glint
  shimmerEchoColor: '#B55D41',   // Deep ember trailing echo
  silhouetteColor: '#D88A6E',    // Lifted warm clay hairline
  baseOpacity: 0.28,
  firstRayColor: '#F2BCAA',      // Soft pale ochre for first large ray in dusk
  secondaryRayColor: '#DE7E5D',
  firstRayOpacity: 0.3,
  secondaryRayOpacity: 0.18,
};

export const DEFAULT_ANIMATION_CONFIG = LIGHT_ANIMATION_CONFIG;

export interface AthenaSunAmbientHandle {
  triggerShimmer: () => void;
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

interface WaveSlotRefs {
  glow: SVGCircleElement | null;
  primary: SVGCircleElement | null;
  echo: SVGCircleElement | null;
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

  // Resolve explicit theme or sync with OS / Tailwind .dark class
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

  // Capture initial SVG tokens so React re-renders never snap mid-cross-fade
  const initialTokensRef = useRef({
    silhouetteColor: settings.silhouetteColor,
    shimmerColor: settings.shimmerColor,
    shimmerHighlight: settings.shimmerHighlight,
    shimmerEchoColor: settings.shimmerEchoColor,
    baseOpacity: settings.baseOpacity,
    firstRayColor: settings.firstRayColor,
    secondaryRayColor: settings.secondaryRayColor,
    firstRayOpacity: settings.firstRayOpacity,
    secondaryRayOpacity: settings.secondaryRayOpacity,
    blurStdDev: isDark ? 3.4 : 2.6,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const athenaWrapperRef = useRef<HTMLDivElement>(null);
  const poeticArcPathRef = useRef<SVGPathElement>(null);
  const poeticArcGradRef = useRef<SVGLinearGradientElement>(null);
  const poeticTextRef = useRef<SVGTextElement>(null);
  const wavePoolRefs = useRef<WaveSlotRefs[]>(
    Array.from({ length: WAVE_POOL_SIZE }, () => ({
      glow: null,
      primary: null,
      echo: null,
    }))
  );

  const nextSlotIndexRef = useRef(0);
  const hasPlayedPoeticWaveRef = useRef(false);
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
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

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

  // 3. Seamless 700ms GSAP cross-fade of silhouettes, typographic rays, & active waves
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const themeKey = [
      isDark,
      settings.silhouetteColor,
      settings.shimmerColor,
      settings.shimmerHighlight,
      settings.shimmerEchoColor,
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

    // Sun rim & Athena silhouettes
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

    // Typographic rays (first large ray & secondary flanking rays)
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

    // Active shimmer wave gradient stops, glow blur, & echo strokes
    const stop0 = container.querySelector('#ochre-stop-0');
    const stop55 = container.querySelector('#ochre-stop-55');
    const stop100 = container.querySelector('#ochre-stop-100');
    const blurNode = container.querySelector('#ochre-blur-node');
    const glowCircles = container.querySelectorAll('.ochre-wave-glow');
    const echoCircles = container.querySelectorAll('.ochre-wave-echo');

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
    if (echoCircles.length) {
      gsap.to(echoCircles, {
        stroke: settings.shimmerEchoColor,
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
    settings.shimmerEchoColor,
    settings.shimmerHighlight,
    settings.silhouetteColor,
  ]);

  // 4. Slow radial drift & silent phrase cycling for Latin / Old English textPath rays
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

    // Static graceful placement when reduced motion is enabled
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

    // First large diagonal ray: leads slightly ahead, travels further, gentler cadence
    primaryTexts.forEach((textEl, idx) => {
      const tp = textEl.querySelector<SVGTextPathElement>('.sun-ray-primary-text');
      if (!tp) return;

      let phraseIdx = idx % corpus.primaryRayLines.length;
      tp.textContent = corpus.primaryRayLines[phraseIdx];

      // Center beam (idx 1) leads softly; outer flanks trail by a staggered offset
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

      // Start already gracefully mid-radiance so the page feels alive on first paint
      tl.progress(idx === 1 ? 0.24 : idx === 0 ? 0.56 : 0.82);

      if (isTabHiddenRef.current) tl.pause();
      rayTimelinesRef.current.add(tl);
      localTimelines.push(tl);
    });

    // Secondary flanking rays: slightly slower & shorter travel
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

  // 5. Spear lift-and-thud choreography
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

  // 6. Pooled wave emitter (gently breathes sun rim & first large ray without disturbing text drift)
  const emitWave = useCallback(
    (source: 'ambient' | 'interactive') => {
      const currentMetrics = metricsRef.current;
      const container = containerRef.current;
      if (!currentMetrics || !container || reducedMotionRef.current || isTabHiddenRef.current) {
        return;
      }

      const cfg = settingsRef.current;
      const slotIndex = nextSlotIndexRef.current % WAVE_POOL_SIZE;
      nextSlotIndexRef.current += 1;

      const slot = wavePoolRefs.current[slotIndex];
      if (!slot?.primary || !slot?.glow || !slot?.echo) return;

      const { impactRadius, startRadius } = currentMetrics;
      const endRadius = impactRadius * 1.15;
      const hitRadius = impactRadius * 0.96;

      // Exact analytical inversion of GSAP power1.out easing
      const normalizedHit = Math.min(
        0.99,
        Math.max(0.05, (hitRadius - startRadius) / Math.max(1, endRadius - startRadius))
      );
      const power1HitProgress = 1 - Math.sqrt(1 - normalizedHit);

      const isOpeningPoeticWave =
        source === 'ambient' &&
        !hasPlayedPoeticWaveRef.current &&
        Boolean(cfg.firstWavePoemText.trim()) &&
        Boolean(poeticArcPathRef.current) &&
        Boolean(poeticTextRef.current);

      const duration =
        source === 'interactive'
          ? cfg.waveDuration * 0.82
          : isOpeningPoeticWave
            ? cfg.waveDuration * cfg.firstWaveSlowdown
            : cfg.waveDuration;
      const peakPrimaryOpacity = source === 'interactive' ? 0.52 : 0.42;
      const peakGlowOpacity = source === 'interactive' ? 0.38 : 0.32;
      const waveStartTime = source === 'interactive' ? 0.08 : 0.32;
      const impactTime = waveStartTime + power1HitProgress * duration;

      const sunGeometry = container.querySelector('#sun-geometry');
      const sunRimExhale = container.querySelector('#sun-rim-exhale');
      const primaryRayPulse = container.querySelector('#sun-primary-rays-pulse');

      gsap.killTweensOf([slot.primary, slot.glow, slot.echo], 'attr,opacity');

      const waveTl = gsap.timeline();
      registerTimeline(waveTl);

      // Sun rim exhale + gentle brightness swell in the first large typographic ray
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
              opacity: source === 'interactive' ? 0.72 : 0.52,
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

      if (isOpeningPoeticWave && poeticArcPathRef.current && poeticTextRef.current) {
        const arcPathEl = poeticArcPathRef.current;
        const textEl = poeticTextRef.current;
        const radiusProxy = { r: startRadius };

        // Mark consumed 0.3s in so React Strict Mode dev remounts don't skip the opening wave
        waveTl.call(
          () => {
            hasPlayedPoeticWaveRef.current = true;
          },
          [],
          0.3
        );

        // Subtle reddish-ochre halo arc riding behind the small poetry
        waveTl
          .fromTo(
            slot.glow,
            { attr: { r: startRadius }, opacity: 0 },
            { attr: { r: endRadius }, duration, ease: 'power1.out' },
            waveStartTime
          )
          .to(slot.glow, { opacity: 0.24, duration: 0.7, ease: 'sine.out' }, waveStartTime)
          .to(
            slot.glow,
            { opacity: 0, duration: duration * 0.35, ease: 'sine.in' },
            waveStartTime + duration * 0.65
          );

        // Expanding curved text wave (same power1.out curve so Athena's spear triggers on exact touch)
        waveTl
          .to(
            radiusProxy,
            {
              r: endRadius,
              duration,
              ease: 'power1.out',
              onUpdate: () => {
                const geom = buildWaveArcGeometry(
                  currentMetrics.sunX,
                  currentMetrics.sunY,
                  radiusProxy.r
                );
                arcPathEl.setAttribute('d', geom.d);
                if (poeticArcGradRef.current) {
                  poeticArcGradRef.current.setAttribute('x1', String(geom.x1));
                  poeticArcGradRef.current.setAttribute('y1', String(geom.y1));
                  poeticArcGradRef.current.setAttribute('x2', String(geom.x2));
                  poeticArcGradRef.current.setAttribute('y2', String(geom.y2));
                }
              },
            },
            waveStartTime
          )
          .fromTo(
            textEl,
            { opacity: 0 },
            { opacity: isDarkRef.current ? 0.56 : 0.48, duration: 0.75, ease: 'sine.out' },
            waveStartTime + 0.1
          )
          .to(
            textEl,
            { opacity: 0, duration: duration * 0.34, ease: 'sine.in' },
            waveStartTime + duration * 0.66
          )
          .call(() => handleSpearContact(), [], impactTime);
      } else {
        // Existing standard reddish-ochre shimmer arc + glow + trailing echo
        waveTl
          .fromTo(
            [slot.primary, slot.glow],
            { attr: { r: startRadius } },
            { attr: { r: endRadius }, duration, ease: 'power1.out' },
            waveStartTime
          )
          .fromTo(
            slot.primary,
            { opacity: 0 },
            { opacity: peakPrimaryOpacity, duration: 0.6, ease: 'sine.out' },
            waveStartTime
          )
          .to(
            slot.primary,
            { opacity: 0, duration: duration * 0.34, ease: 'sine.in' },
            waveStartTime + duration * 0.66
          )
          .fromTo(
            slot.glow,
            { opacity: 0 },
            { opacity: peakGlowOpacity, duration: 0.65, ease: 'sine.out' },
            waveStartTime
          )
          .to(
            slot.glow,
            { opacity: 0, duration: duration * 0.36, ease: 'sine.in' },
            waveStartTime + duration * 0.64
          )
          .fromTo(
            slot.echo,
            { attr: { r: Math.max(16, startRadius - 14) } },
            { attr: { r: endRadius * 0.98 }, duration: duration * 1.05, ease: 'power1.out' },
            waveStartTime + 0.22
          )
          .fromTo(
            slot.echo,
            { opacity: 0 },
            { opacity: 0.22, duration: 0.65, ease: 'sine.out' },
            waveStartTime + 0.22
          )
          .to(
            slot.echo,
            { opacity: 0, duration: duration * 0.35, ease: 'sine.in' },
            waveStartTime + duration * 0.65
          )
          .call(() => handleSpearContact(), [], impactTime);
      }
    },
    [handleSpearContact, registerTimeline]
  );

  const triggerManualShimmer = useCallback(() => {
    const now = performance.now();
    if (now - lastManualTriggerRef.current < settingsRef.current.triggerCooldownMs) {
      return;
    }
    lastManualTriggerRef.current = now;
    emitWave('interactive');
  }, [emitWave]);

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

  // 8. Optional click & scroll triggers
  useEffect(() => {
    if (reducedMotion || !metrics) return;

    lastScrollYRef.current = window.scrollY;

    const handleClick = (e: MouseEvent) => {
      const cfg = settingsRef.current;
      if (!cfg.enableClickTrigger) return;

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

    window.addEventListener('click', handleClick, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [metrics, reducedMotion, triggerManualShimmer]);

  const initial = initialTokensRef.current;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      {/* Top-Left Outlined Sun + Slow Typographic Rays (wider container for 520x520 ray reach) */}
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

      {/* Pooled Full-Viewport Light Reddish Ochre Shimmer Waves */}
      {metrics && !reducedMotion && (() => {
        const initialArc = buildWaveArcGeometry(
          metrics.sunX,
          metrics.sunY,
          metrics.startRadius
        );
        const edgeFadeFar = Math.min(
          settings.firstWaveEdgeFadePx,
          metrics.width * 0.16,
          metrics.height * 0.16
        );
        // Slightly tighter feather along the top/left edges so text emerges swiftly from the sun
        const edgeFadeNear = edgeFadeFar * 0.72;
        const arcFeatherPct = Math.min(40, Math.max(4, settings.firstWaveArcFeatherPct));
        return (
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
                stopOpacity="0.9"
              />
            </linearGradient>

            <filter id="ochre-shimmer-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur id="ochre-blur-node" stdDeviation={initial.blurStdDev} />
            </filter>

            {initialArc && (
              <>
                <path
                  ref={poeticArcPathRef}
                  id="first-shimmer-arc-path"
                  d={initialArc.d}
                  fill="none"
                />

                {/* 1. Dynamic gradient tracking the two live ends of the expanding arc */}
                <linearGradient
                  ref={poeticArcGradRef}
                  id="poetic-arc-ends-grad"
                  gradientUnits="userSpaceOnUse"
                  x1={initialArc.x1}
                  y1={initialArc.y1}
                  x2={initialArc.x2}
                  y2={initialArc.y2}
                >
                  <stop offset="0%" stopColor="#000000" />
                  <stop offset={`${arcFeatherPct}%`} stopColor="#FFFFFF" />
                  <stop offset={`${100 - arcFeatherPct}%`} stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#000000" />
                </linearGradient>

                <mask
                  id="poetic-arc-ends-mask"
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
                    fill="url(#poetic-arc-ends-grad)"
                  />
                </mask>

                {/* 2. Four-sided viewport edge feather gradients (black-to-transparent over white) */}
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
                  {/* Full visibility in the interior */}
                  <rect x="0" y="0" width={metrics.width} height={metrics.height} fill="#FFFFFF" />
                  {/* Soft fade bands along all four viewport borders */}
                  <rect x="0" y="0" width={metrics.width} height={edgeFadeNear} fill="url(#poetic-edge-top)" />
                  <rect
                    x="0"
                    y={metrics.height - edgeFadeFar}
                    width={metrics.width}
                    height={edgeFadeFar}
                    fill="url(#poetic-edge-bottom)"
                  />
                  <rect x="0" y="0" width={edgeFadeNear} height={metrics.height} fill="url(#poetic-edge-left)" />
                  <rect
                    x={metrics.width - edgeFadeFar}
                    y="0"
                    width={edgeFadeFar}
                    height={metrics.height}
                    fill="url(#poetic-edge-right)"
                  />
                </mask>
              </>
            )}
          </defs>

          {/* Opening shimmer wave rendered as small curved poetry (plays once) */}
          <g mask="url(#poetic-viewport-edge-mask)">
            <text
              ref={poeticTextRef}
              mask="url(#poetic-arc-ends-mask)"
              fill="url(#ochre-shimmer-gradient)"
              fontSize={settings.firstWaveFontSize}
              opacity="0"
              className="pointer-events-none select-none"
              style={{
                fontFamily: 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif',
                fontWeight: 400,
                letterSpacing: '0.2em',
              }}
            >
              <textPath
                href="#first-shimmer-arc-path"
                startOffset="50%"
                textAnchor="middle"
              >
                {settings.firstWavePoemText}
              </textPath>
            </text>
          </g>

          {Array.from({ length: WAVE_POOL_SIZE }).map((_, idx) => (
            <g key={idx}>
              <circle
                ref={(el) => {
                  wavePoolRefs.current[idx].glow = el;
                }}
                className="ochre-wave-glow"
                cx={metrics.sunX}
                cy={metrics.sunY}
                r={metrics.startRadius}
                stroke={initial.shimmerColor}
                strokeWidth="3"
                filter="url(#ochre-shimmer-glow)"
                opacity="0"
              />
              <circle
                ref={(el) => {
                  wavePoolRefs.current[idx].primary = el;
                }}
                cx={metrics.sunX}
                cy={metrics.sunY}
                r={metrics.startRadius}
                stroke="url(#ochre-shimmer-gradient)"
                strokeWidth="1.25"
                opacity="0"
              />
              <circle
                ref={(el) => {
                  wavePoolRefs.current[idx].echo = el;
                }}
                className="ochre-wave-echo"
                cx={metrics.sunX}
                cy={metrics.sunY}
                r={metrics.startRadius}
                stroke={initial.shimmerEchoColor}
                strokeWidth="0.75"
                opacity="0"
              />
            </g>
          ))}
        </svg>
        );
      })()}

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
