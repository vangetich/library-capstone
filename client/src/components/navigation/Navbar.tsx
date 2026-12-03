import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useSessionGuard } from '../../context/SessionGuardContext';
import {
  ADMIN_LINK,
  ADMIN_SECONDARY_LINKS,
  USER_PRIMARY_LINKS,
  USER_SECONDARY_LINKS,
} from '../../data/navigationConfig';
import { MobileMenu } from './MobileMenu';
import { SecondaryNavbar } from './SecondaryNavbar';
import { TopNavbar } from './TopNavbar';

interface NavbarProps {
  variant?: 'user' | 'admin';
  breadcrumb?: string;
  railOpen?: boolean;
  onToggleRail?: () => void;
  darkMode?: boolean;
  onToggleTheme?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  variant = 'user',
  breadcrumb,
  railOpen,
  onToggleRail,
  darkMode: controlledDarkMode,
  onToggleTheme: controlledToggleTheme,
}) => {
  const { user, isAdmin, refreshSession } = useAuth();
  const { beginIntentionalLogout } = useSessionGuard();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshingSession, setRefreshingSession] = useState(false);
  const [internalDarkMode, setInternalDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  const darkMode = controlledDarkMode ?? internalDarkMode;

  useEffect(() => {
    if (controlledDarkMode !== undefined) return;
    if (internalDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('athena_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('athena_theme', 'light');
    }
  }, [internalDarkMode, controlledDarkMode]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleToggleTheme = () => {
    if (controlledToggleTheme) {
      controlledToggleTheme();
    } else {
      setInternalDarkMode((prev) => !prev);
    }
  };

  const handleSessionRefresh = async () => {
    if (refreshingSession) return;
    setRefreshingSession(true);
    try {
      const ok = await refreshSession();
      if (ok) {
        toast.success('Session verified & refreshed');
      } else {
        toast.error('Session expired — please sign in again');
      }
    } finally {
      setRefreshingSession(false);
    }
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    beginIntentionalLogout('/login');
  };

  const primaryLinks =
    variant === 'admin'
      ? []
      : [...USER_PRIMARY_LINKS, ...(isAdmin ? [ADMIN_LINK] : [])];

  const secondaryLinks =
    variant === 'admin'
      ? ADMIN_SECONDARY_LINKS
      : user
        ? USER_SECONDARY_LINKS
        : [];

  const mobileLinks =
    variant === 'admin'
      ? [...USER_PRIMARY_LINKS, ...ADMIN_SECONDARY_LINKS]
      : [...primaryLinks, ...secondaryLinks];

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--hairline-rule)] bg-[var(--canvas-primary)]/95 backdrop-blur-md transition-colors duration-200">
      <TopNavbar
        variant={variant}
        user={user}
        pathname={location.pathname}
        primaryLinks={primaryLinks}
        breadcrumb={breadcrumb}
        railOpen={railOpen}
        onToggleRail={onToggleRail}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        onRefreshSession={handleSessionRefresh}
        refreshingSession={refreshingSession}
        onLogout={handleLogout}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
      />

      <SecondaryNavbar
        items={secondaryLinks}
        ariaLabel={
          variant === 'admin'
            ? 'Admin workspace secondary navigation'
            : 'User dashboard secondary navigation'
        }
      />

      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        items={mobileLinks}
        user={user}
        onRefreshSession={handleSessionRefresh}
        refreshingSession={refreshingSession}
        onLogout={handleLogout}
      />
    </header>
  );
};
