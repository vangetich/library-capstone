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
  Bell,
  Award,
  Users,
  Sparkles,
  User as UserIcon,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSessionGuard } from '../context/SessionGuardContext';

interface DueAlert {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  dueDate: string;
  severity: 'OVERDUE' | 'DUE_SOON';
  daysDelta: number;
}

interface DueNotificationsPayload {
  overdueCount: number;
  dueSoonCount: number;
  waitlistReadyCount?: number;
  totalAlerts: number;
  alerts: DueAlert[];
  waitlistReady?: Array<{
    id: string;
    bookId: string;
    bookTitle: string;
    bookAuthor: string;
    notifiedAt: string | null;
  }>;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  matchPrefix?: string;
}

export const AppNavbar: React.FC = () => {
  const { user, isAdmin, refreshSession } = useAuth();
  const { beginIntentionalLogout } = useSessionGuard();
  const navigate = useNavigate();
  const location = useLocation();
  const [refreshingSession, setRefreshingSession] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<DueNotificationsPayload | null>(null);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (!user) {
      setNotifications(null);
      setNotifOpen(false);
      return;
    }

    let cancelled = false;
    const fetchNotifications = () => {
      api
        .get('/borrows/me/notifications')
        .then((res) => {
          if (!cancelled) setNotifications(res.data);
        })
        .catch(() => {});
    };

    fetchNotifications();
    const handleRefresh = () => fetchNotifications();
    window.addEventListener('athena:borrows-updated', handleRefresh);
    return () => {
      cancelled = true;
      window.removeEventListener('athena:borrows-updated', handleRefresh);
    };
  }, [user, location.pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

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
    beginIntentionalLogout('/login');
  };

  const handleSessionRefresh = async () => {
    if (refreshingSession) return;
    setRefreshingSession(true);
    try {
      const ok = await refreshSession();
      if (ok) {
        toast.success('Session verified & refreshed');
      } else {
        toast.error('Session expired — please sign in again');
      }
    } finally {
      setRefreshingSession(false);
    }
  };

  const navItems: NavItem[] = [
    {
      to: '/catalog',
      label: 'Catalog',
      icon: <BookOpen className="h-4 w-4" />,
      matchPrefix: '/books',
    },
    {
      to: '/assistant',
      label: 'Librarian AI',
      icon: <Sparkles className="h-4 w-4" />,
    },
    ...(user
      ? [
          {
            to: '/scholar',
            label: 'Scholar Hub',
            icon: <Award className="h-4 w-4" />,
          },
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
          {
            to: '/groups',
            label: 'Study Groups',
            icon: <Users className="h-4 w-4" />,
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
      <header className="sticky top-0 z-30 border-b border-[var(--hairline-rule)] bg-[var(--canvas-primary)]/95 backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/catalog" className="group flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--ink-primary)] text-[var(--canvas-primary)] transition-colors group-hover:border-[var(--accent-olive)] group-hover:bg-[var(--accent-olive)]">
              <BookOpen strokeWidth={1.25} className="h-3.5 w-3.5" />
            </div>
            <div className="flex items-baseline gap-2 leading-none">
              <span className="font-serif text-xl font-medium leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
                AthenaLib
              </span>
              <span className="swiss-index hidden text-[10px] sm:inline">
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
              className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
            >
              <Home strokeWidth={1.25} className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light parchment mode' : 'Obsidian dark mode'}
              className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
            >
              {darkMode ? (
                <Sun strokeWidth={1.25} className="h-3.5 w-3.5" />
              ) : (
                <Moon strokeWidth={1.25} className="h-3.5 w-3.5" />
              )}
            </button>

            {user ? (
              <>
                <div ref={notifContainerRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Circulation due-date notifications"
                    aria-expanded={notifOpen}
                    title="Due-date notices"
                    className={`flex h-8 items-center gap-1.5 border bg-[var(--canvas-primary)] px-2 text-xs transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] ${
                      notifications && notifications.overdueCount > 0
                        ? 'border-[var(--oxblood)] text-[var(--oxblood)]'
                        : notifications && notifications.totalAlerts > 0
                        ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                        : 'border-[var(--hairline-rule)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    <Bell strokeWidth={1.25} className="h-3.5 w-3.5" />
                    {notifications && notifications.totalAlerts > 0 && (
                      <span className="tabular-mono font-mono text-[10px] font-medium">
                        {notifications.totalAlerts}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div
                      role="dialog"
                      aria-label="Due-date notices"
                      className="absolute right-0 top-10 z-50 w-80 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] px-3.5 py-2.5">
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                          CIRCULATION NOTICES
                        </span>
                        <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                          {notifications?.totalAlerts ?? 0} ACTIVE
                        </span>
                      </div>

                      {!notifications ||
                      (notifications.alerts.length === 0 &&
                        (!notifications.waitlistReady ||
                          notifications.waitlistReady.length === 0)) ? (
                        <div className="p-4 text-xs text-[var(--ink-secondary)]">
                          All active loans are within their circulation window.
                        </div>
                      ) : (
                        <ul className="divide-y divide-[var(--hairline-rule)]">
                          {(notifications.waitlistReady || []).map((ready) => (
                            <li key={ready.id} className="bg-[var(--accent-olive)]/[0.04] p-3.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                                  WAITLIST READY · AVAILABLE
                                </span>
                                {ready.notifiedAt && (
                                  <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                                    {new Date(ready.notifiedAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              <Link
                                to={`/books/${ready.bookId}`}
                                onClick={() => setNotifOpen(false)}
                                className="mt-1 block truncate font-serif text-base text-[var(--ink-primary)] hover:underline"
                              >
                                {ready.bookTitle}
                              </Link>
                            </li>
                          ))}
                          {notifications.alerts.map((alert) => (
                            <li key={alert.id} className="p-3.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
                                    alert.severity === 'OVERDUE'
                                      ? 'text-[var(--oxblood)]'
                                      : 'text-[var(--accent-olive)]'
                                  }`}
                                >
                                  {alert.severity === 'OVERDUE'
                                    ? `OVERDUE · ${alert.daysDelta}D`
                                    : `DUE IN ${alert.daysDelta}D`}
                                </span>
                                <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                                  {new Date(alert.dueDate).toLocaleDateString()}
                                </span>
                              </div>
                              <Link
                                to={`/books/${alert.bookId}`}
                                onClick={() => setNotifOpen(false)}
                                className="mt-1 block truncate font-serif text-base text-[var(--ink-primary)] hover:underline"
                              >
                                {alert.bookTitle}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="border-t border-[var(--hairline-rule)] px-3.5 py-2.5">
                        <Link
                          to="/borrows"
                          onClick={() => setNotifOpen(false)}
                          className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)] hover:text-[var(--ink-primary)]"
                        >
                          OPEN BORROW LEDGER →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/scholar"
                  title="Open Scholar Hub"
                  className="flex h-8 items-center gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 text-xs text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-olive)]"
                >
                  <UserIcon strokeWidth={1.25} className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  <span className="font-sans">{user.name}</span>
                  <span className="border-l border-[var(--hairline-rule)] pl-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleSessionRefresh}
                  disabled={refreshingSession}
                  aria-label="Session Refresh"
                  title="Refresh active session without reloading the browser"
                  className="inline-flex h-8 items-center gap-1.5 border border-[var(--hairline-rule)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-olive)] hover:text-[var(--accent-olive)] disabled:opacity-50"
                >
                  <RefreshCw
                    strokeWidth={1.25}
                    className={`h-3 w-3 ${refreshingSession ? 'animate-spin' : ''}`}
                  />
                  <span className="hidden xl:inline">Refresh Session</span>
                </button>
                <button
                  onClick={handleLogout}
                  data-session-guard-bypass="true"
                  className="swiss-btn-destructive h-8 gap-1.5 px-2.5"
                >
                  <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="swiss-btn-ghost h-8 px-3"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="athena-btn-primary h-8 px-3.5"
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
              className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] text-[var(--ink-secondary)]"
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
          className={`fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] transition-transform duration-150 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex h-12 items-center justify-between border-b border-[var(--hairline-rule)] px-5">
            <span className="font-serif text-lg font-medium tracking-[-0.015em] text-[var(--ink-primary)]">
              AthenaLib
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="flex h-7 w-7 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
            >
              <X strokeWidth={1.25} className="h-4 w-4" />
            </button>
          </div>

          <nav aria-label="Mobile primary navigation" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => {
                  const active = isRouteActive(item, isActive);
                  return `flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-olive)] bg-surface/60 text-[var(--ink-primary)] dark:bg-white/[0.04]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:bg-surface/40 hover:text-[var(--ink-primary)] dark:hover:bg-white/[0.02]'
                  }`;
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-[var(--hairline-rule)] p-4">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <UserIcon strokeWidth={1.25} className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
                    <span className="truncate font-medium text-[var(--ink-primary)]">
                      {user.name}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSessionRefresh}
                  disabled={refreshingSession}
                  className="swiss-btn-ghost h-9 w-full gap-2"
                >
                  <RefreshCw
                    strokeWidth={1.25}
                    className={`h-3.5 w-3.5 ${refreshingSession ? 'animate-spin' : ''}`}
                  />
                  Refresh Session
                </button>
                <button
                  onClick={handleLogout}
                  data-session-guard-bypass="true"
                  className="swiss-btn-destructive h-9 w-full gap-2"
                >
                  <LogOut strokeWidth={1.25} className="h-3.5 w-3.5" />
                  Logout ({user.name})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="swiss-btn-ghost h-9"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setDrawerOpen(false)}
                  className="athena-btn-primary h-9"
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
