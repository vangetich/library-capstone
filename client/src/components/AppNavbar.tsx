import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bookmark,
  Calendar,
  Clock,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Home,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  matchPrefix?: string;
}

export const AppNavbar: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('athena_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('athena_theme', 'light');
    }
  }, [darkMode]);

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Close drawer on Escape and lock body scroll while open
  useEffect(() => {
    if (!drawerOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const handleLogout = () => {
    setDrawerOpen(false);
    logout();
    navigate('/login');
  };

  const navItems: NavItem[] = [
    {
      to: '/catalog',
      label: 'Catalog',
      icon: <BookOpen className="h-4 w-4" />,
      matchPrefix: '/books',
    },
    ...(user
      ? [
          {
            to: '/reading-list',
            label: 'Reading List',
            icon: <Bookmark className="h-4 w-4" />,
          },
          {
            to: '/borrows',
            label: 'My Borrows',
            icon: <Clock className="h-4 w-4" />,
          },
          {
            to: '/bookings',
            label: 'Space Booking',
            icon: <Calendar className="h-4 w-4" />,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            to: '/admin',
            label: 'Admin Dashboard',
            icon: <ShieldCheck className="h-4 w-4 text-bronze dark:text-bronze-light" />,
          },
        ]
      : []),
  ];

  const isRouteActive = (item: NavItem, navLinkActive: boolean) =>
    navLinkActive ||
    Boolean(item.matchPrefix && location.pathname.startsWith(item.matchPrefix));

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-rule bg-canvas/90 backdrop-blur-md transition-colors duration-200 dark:border-obsidian-border dark:bg-obsidian/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/catalog" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule bg-ink text-canvas transition-colors group-hover:border-accent group-hover:bg-accent dark:border-obsidian-border dark:bg-obsidian-surface dark:text-accent-dark">
              <BookOpen strokeWidth={1.25} className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-serif text-xl font-medium leading-[1.12] tracking-[-0.015em] text-ink dark:text-[#F2EFE9]">
                Athena<span className="text-accent dark:text-accent-dark">Lib</span>
              </span>
              <span className="swiss-index text-[10px]">
                Archive &amp; Study
              </span>
            </div>
          </Link>

          {/* Desktop Navigation with 1px Attic Olive / Bronze Active Indicator */}
          <nav aria-label="Primary navigation" className="hidden h-full items-center gap-1 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => {
                  const active = isRouteActive(item, isActive);
                  return `relative flex h-full items-center gap-2 px-3.5 text-sm font-medium transition-colors after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:transition-opacity after:duration-150 ${
                    active
                      ? 'text-ink after:bg-olive after:opacity-100 dark:text-[#F2EFE9] dark:after:bg-accent-dark'
                      : 'text-ink-muted after:bg-olive/40 after:opacity-0 hover:text-ink hover:after:opacity-60 dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
                  }`;
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Desktop Right Controls */}
          <div className="hidden items-center gap-2 md:flex">
            <Link
              to="/"
              aria-label="Go to landing page"
              title="Landing page"
              className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule bg-canvas text-ink-muted transition-colors hover:border-ink hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#9A958C] dark:hover:border-[#F2EFE9] dark:hover:text-[#F2EFE9]"
            >
              <Home strokeWidth={1.25} className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light parchment mode' : 'Obsidian dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule bg-canvas text-ink-muted transition-colors hover:border-ink hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#9A958C] dark:hover:border-[#F2EFE9] dark:hover:text-[#F2EFE9]"
            >
              {darkMode ? (
                <Sun strokeWidth={1.25} className="h-4 w-4" />
              ) : (
                <Moon strokeWidth={1.25} className="h-4 w-4" />
              )}
            </button>

            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-full border border-stonehair bg-white/80 px-3 py-1.5 text-xs font-medium text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-stone-200">
                  <UserIcon className="h-3.5 w-3.5 text-bronze dark:text-bronze-light" />
                  <span>{user.name}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      isAdmin
                        ? 'bg-bronze/20 text-bronze-dark dark:bg-bronze/25 dark:text-bronze-light'
                        : 'bg-stone-200/80 text-ink-muted dark:bg-white/10 dark:text-stone-300'
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 rounded-lg border border-stonehair px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-obsidian-border dark:text-stone-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-stone-200/60 hover:text-ink dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-[#F5F1EA]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-parchment shadow-sm transition-colors hover:bg-bronze-dark dark:bg-bronze dark:text-obsidian dark:hover:bg-bronze-light"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/"
              aria-label="Go to landing page"
              title="Landing page"
              className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule bg-canvas text-ink-muted dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#9A958C]"
            >
              <Home strokeWidth={1.25} className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule bg-canvas text-ink-muted dark:border-obsidian-border dark:bg-obsidian-surface dark:text-[#9A958C]"
            >
              {darkMode ? (
                <Sun strokeWidth={1.25} className="h-4 w-4" />
              ) : (
                <Moon strokeWidth={1.25} className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-rule text-ink-muted transition-colors hover:border-ink hover:text-ink dark:border-obsidian-border dark:text-[#9A958C]"
            >
              {drawerOpen ? (
                <X strokeWidth={1.25} className="h-4 w-4" />
              ) : (
                <Menu strokeWidth={1.25} className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Accessible Mobile Slide-Over Drawer */}
      <div
        className={`fixed inset-0 z-40 transition-all duration-300 md:hidden ${
          drawerOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
        aria-hidden={!drawerOpen}
      >
        {/* Backdrop Scrim */}
        <div
          onClick={() => setDrawerOpen(false)}
          className={`fixed inset-0 bg-ink/35 backdrop-blur-[2px] transition-opacity duration-300 dark:bg-black/60 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Slide-Over Panel */}
        <aside
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className={`fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-stonehair bg-[#FAF8F5]/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out dark:border-obsidian-border dark:bg-[#0F1115]/95 ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-stonehair px-5 dark:border-obsidian-border">
            <span className="font-serif text-lg font-bold tracking-wide text-ink dark:text-[#F5F1EA]">
              Athena<span className="text-bronze dark:text-bronze-light">Lib</span>
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-stone-200/60 hover:text-ink dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-[#F5F1EA]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Mobile primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => {
                  const active = isRouteActive(item, isActive);
                  return `flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-bronze bg-bronze/10 text-ink dark:border-bronze-light dark:bg-bronze/15 dark:text-[#F5F1EA]'
                      : 'border-transparent text-ink-muted hover:bg-stone-200/50 hover:text-ink dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-[#F5F1EA]'
                  }`;
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-stonehair p-4 dark:border-obsidian-border">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-stonehair bg-white/80 px-3 py-2 text-xs dark:border-obsidian-border dark:bg-obsidian-surface">
                  <div className="flex items-center gap-2 truncate">
                    <UserIcon className="h-3.5 w-3.5 shrink-0 text-bronze dark:text-bronze-light" />
                    <span className="truncate font-medium text-ink dark:text-stone-200">
                      {user.name}
                    </span>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      isAdmin
                        ? 'bg-bronze/20 text-bronze-dark dark:bg-bronze/25 dark:text-bronze-light'
                        : 'bg-stone-200/80 text-ink-muted dark:bg-white/10 dark:text-stone-300'
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                >
                  <LogOut className="h-4 w-4" />
                  Logout ({user.name})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg border border-stonehair py-2 text-center text-sm font-medium text-ink transition-colors hover:border-bronze/50 dark:border-obsidian-border dark:text-[#F5F1EA]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg bg-ink py-2 text-center text-sm font-medium text-parchment transition-colors hover:bg-bronze-dark dark:bg-bronze dark:text-obsidian dark:hover:bg-bronze-light"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
};
