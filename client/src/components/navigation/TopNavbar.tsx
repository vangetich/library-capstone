import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Home, Menu, PanelLeft, X } from 'lucide-react';
import type { NavLinkConfig } from '../../data/navigationConfig';
import type { User } from '../../types';
import { DashboardNavLink } from './DashboardNavLink';
import { NotificationMenu } from './NotificationMenu';
import { UserMenu } from './UserMenu';

interface TopNavbarProps {
  variant: 'user' | 'admin';
  user: User | null;
  pathname: string;
  primaryLinks: NavLinkConfig[];
  breadcrumb?: string;
  railOpen?: boolean;
  onToggleRail?: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  onRefreshSession: () => void;
  refreshingSession: boolean;
  onLogout: () => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  variant,
  user,
  pathname,
  primaryLinks,
  breadcrumb,
  railOpen,
  onToggleRail,
  darkMode,
  onToggleTheme,
  onRefreshSession,
  refreshingSession,
  onLogout,
  mobileMenuOpen,
  onToggleMobileMenu,
}) => {
  return (
    <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 md:h-12 lg:px-8">
      {/* Left: Brand + Dashboard Title / Primary Links */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        {variant === 'admin' && onToggleRail && (
          <button
            type="button"
            onClick={onToggleRail}
            aria-label={railOpen ? 'Collapse admin rail' : 'Expand admin rail'}
            title="Toggle Admin Rail"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)]"
          >
            <PanelLeft strokeWidth={1.25} className="h-4 w-4" />
          </button>
        )}

        {variant === 'admin' ? (
          <Link
            to="/"
            title="Return to AthenaLib Landing"
            className="shrink-0 font-serif text-lg font-normal tracking-[-0.02em] text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-olive)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)]"
          >
            AthenaLib
          </Link>
        ) : (
          <Link
            to="/catalog"
            className="group flex shrink-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)]"
          >
            <div className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--ink-primary)] text-[var(--canvas-primary)] transition-colors group-hover:border-[var(--accent-olive)] group-hover:bg-[var(--accent-olive)]">
              <BookOpen strokeWidth={1.25} className="h-3.5 w-3.5" />
            </div>
            <div className="flex items-baseline gap-2 leading-none">
              <span className="font-serif text-xl font-medium leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
                AthenaLib
              </span>
              <span className="swiss-index hidden text-[10px] xl:inline">Archive &amp; Study</span>
            </div>
          </Link>
        )}

        {variant === 'admin' && breadcrumb && (
          <>
            <span className="hidden h-4 w-px bg-[var(--hairline-rule)] sm:inline-block" />
            <span className="tabular-mono hidden truncate font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)] sm:inline-block">
              {breadcrumb}
            </span>
          </>
        )}

        {variant === 'user' && primaryLinks.length > 0 && (
          <nav
            aria-label="Primary navigation"
            className="hidden h-12 items-center gap-1 pl-2 md:flex"
          >
            {primaryLinks.map((item) => (
              <DashboardNavLink key={item.to} item={item} variant="primary" />
            ))}
          </nav>
        )}
      </div>

      {/* Right: Quick Action + Notifications + User Controls + Mobile Hamburger */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {variant === 'admin' ? (
          <Link
            to="/app"
            className="hidden h-8 items-center gap-1.5 border border-[var(--hairline-rule)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] sm:inline-flex"
          >
            <span className="hidden lg:inline">Return to Reading Room</span>
            <span className="lg:hidden">Reading Room</span>
            <ArrowRight strokeWidth={1.25} className="h-3 w-3" />
          </Link>
        ) : (
          <Link
            to="/"
            aria-label="Go to landing page"
            title="Landing page"
            className="hidden h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] sm:flex"
          >
            <Home strokeWidth={1.25} className="h-3.5 w-3.5" />
          </Link>
        )}

        <NotificationMenu enabled={Boolean(user)} pathname={pathname} />

        <UserMenu
          user={user}
          darkMode={darkMode}
          onToggleTheme={onToggleTheme}
          onRefreshSession={onRefreshSession}
          refreshingSession={refreshingSession}
          onLogout={onLogout}
          variant={variant}
        />

        {/* Mobile Hamburger Menu Button */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-menu"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-primary)] transition-colors hover:border-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] md:hidden"
        >
          {mobileMenuOpen ? (
            <X strokeWidth={1.25} className="h-4 w-4" />
          ) : (
            <Menu strokeWidth={1.25} className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
};
