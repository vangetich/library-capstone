import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, X } from 'lucide-react';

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
  counts: {
    all: number;
    cataloged: number;
    reference: number;
    onDesk: number;
    wishlist: number;
  };
  isAuthenticated: boolean;
  isAdmin: boolean;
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
  counts,
  isAuthenticated,
  isAdmin,
}) => {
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

  const railContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-4 py-5">
      <div className="space-y-7">
        {/* 01 / CLASSICAL TRADITION */}
        <div>
          <p className="swiss-index mb-2.5">01 / CLASSICAL TRADITION</p>
          <ul className="space-y-0.5">
            {TRADITION_ITEMS.map((item) => {
              const active = activeTradition === item.key;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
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
          <p className="swiss-index mb-2.5">03 / PERSONAL FOLIOS</p>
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

      {/* Bottom Session Link */}
      <div className="mt-6 border-t border-stone-300/80 pt-4 dark:border-obsidian-border">
        {isAuthenticated ? (
          <Link
            to="/catalog"
            className="swiss-index block text-ink-muted transition-colors hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]"
          >
            CLASSIC CATALOG VIEW →
          </Link>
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
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px] dark:bg-black/60"
          />
          <aside
            aria-label="Mobile classification rail"
            className="relative z-10 flex h-full w-[260px] flex-col border-r border-stone-300/80 bg-canvas dark:border-obsidian-border dark:bg-obsidian"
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
