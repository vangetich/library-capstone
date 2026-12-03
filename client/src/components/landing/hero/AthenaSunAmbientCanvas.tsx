import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AthenaSilhouette } from './AthenaSilhouette';
import { SunSilhouette } from './SunSilhouette';
import { useReducedMotion } from './useReducedMotion';

export interface AmbientStageMetrics {
  sunX: number;
  sunY: number;
  spearX: number;
  spearY: number;
  impactRadius: number;
}

export interface WaveProgressInfo {
  radius: number;
  impactRadius: number;
  hitSpear: boolean;
}

export interface AthenaSunAmbientCanvasProps {
  className?: string;
  strokeColor?: string;
  waveRef?: React.RefObject<SVGCircleElement>;
  spearRef?: React.RefObject<SVGGElement>;
  autoAnimate?: boolean;
  onMetricsChange?: (metrics: AmbientStageMetrics) => void;
  onWaveProgress?: (info: WaveProgressInfo) => void;
}

const INITIAL_METRICS: AmbientStageMetrics = {
  sunX: 0,
  sunY: 0,
  spearX: 0,
  spearY: 0,
  impactRadius: 0,
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutSine(t: number): number {
  return Math.sin((t * Math.PI) / 2);
}

export const AthenaSunAmbientCanvas: React.FC<AthenaSunAmbientCanvasProps> = ({
  className = '',
  strokeColor = '#B86B52',
  waveRef,
  spearRef,
  autoAnimate = true,
  onMetricsChange,
  onWaveProgress,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sunWrapRef = useRef<HTMLDivElement | null>(null);
  const internalWaveRef = useRef<SVGCircleElement | null>(null);
  const glowWaveRef = useRef<SVGCircleElement | null>(null);
  const echoWaveRef = useRef<SVGCircleElement | null>(null);
  const metricsRef = useRef<AmbientStageMetrics>(INITIAL_METRICS);
  const [metrics, setMetrics] = useState<AmbientStageMetrics>(INITIAL_METRICS);
  const reducedMotion = useReducedMotion();

  const resolvedWaveRef = waveRef ?? internalWaveRef;

  const measureCoordinates = useCallback(() => {
    const stageEl = stageRef.current;
    const sunEl = sunWrapRef.current;
    if (!stageEl || !sunEl) return;

    const sunRect = sunEl.getBoundingClientRect();
    const sunX = sunRect.left;
    const sunY = sunRect.top;

    const contactEl = stageEl.querySelector(
      '#spear-contact-point'
    ) as SVGCircleElement | null;

    let spearX = window.innerWidth * 0.88;
    let spearY = window.innerHeight * 0.72;

    if (contactEl && contactEl.ownerSVGElement) {
      const ctm = contactEl.getScreenCTM();
      if (ctm) {
        const pt = contactEl.ownerSVGElement.createSVGPoint();
        pt.x = Number(contactEl.getAttribute('cx')) || 116;
        pt.y = Number(contactEl.getAttribute('cy')) || 184;
        const transformed = pt.matrixTransform(ctm);
        spearX = transformed.x;
        spearY = transformed.y;
      }
    }

    const impactRadius = Math.hypot(spearX - sunX, spearY - sunY);
    const nextMetrics: AmbientStageMetrics = {
      sunX,
      sunY,
      spearX,
      spearY,
      impactRadius,
    };

    metricsRef.current = nextMetrics;
    setMetrics(nextMetrics);
    onMetricsChange?.(nextMetrics);
  }, [onMetricsChange]);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let debounceTimer: number | null = null;
    const scheduleMeasure = () => {
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      debounceTimer = window.setTimeout(() => {
        measureCoordinates();
      }, 60);
    };

    const rafId = window.requestAnimationFrame(() => {
      measureCoordinates();
    });

    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(stageEl);
    if (sunWrapRef.current) {
      observer.observe(sunWrapRef.current);
    }

    window.addEventListener('resize', scheduleMeasure);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      observer.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [measureCoordinates]);

  // Dual-layer radial shimmer wave animation (0 -> 0.42 max opacity -> 0 beyond 1.15 * impactRadius)
  useEffect(() => {
    if (!autoAnimate || reducedMotion) return;

    const primaryEl = resolvedWaveRef.current;
    const glowEl = glowWaveRef.current;
    const echoEl = echoWaveRef.current;
    if (!primaryEl || !glowEl || !echoEl) return;

    const TRAVEL_MS = 4600;
    const REST_MS = 4200;
    const CYCLE_MS = TRAVEL_MS + REST_MS;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = (now - startTime) % CYCLE_MS;
      const { impactRadius } = metricsRef.current;

      if (elapsed <= TRAVEL_MS && impactRadius > 0) {
        const progress = elapsed / TRAVEL_MS;
        const maxRadius = impactRadius * 1.15;
        const radius = 56 + easeOutSine(progress) * Math.max(0, maxRadius - 56);

        // Opacity curve: soft fade-in (0 -> 0.42), serene glide, smooth dissolve to 0
        let opacity = 0.42;
        if (progress < 0.14) {
          opacity = 0.42 * (progress / 0.14);
        } else if (progress > 0.72) {
          opacity = 0.42 * (1 - clamp01((progress - 0.72) / 0.28));
        }

        const echoRadius = Math.max(0, radius - 26);
        const echoOpacity = opacity * 0.5;
        const glowOpacity = opacity * 0.55;

        primaryEl.setAttribute('r', radius.toFixed(1));
        primaryEl.setAttribute('opacity', opacity.toFixed(3));

        glowEl.setAttribute('r', radius.toFixed(1));
        glowEl.setAttribute('opacity', glowOpacity.toFixed(3));

        echoEl.setAttribute('r', echoRadius.toFixed(1));
        echoEl.setAttribute('opacity', echoOpacity.toFixed(3));

        onWaveProgress?.({
          radius,
          impactRadius,
          hitSpear: radius >= impactRadius,
        });
      } else {
        primaryEl.setAttribute('opacity', '0');
        glowEl.setAttribute('opacity', '0');
        echoEl.setAttribute('opacity', '0');
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoAnimate, reducedMotion, resolvedWaveRef, onWaveProgress]);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 select-none overflow-hidden ${className}`}
    >
      {/* Top-Left Corner: Minimalist Solar Silhouette */}
      <div
        ref={sunWrapRef}
        className="absolute left-0 top-0 h-[150px] w-[150px] sm:h-[210px] sm:w-[210px] lg:h-[270px] lg:w-[270px]"
      >
        <SunSilhouette className="h-full w-full" strokeColor={strokeColor} />
      </div>

      {/* Bottom-Right Corner: Minimalist Classical Athena Silhouette */}
      <div className="absolute bottom-0 right-0 h-[250px] w-[175px] opacity-20 sm:h-[345px] sm:w-[240px] lg:h-[430px] lg:w-[300px]">
        <AthenaSilhouette
          ref={spearRef}
          className="h-full w-full"
          strokeColor={strokeColor}
        />
      </div>

      {/* Full-Viewport Dual-Layer Shimmer Wave Overlay */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          {/* Directional gradient brightest along the diagonal path toward Athena */}
          <linearGradient
            id="athena-diagonal-shimmer"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#C96A4B" stopOpacity="0.15" />
            <stop offset="45%" stopColor="#E29275" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#C96A4B" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#B85E42" stopOpacity="0.1" />
          </linearGradient>

          <linearGradient
            id="athena-echo-shimmer"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#B85E42" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#E29275" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#B85E42" stopOpacity="0.1" />
          </linearGradient>

          <filter
            id="athena-shimmer-blur"
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
          >
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>

        {/* Warm atmospheric glow duplicate */}
        <circle
          ref={glowWaveRef}
          cx={metrics.sunX}
          cy={metrics.sunY}
          r={0}
          fill="none"
          stroke="url(#athena-diagonal-shimmer)"
          strokeWidth="2.25"
          filter="url(#athena-shimmer-blur)"
          opacity="0"
        />

        {/* Primary razor-thin directional shimmer arc */}
        <circle
          ref={resolvedWaveRef}
          cx={metrics.sunX}
          cy={metrics.sunY}
          r={0}
          fill="none"
          stroke="url(#athena-diagonal-shimmer)"
          strokeWidth="1.25"
          opacity="0"
          vectorEffect="non-scaling-stroke"
        />

        {/* Delicate secondary trailing echo arc */}
        <circle
          ref={echoWaveRef}
          cx={metrics.sunX}
          cy={metrics.sunY}
          r={0}
          fill="none"
          stroke="url(#athena-echo-shimmer)"
          strokeWidth="0.75"
          opacity="0"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
};

export default AthenaSunAmbientCanvas;
