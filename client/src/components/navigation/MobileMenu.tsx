import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, LogOut, RefreshCw, User as UserIcon } from 'lucide-react';
import type { NavLinkConfig } from '../../data/navigationConfig';
import type { User } from '../../types';
import { DashboardNavLink } from './DashboardNavLink';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  items: NavLinkConfig[];
  user: User | null;
  onRefreshSession: () => void;
  refreshingSession: boolean;
  onLogout: () => void;
}

export const MobileMenu: React.FC<MobileMenuProps> = ({
  open,
  onClose,
  items,
  user,
  onRefreshSession,
  refreshingSession,
  onLogout,
}) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      id="mobile-navigation-menu"
      role="region"
      aria-label="Mobile dashboard navigation"
      className="swiss-modal-enter border-t border-[var(--hairline-rule)] bg-[var(--canvas-primary)] md:hidden"
    >
      <div className="max-h-[75vh] divide-y divide-[var(--hairline-rule)] overflow-y-auto">
        {items.map((item) => (
          <DashboardNavLink key={item.to} item={item} variant="mobile" onClick={onClose} />
        ))}

        <Link
          to="/"
          onClick={onClose}
          className="flex min-h-[44px] items-center gap-2.5 px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--canvas-secondary)]/60 hover:text-[var(--ink-primary)]"
        >
          <Home strokeWidth={1.25} className="h-4 w-4 shrink-0" />
          <span>Landing Page</span>
        </Link>
      </div>

      <div className="border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45 p-4">
        {user ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-2 text-xs">
              <div className="flex items-center gap-2 truncate">
                <UserIcon strokeWidth={1.25} className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
                <span className="truncate font-medium text-[var(--ink-primary)]">{user.name}</span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                {user.role}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onRefreshSession}
                disabled={refreshingSession}
                className="swiss-btn-ghost min-h-[40px] gap-1.5 text-[10px]"
              >
                <RefreshCw
                  strokeWidth={1.25}
                  className={`h-3.5 w-3.5 ${refreshingSession ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                data-session-guard-bypass="true"
                className="swiss-btn-destructive min-h-[40px] gap-1.5 text-[10px]"
              >
                <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/login');
              }}
              className="swiss-btn-ghost min-h-[40px]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/register');
              }}
              className="athena-btn-primary min-h-[40px]"
            >
              Join
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
