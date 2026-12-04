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

const WAVE_POOL_SIZE = 4;

export interface AmbientAnimationConfig {
  shimmerColor: string;
  shimmerHighlight: string;
  shimmerEchoColor: string;
  silhouetteColor: string;
  baseOpacity: number;
  waveDuration: number;
  spearLiftPx: number;
  restDelay: number;
  /** Emit an extra shimmer wave when the user clicks the page */
  enableClickTrigger: boolean;
  /** Emit an extra shimmer wave after scrolling a set vertical distance */
  enableScrollTrigger: boolean;
  /** Minimum vertical pixels scrolled before triggering a scroll shimmer */
  scrollStepPx: number;
  /** Minimum milliseconds between manual click/scroll waves */
  triggerCooldownMs: number;
  /** Skip click triggers when clicking links, buttons, or form controls */
  ignoreInteractiveTargets: boolean;
}

export const DEFAULT_ANIMATION_CONFIG: AmbientAnimationConfig = {
  shimmerColor: '#C96A4B',       // Light reddish ochre core
  shimmerHighlight: '#E29275',   // Soft sunlit highlight
  shimmerEchoColor: '#B85E42',   // Subtle trailing wave echo
  silhouetteColor: '#B86B52',    // Unified minimalist stroke
  baseOpacity: 0.22,
  waveDuration: 3.4,
  spearLiftPx: 16,
  restDelay: 1.1,
  enableClickTrigger: true,
  enableScrollTrigger: true,
  scrollStepPx: 420,
  triggerCooldownMs: 900,
  ignoreInteractiveTargets: false,
};

export const LIGHT_ANIMATION_CONFIG: AmbientAnimationConfig = {
  ...DEFAULT_ANIMATION_CONFIG,
};

export const DARK_ANIMATION_CONFIG: AmbientAnimationConfig = {
  ...DEFAULT_ANIMATION_CONFIG,
  shimmerColor: '#DE7E5D',       // Luminous light reddish ochre
  shimmerHighlight: '#F3B39B',   // Warm sunlit spear glint
  shimmerEchoColor: '#B55D41',   // Deep ember trailing echo
  silhouetteColor: '#D88A6E',    // Lifted warm clay hairline
  baseOpacity: 0.28,             // Slightly higher so thin strokes stay crisp
};

export interface AthenaSunAmbientHandle {
  /** Manually summon a single reddish ochre shimmer wave */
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
  theme?: 'light' | 'dark' | 'system';
  config?: Partial<AmbientAnimationConfig>;
  className?: string;
}

export const AthenaSunAmbientCanvas = forwardRef<
  AthenaSunAmbientHandle,
  AthenaSunAmbientCanvasProps
