import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Bookmark,
  Calendar,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

interface SecondaryNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const SECONDARY_NAV_ITEMS: SecondaryNavItem[] = [
  {
    to: '/assistant',
    label: 'Librarian AI',
    icon: <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
  {
    to: '/scholar',
    label: 'Scholar Hub',
    icon: <Award strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
  {
    to: '/reading-list',
    label: 'Reading List',
    icon: <Bookmark strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
  {
    to: '/borrows',
    label: 'My Borrows',
    icon: <BookOpen strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
  {
    to: '/bookings',
    label: 'Space Booking',
    icon: <Calendar strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
  {
    to: '/groups',
    label: 'Study Groups',
    icon: <Users strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
  {
    to: '/admin',
    label: 'Admin Dashboard',
    icon: <ShieldCheck strokeWidth={1.25} className="h-3.5 w-3.5" />,
  },
];

export const AdminSecondaryNav: React.FC = () => {
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const activeItem =
    SECONDARY_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) ??
    SECONDARY_NAV_ITEMS[SECONDARY_NAV_ITEMS.length - 1];

  useEffect(() => {
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  return (
    <nav
      aria-label="Workspace secondary navigation"
      className="z-20 shrink-0 border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45"
    >
      {/* Desktop: Center-aligned horizontal hairline navigation */}
      <div className="mx-auto hidden max-w-7xl flex-wrap items-center justify-center gap-1 px-4 lg:flex">
        {SECONDARY_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `relative inline-flex items-center gap-1.5 px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
                isActive
                  ? 'text-[var(--ink-primary)] after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-[var(--accent-olive)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>

      {/* Smaller screens: Center-aligned responsive dropdown menu */}
      <div
        ref={dropdownRef}
        className="relative flex items-center justify-center px-3 py-2 lg:hidden"
      >
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={dropdownOpen}
          aria-label="Workspace sections menu"
          className="flex w-full max-w-sm items-center justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3.5 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)] transition-colors hover:border-[var(--ink-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            {activeItem.icon}
            <span>{activeItem.label}</span>
          </span>
          <ChevronDown
            strokeWidth={1.25}
            className={`h-3.5 w-3.5 text-[var(--ink-secondary)] transition-transform duration-150 ${
              dropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {dropdownOpen && (
          <div
            role="menu"
            aria-label="Workspace navigation links"
            className="swiss-modal-enter absolute left-1/2 top-full z-40 mt-px w-[calc(100%-1.5rem)] max-w-sm -translate-x-1/2 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]"
          >
            {SECONDARY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
                    isActive
                      ? 'bg-[var(--canvas-secondary)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-secondary)]/60 hover:text-[var(--ink-primary)]'
                  }`
                }
              >
                <span className="inline-flex items-center gap-2">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {location.pathname.startsWith(item.to) && (
                  <span className="h-1.5 w-1.5 bg-[var(--accent-olive)]" />
                )}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
};
