import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Inbox, LogOut, PanelLeft, Plus, Search } from 'lucide-react';
import { FOCUS_RING } from '../landing/types';

interface StudyTopBarProps {
  breadcrumb: string;
  search: string;
  onSearchChange: (val: string) => void;
  onOpenCommandPalette: () => void;
  railOpen: boolean;
  onToggleRail: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  isAuthenticated?: boolean;
  isAdmin: boolean;
  onAcquireClick: () => void;
  onLogout?: () => void;
  suggestionUnreadCount?: number;
  onOpenSuggestionsClick?: () => void;
}

export const StudyTopBar: React.FC<StudyTopBarProps> = ({
  breadcrumb,
  search,
  onSearchChange,
  onOpenCommandPalette,
  railOpen,
  onToggleRail,
  darkMode,
  onToggleTheme,
  isAuthenticated = false,
  isAdmin,
  onAcquireClick,
  onLogout,
  suggestionUnreadCount = 0,
  onOpenSuggestionsClick,
}) => {
  const navigate = useNavigate();

  return (
    <header className="z-30 flex h-12 shrink-0 items-center justify-between border-b border-stone-300/80 bg-canvas/95 px-3 backdrop-blur-md sm:px-4 dark:border-obsidian-border dark:bg-obsidian/95">
      {/* Left: Rail toggle + Return to Landing + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleRail}
          aria-label={railOpen ? 'Collapse classification rail' : 'Expand classification rail'}
          title="Toggle Classification Rail ([)"
          className={`flex h-8 w-8 shrink-0 items-center justify-center border border-stone-300/80 text-ink-muted transition-colors duration-150 hover:border-ink hover:text-ink dark:border-obsidian-border dark:text-[#9A958C] dark:hover:border-[#F2EFE9] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
        >
          <PanelLeft strokeWidth={1.25} className="h-4 w-4" />
        </button>

        <Link
          to="/"
          title="Return to Landing Page"
          className={`shrink-0 font-serif text-lg font-normal tracking-[-0.02em] text-ink transition-colors hover:text-accent dark:text-[#F2EFE9] dark:hover:text-accent-dark ${FOCUS_RING}`}
        >
          AthenaLib
        </Link>

        <span className="hidden h-4 w-px bg-stone-300/80 sm:inline-block dark:bg-obsidian-border" />

        <span className="swiss-index hidden truncate sm:inline-block">{breadcrumb}</span>
      </div>

      {/* Right: Inline ⌘K Search + Theme + Acquire */}
      <div className="flex items-center gap-2">
        <div className="relative flex w-40 items-center sm:w-64 md:w-72">
          <Search
            strokeWidth={1.25}
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted dark:text-[#9A958C]"
          />
          <input
            type="text"
            aria-label="Catalog search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search catalog..."
            className="h-8 w-full border border-stone-300/80 bg-surface/40 pl-8 pr-12 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-canvas focus:outline-none dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#F2EFE9] dark:placeholder:text-stone-500 dark:focus:border-accent-dark"
          />
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Open Command Index (⌘K or /)"
            className={`tabular-mono absolute right-1.5 hidden border border-stone-300/80 bg-canvas px-1.5 py-0.5 text-[10px] text-ink-muted transition-colors hover:border-ink hover:text-ink sm:inline-block dark:border-obsidian-border dark:bg-obsidian dark:text-[#9A958C] ${FOCUS_RING}`}
          >
            ⌘K
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`swiss-index hidden h-8 items-center border border-stone-300/80 px-2.5 transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-canvas sm:inline-flex dark:border-obsidian-border dark:hover:border-[#F2EFE9] dark:hover:bg-[#F2EFE9] dark:hover:text-obsidian ${FOCUS_RING}`}
        >
          {darkMode ? 'LIGHT' : 'DARK'}
        </button>

        {onOpenSuggestionsClick && (
          <button
            type="button"
            onClick={onOpenSuggestionsClick}
            title="View submitted entry suggestions and Librarian messages"
            aria-label="My Entry Suggestions"
            className={`relative inline-flex h-8 shrink-0 items-center gap-1.5 border border-stone-300/80 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors duration-150 hover:border-ink dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] ${FOCUS_RING}`}
          >
            <Inbox strokeWidth={1.25} className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Suggestions</span>
            {suggestionUnreadCount > 0 && (
              <span className="tabular-mono inline-flex h-4 min-w-4 items-center justify-center bg-[var(--accent-ochre)] px-1 font-mono text-[9px] font-medium text-[var(--canvas-primary)]">
                {suggestionUnreadCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onAcquireClick}
          className={`inline-flex h-8 shrink-0 items-center gap-1 border border-ink bg-ink px-3 text-xs font-medium text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
        >
          <Plus strokeWidth={1.25} className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isAdmin ? 'Acquire / Entry' : 'New Entry'}</span>
          <span className="sm:hidden">Entry</span>
        </button>

        {isAuthenticated && onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            data-session-guard-bypass="true"
            aria-label="Logout"
            className={`swiss-btn-destructive inline-flex h-8 shrink-0 items-center gap-1.5 px-2.5 text-[10px] ${FOCUS_RING}`}
          >
            <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Logout</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className={`swiss-btn-ghost inline-flex h-8 shrink-0 items-center px-2.5 text-[10px] ${FOCUS_RING}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className={`athena-btn-primary hidden h-8 shrink-0 items-center px-3 text-[10px] sm:inline-flex ${FOCUS_RING}`}
            >
              Join
            </button>
          </>
        )}
      </div>
    </header>
  );
};
