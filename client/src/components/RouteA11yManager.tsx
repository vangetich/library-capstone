import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { trackEvent } from '../utils/telemetry';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'AthenaLib — Classical Library & Study Platform',
  '/app': 'Classic Library Session — AthenaLib',
  '/catalog': 'Library Catalog — AthenaLib',
  '/scholar': 'User Portal — AthenaLib',
  '/reading-list': 'My Reading List — AthenaLib',
  '/borrows': 'My Borrows — AthenaLib',
  '/bookings': 'Study Room Bookings — AthenaLib',
  '/groups': 'Study Groups — AthenaLib',
  '/assistant': 'AI Library Assistant — AthenaLib',
  '/admin': 'Admin Dashboard — AthenaLib',
  '/login': 'Sign In — AthenaLib',
  '/register': 'Join AthenaLib — 14-Day Free Trial',
};

function resolveRouteTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith('/books/')) return 'Volume Details — AthenaLib';
  return 'AthenaLib — Classical Library Management System';
}

export const RouteA11yManager: React.FC = () => {
  const { pathname } = useLocation();
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const title = resolveRouteTitle(pathname);
    document.title = title;
    setAnnouncement(`Navigated to ${title}`);

    // Scroll top cleanly unless inside full-viewport /app shell
    if (pathname !== '/app') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    // Privacy-first anonymized funnel & device/a11y telemetry (zero PII)
    const normalizedRoute = pathname.startsWith('/books/') ? '/books' : pathname;
    trackEvent('PAGE_VIEW', `page:${normalizedRoute}`);
  }, [pathname]);

  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  );
};
