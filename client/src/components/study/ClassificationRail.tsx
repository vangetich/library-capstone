import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Plus, User as UserIcon, X } from 'lucide-react';
import { StudyFolio } from '../../types/classical';

export type TraditionFilterKey =
  | 'ALL'
  | 'HELLENIC'
  | 'ROMAN'
  | 'LATE_ANTIQUITY'
  | 'PATRISTIC_BYZANTINE';

export type ReadingStateKey = 'ALL' | 'ON_DESK' | 'CATALOGED' | 'REFERENCE' | 'WISHLIST';

interface ClassificationRailProps {
  open: boolean;
  onCloseMobile: () => void;
  activeTradition: TraditionFilterKey;
  onSelectTradition: (key: TraditionFilterKey) => void;
  activeState: ReadingStateKey;
  onSelectState: (key: ReadingStateKey) => void;
  folios: StudyFolio[];
  activeFolioId: string | null;
  onSelectFolio: (folioId: string | null) => void;
  onCreateFolio: (name: string) => Promise<void> | void;
  onDeleteFolio: (folioId: string) => Promise<void> | void;
  counts: {
    all: number;
    cataloged: number;
    reference: number;
    onDesk: number;
    wishlist: number;
  };
  isAuthenticated: boolean;
  userName?: string | null;
  isAdmin: boolean;
  onAcquireClick?: () => void;
  onLogout?: () => void;
}

const TRADITION_ITEMS: { key: TraditionFilterKey; label: string }[] = [
  { key: 'ALL', label: 'All Works' },
  { key: 'HELLENIC', label: 'Hellenic' },
  { key: 'ROMAN', label: 'Roman' },
  { key: 'LATE_ANTIQUITY', label: 'Late Antiquity' },
  { key: 'PATRISTIC_BYZANTINE', label: 'Patristic & Byzantine' },
];

