import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PanelLeft, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

interface AdminTopBarProps {
  breadcrumb: string;
  railOpen: boolean;
  onToggleRail: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  userName?: string;
}

export const AdminTopBar: React.FC<AdminTopBarProps> = ({
  breadcrumb,
  railOpen,
  onToggleRail,
  darkMode,
  onToggleTheme,
  userName,
}) => {
  const { refreshSession } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleSessionRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const ok = await refreshSession();
      if (ok) {
        toast.success('Session verified & refreshed');
      } else {
        toast.error('Session expired — please sign in again');
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <header className="z-30 flex h-12 shrink-0 items-center justify-between border-b border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 sm:px-5">
      {/* Left: Rail toggle + Wordmark + Monospace Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleRail}
          aria-label={railOpen ? 'Collapse admin rail' : 'Expand admin rail'}
          title="Toggle Admin Rail"
          className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
        >
          <PanelLeft strokeWidth={1.25} className="h-4 w-4" />
        </button>

        <Link
          to="/"
          title="Return to AthenaLib Landing"
          className="shrink-0 font-serif text-lg font-normal tracking-[-0.02em] text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-olive)]"
        >
          AthenaLib
        </Link>

        <span className="hidden h-4 w-px bg-[var(--hairline-rule)] sm:inline-block" />

        <span className="tabular-mono hidden truncate font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)] sm:inline-block">
          {breadcrumb}
        </span>
      </div>

      {/* Right: Session Refresh + Return to Reading Room + VELLUM / NOCTURNE Toggle + Session */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSessionRefresh}
          disabled={refreshing}
          aria-label="Session Refresh"
          title="Refresh active session without reloading the browser"
          className="inline-flex h-8 items-center gap-1.5 border border-[var(--hairline-rule)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)] disabled:opacity-50"
        >
          <RefreshCw
            strokeWidth={1.25}
            className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`}
          />
          <span className="hidden md:inline">Refresh Session</span>
        </button>

        <Link
          to="/app"
          className="inline-flex h-8 items-center gap-1.5 border border-[var(--hairline-rule)] px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)]"
        >
          <span className="hidden sm:inline">Return to Reading Room</span>
          <span className="sm:hidden">Reading Room</span>
          <ArrowRight strokeWidth={1.25} className="h-3 w-3" />
        </Link>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Switch to Vellum light theme' : 'Switch to Nocturne dark theme'}
          className="inline-flex h-8 items-center border border-[var(--hairline-rule)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--canvas-primary)]"
        >
          {darkMode ? 'VELLUM' : 'NOCTURNE'}
        </button>

        {userName && (
          <span className="hidden h-8 items-center border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] lg:inline-flex">
            {userName} · ADMIN
          </span>
        )}
      </div>
    </header>
  );
};
