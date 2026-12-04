import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Moon, RefreshCw, Sun, User as UserIcon } from 'lucide-react';
import type { User } from '../../types';

interface UserMenuProps {
  user: User | null;
  darkMode: boolean;
  onToggleTheme: () => void;
  onRefreshSession: () => void;
  refreshingSession: boolean;
  onLogout: () => void;
  variant?: 'user' | 'admin';
}

export const UserMenu: React.FC<UserMenuProps> = ({
  user,
  darkMode,
  onToggleTheme,
  onRefreshSession,
  refreshingSession,
  onLogout,
  variant = 'user',
}) => {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={darkMode ? 'Switch to Vellum light theme' : 'Switch to Nocturne dark theme'}
        title={darkMode ? 'Light Vellum mode' : 'Dark Nocturne mode'}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--canvas-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] md:min-h-[32px] md:min-w-[32px]"
      >
        {variant === 'admin' ? (
          <span>{darkMode ? 'VELLUM' : 'NOCTURNE'}</span>
        ) : darkMode ? (
          <Sun strokeWidth={1.25} className="h-3.5 w-3.5" />
        ) : (
          <Moon strokeWidth={1.25} className="h-3.5 w-3.5" />
        )}
      </button>

      {user ? (
        <>
          {/* Profile / Avatar Badge */}
          <Link
            to="/scholar"
            title="Open Scholar Hub"
            className="hidden h-8 items-center gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 text-xs text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-olive)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] lg:inline-flex"
          >
            <UserIcon strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
            <span className="max-w-[110px] truncate font-sans">{user.name}</span>
            <span className="border-l border-[var(--hairline-rule)] pl-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              {user.role}
            </span>
          </Link>

          {/* In-App Session Refresh */}
          <button
            type="button"
            onClick={onRefreshSession}
            disabled={refreshingSession}
            aria-label="Session Refresh"
            title="Refresh active session without reloading the browser"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 border border-[var(--hairline-rule)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] disabled:opacity-50 md:min-h-[32px] md:min-w-0"
          >
            <RefreshCw
              strokeWidth={1.25}
              className={`h-3 w-3 ${refreshingSession ? 'animate-spin' : ''}`}
            />
            <span className="hidden xl:inline">Refresh Session</span>
          </button>

          {/* Logout */}
          <button
            type="button"
            onClick={onLogout}
            data-session-guard-bypass="true"
            aria-label="Logout"
            className="swiss-btn-destructive hidden h-8 gap-1.5 px-2.5 sm:inline-flex"
          >
            <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </>
      ) : (
        <div className="hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="swiss-btn-ghost h-8 px-3"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="athena-btn-primary h-8 px-3.5"
          >
            Join
          </button>
        </div>
      )}
    </div>
  );
};