export const ClassificationRail: React.FC<ClassificationRailProps> = ({
  open,
  onCloseMobile,
  activeTradition,
  onSelectTradition,
  activeState,
  onSelectState,
  folios,
  activeFolioId,
  onSelectFolio,
  onCreateFolio,
  onDeleteFolio,
  counts,
  isAuthenticated,
  userName,
  isAdmin,
  onAcquireClick,
  onLogout,
}) => {
  const navigate = useNavigate();
  const [showNewFolioForm, setShowNewFolioForm] = useState(false);
  const [newFolioName, setNewFolioName] = useState('');
  const [creatingFolio, setCreatingFolio] = useState(false);

  const stateItems: { key: ReadingStateKey; label: string; count?: number }[] = [
    { key: 'ALL', label: 'All States', count: counts.all },
    { key: 'CATALOGED', label: 'Cataloged', count: counts.cataloged },
    { key: 'REFERENCE', label: 'Reference', count: counts.reference },
    ...(isAuthenticated
      ? [
          { key: 'ON_DESK' as ReadingStateKey, label: 'On Desk', count: counts.onDesk },
          { key: 'WISHLIST' as ReadingStateKey, label: 'Wishlist', count: counts.wishlist },
        ]
      : []),
  ];

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolioName.trim();
    if (!trimmed) return;
    setCreatingFolio(true);
    try {
      await onCreateFolio(trimmed);
      setNewFolioName('');
      setShowNewFolioForm(false);
    } finally {
      setCreatingFolio(false);
    }
  };

  const railContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-4 py-5">
      <div className="space-y-7">
        {/* 01 / CLASSICAL TRADITION */}
        <div>
          <p className="swiss-index mb-2.5">01 / CLASSICAL TRADITION</p>
          <ul className="space-y-0.5">
            {TRADITION_ITEMS.map((item) => {
              const active = activeTradition === item.key && !activeFolioId;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFolio(null);
                      onSelectTradition(item.key);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center justify-between border-l-2 py-1.5 pl-2.5 text-left text-xs transition-colors duration-150 ${
                      active
                        ? 'border-accent font-semibold text-ink dark:border-accent-dark dark:text-[#F2EFE9]'
                        : 'border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 02 / READING STATE */}
        <div className="border-t border-stone-300/80 pt-5 dark:border-obsidian-border">
          <p className="swiss-index mb-2.5">02 / READING STATE</p>
          <ul className="space-y-0.5">
            {stateItems.map((item) => {
              const active = activeState === item.key;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectState(item.key);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center justify-between border-l-2 py-1.5 pl-2.5 text-left text-xs transition-colors duration-150 ${
                      active
                        ? 'border-accent font-semibold text-ink dark:border-accent-dark dark:text-[#F2EFE9]'
                        : 'border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && (
                      <span className="tabular-mono text-[11px] text-ink-muted dark:text-[#9A958C]">
                        {item.count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 03 / PERSONAL FOLIOS */}
        <div className="border-t border-stone-300/80 pt-5 dark:border-obsidian-border">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="swiss-index">03 / PERSONAL FOLIOS</p>
            <button
              type="button"
              onClick={() => setShowNewFolioForm((prev) => !prev)}
              aria-label="Create new reading folio"
              className="swiss-index inline-flex items-center gap-0.5 text-[10px] text-accent hover:text-ink dark:text-accent-dark dark:hover:text-[#F2EFE9]"
            >
              <Plus strokeWidth={1.5} className="h-3 w-3" />
              <span>{showNewFolioForm ? 'CLOSE' : 'NEW'}</span>
            </button>
          </div>

          {showNewFolioForm && (
            <form onSubmit={handleCreateSubmit} className="mb-3 space-y-2">
              <input
                type="text"
                value={newFolioName}
                onChange={(e) => setNewFolioName(e.target.value)}
                placeholder="e.g. Stoic Ethics"
                maxLength={80}
                autoFocus
                className="w-full border border-stone-300/80 bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent dark:border-obsidian-border dark:bg-obsidian dark:text-[#F2EFE9] dark:focus:border-accent-dark"
              />
              <button
                type="submit"
                disabled={creatingFolio || !newFolioName.trim()}
                className="athena-btn-primary h-7 w-full text-[11px]"
              >
                {creatingFolio ? 'Creating...' : 'Create Folio'}
              </button>
            </form>
          )}

          {folios.length === 0 ? (
            <p className="text-[11px] leading-relaxed text-ink-muted dark:text-[#9A958C]">
              Curate thematic reading lists across editions.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {folios.map((folio) => {
                const active = activeFolioId === folio.id;
                return (
                  <li key={folio.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFolio(active ? null : folio.id);
                        onCloseMobile();
                      }}
                      className={`flex min-w-0 flex-1 items-center justify-between border-l-2 py-1.5 pl-2.5 text-left text-xs transition-colors duration-150 ${
                        active
                          ? 'border-accent font-semibold text-ink dark:border-accent-dark dark:text-[#F2EFE9]'
                          : 'border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      <span className="truncate pr-2">{folio.name}</span>
                      <span className="tabular-mono shrink-0 text-[11px] text-ink-muted dark:text-[#9A958C]">
                        {folio.bookIds.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFolio(folio.id)}
                      aria-label={`Delete folio ${folio.name}`}
                      className="p-1 text-ink-muted opacity-0 transition-opacity hover:text-[#8C3B32] focus:opacity-100 group-hover:opacity-100 dark:text-[#9A958C] dark:hover:text-[#D97C72]"
                    >
                      <X strokeWidth={1.25} className="h-3 w-3" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 04 / SCHOLARLY LEDGERS */}
        <div className="border-t border-stone-300/80 pt-5 dark:border-obsidian-border">
          <p className="swiss-index mb-2.5">04 / SCHOLARLY LEDGERS</p>
          <ul className="space-y-1.5 text-xs">
            <li>
              <Link
                to="/reading-list"
                className="flex items-center justify-between py-1 text-ink-muted transition-colors hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                <span>Saved Reading List</span>
                <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                to="/borrows"
                className="flex items-center justify-between py-1 text-ink-muted transition-colors hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                <span>Borrow Ledger</span>
                <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                to="/bookings"
                className="flex items-center justify-between py-1 text-ink-muted transition-colors hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                <span>Study Room Spaces</span>
                <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
              </Link>
            </li>
            {isAdmin && (
              <li>
                <Link
                  to="/admin"
                  className="flex items-center justify-between py-1 font-medium text-accent transition-colors hover:text-accent-hover dark:text-accent-dark"
                >
                  <span>Admin Desk</span>
                  <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Mobile Quick Actions (New Entry + Sign In / Account) */}
      <div className="mb-5 space-y-2 border-b border-stone-300/80 pb-4 md:hidden dark:border-obsidian-border">
        {onAcquireClick && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onAcquireClick();
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 border border-ink bg-ink px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-canvas dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian"
          >
            <Plus strokeWidth={1.5} className="h-4 w-4" />
            <span>{isAdmin ? 'Acquire / Entry' : 'New Entry'}</span>
          </button>
        )}

        {isAuthenticated ? (
          <div className="flex flex-col gap-2">
            {userName && (
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  navigate('/scholar');
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-between border border-stone-300/80 px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-ink dark:border-obsidian-border dark:text-[#F2EFE9]"
              >
                <span className="flex items-center gap-2 truncate">
                  <UserIcon strokeWidth={1.5} className="h-4 w-4 text-accent dark:text-accent-dark" />
                  <span className="truncate">{userName}</span>
                </span>
                <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5 shrink-0" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                navigate('/login');
              }}
              className="swiss-btn-ghost min-h-[44px] text-[11px]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                navigate('/register');
              }}
              className="athena-btn-primary min-h-[44px] text-[11px]"
            >
              Join
            </button>
          </div>
        )}
      </div>

      {/* Bottom Session Link */}
      <div className="mt-6 space-y-2.5 border-t border-stone-300/80 pt-4 dark:border-obsidian-border">
        {isAuthenticated ? (
          <>
            <Link
              to="/catalog"
              className="swiss-index block text-ink-muted transition-colors hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
            >
              CLASSIC CATALOG VIEW →
            </Link>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                data-session-guard-bypass="true"
                className="swiss-index block text-[var(--oxblood)] transition-colors hover:underline"
              >
                SIGN OUT OF SESSION →
              </button>
            )}
          </>
        ) : (
          <Link
            to="/login"
            className="swiss-index block text-accent transition-colors hover:text-ink dark:text-accent-dark dark:hover:text-[#F2EFE9]"
          >
            MEMBER SIGN IN →
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Rail (220px) */}
      {open && (
        <aside
          aria-label="Classification rail"
          className="hidden w-[220px] shrink-0 border-r border-stone-300/80 bg-canvas/90 lg:block dark:border-obsidian-border dark:bg-obsidian/90"
        >
          {railContent}
        </aside>
      )}

      {/* Mobile Slide-Over Rail */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="archival-scrim-enter fixed inset-0 bg-ink/40 backdrop-blur-[1px] dark:bg-black/60"
          />
          <aside
            aria-label="Mobile classification rail"
            className="archival-rail-enter relative z-10 flex h-full w-[260px] flex-col border-r border-stone-300/80 bg-canvas dark:border-obsidian-border dark:bg-obsidian"
          >
            <div className="flex h-12 items-center justify-between border-b border-stone-300/80 px-4 dark:border-obsidian-border">
              <span className="swiss-index">CLASSIFICATION</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close rail"
                className="p-1 text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
              >
                <X strokeWidth={1.25} className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{railContent}</div>
          </aside>
        </div>
      )}
    </>
  );
};
