import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, X } from 'lucide-react';

export type AdminTabKey =
  | 'borrows'
  | 'books'
  | 'suggestions'
  | 'bookings'
  | 'users'
  | 'analytics'
  | 'fines';

interface AdminRailProps {
  open: boolean;
  onCloseMobile: () => void;
  activeTab: AdminTabKey;
  onSelectTab: (tab: AdminTabKey) => void;
  counts: {
    pendingBorrows: number;
    activeLoans: number;
    overdueLoans: number;
    books: number;
    pendingSuggestions: number;
    bookings: number;
    users: number;
    unpaidFines: number;
  };
}

interface RailSection {
  index: string;
  title: string;
  items: Array<{
    key: AdminTabKey;
    label: string;
    count?: number;
    alert?: boolean;
  }>;
}

export const AdminRail: React.FC<AdminRailProps> = ({
  open,
  onCloseMobile,
  activeTab,
  onSelectTab,
  counts,
}) => {
  const sections: RailSection[] = [
    {
      index: '01',
      title: 'CIRCULATION',
      items: [
        {
          key: 'borrows',
          label: 'Borrow Requests',
          count: counts.pendingBorrows > 0 ? counts.pendingBorrows : counts.activeLoans,
        },
        {
          key: 'fines',
          label: 'Overdue & Fines',
          count: counts.unpaidFines,
          alert: counts.unpaidFines > 0 || counts.overdueLoans > 0,
        },
      ],
    },
    {
      index: '02',
      title: 'CATALOGING',
      items: [
        {
          key: 'books',
          label: 'Catalog Inventory',
          count: counts.books,
        },
        {
          key: 'suggestions',
          label: 'Archive Suggestions',
          count: counts.pendingSuggestions,
          alert: counts.pendingSuggestions > 0,
        },
      ],
    },
    {
      index: '03',
      title: 'MEMBERS',
      items: [
        {
          key: 'bookings',
          label: 'Room Reservations',
          count: counts.bookings,
        },
        {
          key: 'users',
          label: 'Member Roles',
          count: counts.users,
        },
      ],
    },
    {
      index: '04',
      title: 'SYSTEM',
      items: [
        {
          key: 'analytics',
          label: 'Library Analytics',
        },
      ],
    },
  ];

  const railContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-4 py-5">
      <div className="space-y-6">
        {sections.map((section, idx) => (
          <div
            key={section.title}
            className={idx > 0 ? 'border-t border-[var(--hairline-rule)] pt-5' : ''}
          >
            <p className="mb-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              {section.index} / {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = activeTab === item.key;
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab(item.key);
                        onCloseMobile();
                      }}
                      className={`flex w-full items-center justify-between border-l-2 py-1.5 pl-2.5 text-left text-xs transition-colors duration-150 ${
                        active
                          ? 'border-[var(--accent-olive)] font-semibold text-[var(--ink-primary)]'
                          : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeof item.count === 'number' && (
                        <span
                          className={`tabular-mono font-mono text-[11px] ${
                            item.alert ? 'text-[var(--oxblood)]' : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom Quick Links */}
      <div className="mt-6 space-y-2 border-t border-[var(--hairline-rule)] pt-4">
        <Link
          to="/catalog"
          className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
        >
          <span>Public Catalog</span>
          <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
        </Link>
        <Link
          to="/app"
          className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-olive)] transition-colors hover:text-[var(--ink-primary)]"
        >
          <span>Precision Study</span>
          <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Rail (236px) */}
      {open && (
        <aside
          aria-label="Admin navigation rail"
          className="hidden w-[236px] shrink-0 border-r border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] lg:block"
        >
          {railContent}
        </aside>
      )}

      {/* Mobile Slide-Over Rail */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div onClick={onCloseMobile} className="swiss-scrim archival-scrim-enter fixed inset-0" />
          <aside
            aria-label="Mobile admin navigation rail"
            className="archival-rail-enter relative z-10 flex h-full w-[260px] flex-col border-r border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]"
          >
            <div className="flex h-12 items-center justify-between border-b border-[var(--hairline-rule)] px-4">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                ADMINISTRATION
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close admin rail"
                className="p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
