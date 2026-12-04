import api from '../api/axios';

type DeviceBucket = 'mobile' | 'tablet' | 'desktop';
type ThemeMode = 'vellum' | 'nocturne';

function getDeviceBucket(): DeviceBucket {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1280) return 'tablet';
  return 'desktop';
}

function getThemeMode(): ThemeMode {
  if (typeof document === 'undefined') return 'vellum';
  return document.documentElement.classList.contains('dark') ? 'nocturne' : 'vellum';
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function trackEvent(
  eventType: 'PAGE_VIEW' | 'FUNNEL_STEP' | 'FILTER_USE' | 'SEARCH_CLICK',
  eventName: string
): void {
  try {
    void api
      .post('/telemetry/event', {
        eventType,
        eventName: eventName.slice(0, 80),
        deviceBucket: getDeviceBucket(),
        themeMode: getThemeMode(),
        reducedMotion: getReducedMotion(),
      })
      .catch(() => {});
  } catch {
    // Telemetry must never interrupt patron experience
  }
}

export function trackSearch(
  query: string,
  resultCount: number,
  surface: 'CATALOG' | 'STUDY' | 'ASSISTANT' = 'CATALOG',
  filterFacet?: string
): void {
  const trimmed = query.trim();
  if (trimmed.length < 2) return;
  try {
    void api
      .post('/telemetry/search', {
        query: trimmed.slice(0, 120),
        resultCount: Math.max(0, resultCount),
        surface,
        ...(filterFacet ? { filterFacet: filterFacet.slice(0, 80) } : {}),
      })
      .catch(() => {});
  } catch {
    // Telemetry must never interrupt patron experience
  }
}
