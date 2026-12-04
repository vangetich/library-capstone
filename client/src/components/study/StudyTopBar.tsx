import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Inbox,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Sun,
  User as UserIcon,
} from 'lucide-react';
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
  userName?: string | null;
  memberId?: string | null;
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
  userName,
  memberId,
  isAdmin,
  onAcquireClick,
  onLogout,
  suggestionUnreadCount = 0,
  onOpenSuggestionsClick,
}) => {
  const navigate = useNavigate();

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-stone-300/80 bg-canvas/95 px-2.5 backdrop-blur-md md:h-12 md:px-4 dark:border-obsidian-border dark:bg-obsidian/95">
      {/* Left: Menu/Rail toggle + Return to Landing + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleRail}
          aria-expanded={railOpen}
          aria-label={railOpen ? 'Close navigation menu' : 'Open navigation menu'}
          title="Toggle Classification Rail ([)"
          className={`flex h-11 w-11 shrink-0 items-center justify-center border border-stone-300/80 text-ink-muted transition-colors duration-150 hover:border-ink hover:text-ink md:h-8 md:w-8 dark:border-obsidian-border dark:text-[#9A958C] dark:hover:border-[#F2EFE9] dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
        >
          <Menu strokeWidth={1.5} className="h-4 w-4 md:hidden" />
          <PanelLeft strokeWidth={1.25} className="hidden h-4 w-4 md:block" />
        </button>

        <Link
          to="/"
          title="Return to Landing Page"
          className={`hidden shrink-0 font-serif text-lg font-normal tracking-[-0.02em] text-ink transition-colors hover:text-accent md:inline-block dark:text-[#F2EFE9] dark:hover:text-accent-dark ${FOCUS_RING}`}
        >
          AthenaLib
        </Link>

        <span className="hidden h-4 w-px bg-stone-300/80 xl:inline-block dark:bg-obsidian-border" />

        <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-accent xl:inline-block dark:text-accent-dark">
          Classic Library Session
        </span>

        <span className="hidden h-4 w-px bg-stone-300/80 md:inline-block dark:bg-obsidian-border" />

        <span className="swiss-index hidden max-w-[220px] truncate md:inline-block xl:max-w-xs">
          {breadcrumb}
        </span>
      </div>

      {/* Center / Right: Prominent Search (⌘K / Ctrl+K) + Dark Mode + Desktop Actions */}
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 md:flex-initial">
        <div className="relative flex min-w-0 flex-1 items-center md:w-64 lg:w-80">
          <Search
            strokeWidth={1.25}
            className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-muted dark:text-[#9A958C]"
          />
          <input
            type="text"
            aria-label="Catalog search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search works, authors, call no..."
            className="h-11 w-full border border-stone-300/80 bg-surface/40 pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-canvas focus:outline-none md:h-8 md:pr-14 dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#F2EFE9] dark:placeholder:text-stone-500 dark:focus:border-accent-dark"
          />
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Open Command Index (⌘K or Ctrl+K)"
            aria-label="Open command palette"
            className={`tabular-mono absolute right-1.5 hidden border border-stone-300/80 bg-canvas px-1.5 py-0.5 text-[10px] text-ink-muted transition-colors hover:border-ink hover:text-ink md:inline-block dark:border-obsidian-border dark:bg-obsidian dark:text-[#9A958C] ${FOCUS_RING}`}
          >
            ⌘K
          </button>
        </div>

        {/* Dark Mode Toggle (Always visible: 44x44 icon on mobile, labeled button on md+) */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-pressed={darkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center border border-stone-300/80 text-ink transition-colors duration-150 hover:border-ink hover:bg-ink hover:text-canvas md:h-8 md:w-auto md:px-2.5 dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] dark:hover:bg-[#F2EFE9] dark:hover:text-obsidian ${FOCUS_RING}`}
        >
          {darkMode ? (
            <Sun strokeWidth={1.5} className="h-4 w-4 md:hidden" />
          ) : (
            <Moon strokeWidth={1.5} className="h-4 w-4 md:hidden" />
          )}
          <span className="swiss-index hidden md:inline">{darkMode ? 'LIGHT' : 'DARK'}</span>
        </button>

        {/* Desktop & Tablet Actions (Hidden on Mobile; moved into Mobile Menu Drawer) */}
        {onOpenSuggestionsClick && (
          <button
            type="button"
            onClick={onOpenSuggestionsClick}
            title="View submitted entry suggestions and Librarian messages"
            aria-label="My Entry Suggestions"
            className={`relative hidden h-8 shrink-0 items-center gap-1.5 border border-stone-300/80 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors duration-150 hover:border-ink md:inline-flex dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] ${FOCUS_RING}`}
          >
            <Inbox strokeWidth={1.25} className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Suggestions</span>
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
          className={`hidden h-8 shrink-0 items-center gap-1 border border-ink bg-ink px-3 text-xs font-medium text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink md:inline-flex dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
        >
          <Plus strokeWidth={1.25} className="h-3.5 w-3.5" />
          <span>{isAdmin ? 'Acquire / Entry' : 'New Entry'}</span>
        </button>

        {isAuthenticated && onLogout ? (
          <div className="hidden items-center gap-2 md:flex">
            {userName && (
              <button
                type="button"
                onClick={() => navigate('/scholar')}
                title={
                  memberId
                    ? `${userName} (${memberId}) — Open User Portal`
                    : `${userName} — Open User Portal`
                }
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 border border-stone-300/80 bg-surface/40 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] ${FOCUS_RING}`}
              >
                <UserIcon strokeWidth={1.25} className="h-3.5 w-3.5 text-accent dark:text-accent-dark" />
                <span className="max-w-[110px] truncate">{userName}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              data-session-guard-bypass="true"
              aria-label="Logout"
              className={`swiss-btn-destructive inline-flex h-8 shrink-0 items-center gap-1.5 px-2.5 text-[10px] ${FOCUS_RING}`}
            >
              <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Logout</span>
            </button>
          </div>
        ) : (
          <div className="hidden items-center gap-2 md:flex">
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
              className={`athena-btn-primary hidden h-8 shrink-0 items-center px-3 text-[10px] xl:inline-flex ${FOCUS_RING}`}
            >
              Join
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