>(({ theme = 'system', config, className = '' }, ref) => {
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

    // 'system': watch both Tailwind's .dark class and OS color scheme
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;

    const syncTheme = () => {
      const hasDarkClass = root.classList.contains('dark');
      const hasLightClass = root.classList.contains('light');
      if (hasDarkClass) setIsDark(true);
      else if (hasLightClass) setIsDark(false);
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

  const basePreset = isDark ? DARK_ANIMATION_CONFIG : LIGHT_ANIMATION_CONFIG;
  const settings: AmbientAnimationConfig = {
    ...basePreset,
    ...config,
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const sunWrapperRef = useRef<HTMLDivElement>(null);
  const wavePoolRefs = useRef<WaveSlotRefs[]>(
    Array.from({ length: WAVE_POOL_SIZE }, () => ({
      glow: null,
      primary: null,
      echo: null,
    }))
  );

  // Runtime refs for smooth concurrency without React re-renders
  const nextSlotIndexRef = useRef(0);
  const activeTimelinesRef = useRef<Set<gsap.core.Timeline>>(new Set());
  const isSpearBusyRef = useRef(false);
  const lastManualTriggerRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const isTabHiddenRef = useRef(false);

  const [metrics, setMetrics] = useState<GeometryMetrics | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  // Keep latest config/metrics accessible inside event handlers & callbacks
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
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

  // 2. Measure exact viewport positions of Sun origin & Athena's spear contact point
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;

    const measure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const containerRect = container.getBoundingClientRect();
        const sunAnchor = container.querySelector('#sun-origin-point');
        const spearAnchor = container.querySelector('#spear-contact-point');

        if (!sunAnchor || !spearAnchor) return;

        const sunRect = sunAnchor.getBoundingClientRect();
        const spearRect = spearAnchor.getBoundingClientRect();

        const sunX = sunRect.left - containerRect.left + sunRect.width / 2;
        const sunY = sunRect.top - containerRect.top + sunRect.height / 2;
        const spearX = spearRect.left - containerRect.left + spearRect.width / 2;
        const spearY = spearRect.top - containerRect.top + spearRect.height / 2;

        const impactRadius = Math.hypot(spearX - sunX, spearY - sunY);
        const sunSize = sunWrapperRef.current?.getBoundingClientRect().width ?? 180;
        const startRadius = Math.max(28, sunSize * 0.34);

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

  // Helper to track timelines for clean visibility pause/resume & unmount cleanup
  const registerTimeline = useCallback((tl: gsap.core.Timeline) => {
    activeTimelinesRef.current.add(tl);
    tl.eventCallback('onComplete', () => {
      activeTimelinesRef.current.delete(tl);
    });
    return tl;
  }, []);

  // 3. Spear lift-and-thud choreography with concurrency guard
  const handleSpearContact = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const cfg = settingsRef.current;
    const spearGroup = container.querySelector('#athena-spear');
    const baseRipple = container.querySelector('#spear-base-ripple');
    if (!spearGroup || !baseRipple) return;

    // If Athena is already mid-lift/thud, acknowledge the wave with a gentle glint only
    if (isSpearBusyRef.current) {
      const glintTl = gsap.timeline();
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
      registerTimeline(glintTl);
      return;
    }

    isSpearBusyRef.current = true;

    const liftDuration = 0.44;
    const apexHold = 0.12;
    const thudDuration = 0.18;
    const thudStart = liftDuration + apexHold;
    const groundContactTime = thudStart + thudDuration;

    const spearTl = gsap.timeline({
      onComplete: () => {
        isSpearBusyRef.current = false;
        activeTimelinesRef.current.delete(spearTl);
      },
    });

    activeTimelinesRef.current.add(spearTl);

    // Glint & vertical lift
    spearTl
      .to(spearGroup, { stroke: cfg.shimmerHighlight, duration: 0.18, ease: 'power1.out' }, 0)
      .to(spearGroup, { y: -cfg.spearLiftPx, duration: liftDuration, ease: 'power2.out' }, 0)
      .to(spearGroup, { stroke: cfg.silhouetteColor, duration: 0.45, ease: 'sine.inOut' }, 0.28)
      // Decisive vertical thud + micro 1px tactile settle
      .to(spearGroup, { y: 0, duration: thudDuration, ease: 'power4.in' }, thudStart)
      .to(spearGroup, { y: -1.2, duration: 0.06, ease: 'power1.out' }, groundContactTime)
      .to(spearGroup, { y: 0, duration: 0.08, ease: 'power2.in' }, groundContactTime + 0.06)
      // Reddish ochre base impact ripple
      .fromTo(
        baseRipple,
        { transformOrigin: '50% 50%', scaleX: 0.2, scaleY: 0.5, opacity: 0.48 },
        {
          scaleX: 2.3,
          scaleY: 1.35,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
        },
        groundContactTime
      );
  }, [registerTimeline]);

  // 4. Unified wave emitter (shared by ambient loop & user click/scroll triggers)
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

      // Interactive waves glide slightly brisker & brighter for crisp responsiveness
      const duration = source === 'interactive' ? cfg.waveDuration * 0.86 : cfg.waveDuration;
      const peakPrimaryOpacity = source === 'interactive' ? 0.54 : 0.44;
      const peakGlowOpacity = source === 'interactive' ? 0.4 : 0.34;
      const waveStartTime = source === 'interactive' ? 0.08 : 0.25;
      const impactTime = waveStartTime + power1HitProgress * duration;

      const sunGeometry = container.querySelector('#sun-geometry');

      // Kill any stale tween still occupying this specific pool slot
      gsap.killTweensOf([slot.primary, slot.glow, slot.echo]);

      const waveTl = gsap.timeline();
      registerTimeline(waveTl);

      // Gentle sun exhale (uses overwrite: 'auto' so overlapping pulses blend cleanly)
      if (sunWrapperRef.current && sunGeometry) {
        waveTl
          .to(
            sunWrapperRef.current,
            {
              opacity: Math.min(1, cfg.baseOpacity + (source === 'interactive' ? 0.18 : 0.14)),
              duration: 0.35,
              ease: 'sine.inOut',
              overwrite: 'auto',
            },
            0
          )
          .to(
            sunGeometry,
            {
              transformOrigin: '24px 24px',
              scale: source === 'interactive' ? 1.04 : 1.03,
              duration: 0.4,
              ease: 'sine.out',
              overwrite: 'auto',
            },
            0
          )
          .to(
            sunWrapperRef.current,
            { opacity: cfg.baseOpacity, duration: 0.65, ease: 'sine.inOut', overwrite: 'auto' },
            0.35
          )
          .to(
            sunGeometry,
            { scale: 1, duration: 0.65, ease: 'sine.inOut', overwrite: 'auto' },
            0.4
          );
      }

      // Primary reddish ochre shimmer arc + soft bloom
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
          { opacity: peakPrimaryOpacity, duration: 0.4, ease: 'sine.out' },
          waveStartTime
        )
        .to(
          slot.primary,
          { opacity: 0, duration: duration * 0.32, ease: 'sine.in' },
          waveStartTime + duration * 0.68
        )
        .fromTo(
          slot.glow,
          { opacity: 0 },
          { opacity: peakGlowOpacity, duration: 0.45, ease: 'sine.out' },
          waveStartTime
        )
        .to(
          slot.glow,
          { opacity: 0, duration: duration * 0.35, ease: 'sine.in' },
          waveStartTime + duration * 0.65
        );

      // Trailing subtle shimmer echo
      waveTl
        .fromTo(
          slot.echo,
          { attr: { r: Math.max(16, startRadius - 12) } },
          { attr: { r: endRadius * 0.98 }, duration: duration * 1.04, ease: 'power1.out' },
          waveStartTime + 0.14
        )
        .fromTo(
          slot.echo,
          { opacity: 0 },
          { opacity: 0.24, duration: 0.45, ease: 'sine.out' },
          waveStartTime + 0.14
        )
        .to(
          slot.echo,
          { opacity: 0, duration: duration * 0.34, ease: 'sine.in' },
          waveStartTime + duration * 0.66
        );

      // Fire Athena's spear reaction at the exact moment this wave crosses the shaft
      waveTl.call(() => handleSpearContact(), [], impactTime);
    },
    [handleSpearContact, registerTimeline]
  );

  // Throttled manual trigger wrapper
  const triggerManualShimmer = useCallback(() => {
    const now = performance.now();
    if (now - lastManualTriggerRef.current < settingsRef.current.triggerCooldownMs) {
      return;
    }
    lastManualTriggerRef.current = now;
    emitWave('interactive');
  }, [emitWave]);

  // Expose imperative handle (`canvasRef.current?.triggerShimmer()`)
  useImperativeHandle(
    ref,
    () => ({
      triggerShimmer: triggerManualShimmer,
    }),
    [triggerManualShimmer]
  );

  // 5. Continuous ambient causal loop + tab visibility management
  useEffect(() => {
    if (!metrics || reducedMotion || !containerRef.current) return;

    const container = containerRef.current;
    const spearGroup = container.querySelector('#athena-spear');
    const baseRipple = container.querySelector('#spear-base-ripple');

    if (spearGroup) gsap.set(spearGroup, { y: 0, stroke: settings.silhouetteColor });
    if (baseRipple) gsap.set(baseRipple, { opacity: 0, scaleX: 0.2, scaleY: 0.5 });

    // Full ambient rhythm: wave travel + spear lift/thud (~1.35s) + quiet rest
    const ambientCycleDuration = settings.waveDuration + 1.35 + settings.restDelay;

    const scheduler = gsap.timeline({ repeat: -1 });
    scheduler
      .call(() => emitWave('ambient'), [], 0)
      .to({}, { duration: ambientCycleDuration });

    activeTimelinesRef.current.add(scheduler);

    const handleVisibilityChange = () => {
      const hidden = document.visibilityState === 'hidden';
      isTabHiddenRef.current = hidden;

      activeTimelinesRef.current.forEach((tl) => {
        if (hidden) tl.pause();
        else tl.resume();
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      activeTimelinesRef.current.forEach((tl) => tl.kill());
      activeTimelinesRef.current.clear();
      isSpearBusyRef.current = false;
    };
  }, [
    metrics,
    reducedMotion,
    emitWave,
    settings.restDelay,
    settings.silhouetteColor,
    settings.waveDuration,
  ]);

  // 6. Optional window click & scroll triggers
  useEffect(() => {
    if (reducedMotion || !metrics) return;

    lastScrollYRef.current = window.scrollY;

    const handleClick = (e: MouseEvent) => {
      const cfg = settingsRef.current;
      if (!cfg.enableClickTrigger) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        // Always ignore text inputs to avoid distracting typing interactions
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

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      {/* Top-Left Outlined Sun Silhouette */}
      <div
        ref={sunWrapperRef}
        className="absolute top-0 left-0 w-40 sm:w-52 md:w-64 lg:w-72"
        style={{ opacity: settings.baseOpacity }}
      >
        <SunSilhouette
          className="h-auto w-full"
          strokeColor={settings.silhouetteColor}
          opacity={1}
        />
      </div>

      {/* Pooled Full-Viewport Light Reddish Ochre Shimmer Waves */}
      {metrics && !reducedMotion && (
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
              <stop offset="0%" stopColor={settings.shimmerHighlight} stopOpacity="0.45" />
              <stop offset="55%" stopColor={settings.shimmerColor} stopOpacity="1" />
              <stop offset="100%" stopColor={settings.shimmerHighlight} stopOpacity="0.9" />
            </linearGradient>

            <filter id="ochre-shimmer-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.6" />
            </filter>
          </defs>

          {Array.from({ length: WAVE_POOL_SIZE }).map((_, idx) => (
            <g key={idx}>
              <circle
                ref={(el) => {
                  wavePoolRefs.current[idx].glow = el;
                }}
                cx={metrics.sunX}
                cy={metrics.sunY}
                r={metrics.startRadius}
                stroke={settings.shimmerColor}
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
                cx={metrics.sunX}
                cy={metrics.sunY}
                r={metrics.startRadius}
                stroke={settings.shimmerEchoColor}
                strokeWidth="0.75"
                opacity="0"
              />
            </g>
          ))}
        </svg>
      )}

      {/* Bottom-Right Outlined Athena Silhouette */}
      <div className="absolute right-2 bottom-0 w-44 sm:right-6 sm:w-56 md:right-10 md:w-64 lg:right-14 lg:w-72">
        <AthenaSilhouette
          className="h-auto w-full"
          strokeColor={settings.silhouetteColor}
          shimmerColor={settings.shimmerColor}
          opacity={settings.baseOpacity + 0.04}
        />
      </div>
    </div>
  );
});

AthenaSunAmbientCanvas.displayName = 'AthenaSunAmbientCanvas';

export default AthenaSunAmbientCanvas;
