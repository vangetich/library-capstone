import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, LogOut, ShieldAlert, X } from 'lucide-react';
import { useAuth } from './AuthContext';

interface PendingExit {
  destination: string;
  external: boolean;
}

interface SessionGuardContextType {
  /** Request leaving the active session environment; opens the 2-step warning modal if signed in. */
  requestSessionExit: (destination: string, external?: boolean) => void;
  /** Perform an intentional logout (e.g. dedicated Logout button) without triggering the exit warning. */
  beginIntentionalLogout: (redirectTo?: string) => void;
  /** Whether the session boundary guard is currently armed. */
  isGuarded: boolean;
}

const EXIT_BOUNDARY_PATHS = new Set(['/', '/login', '/register']);

const SessionGuardContext = createContext<SessionGuardContextType | undefined>(undefined);

export const SessionGuardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [pendingExit, setPendingExit] = useState<PendingExit | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  const allowExitRef = useRef(false);
  const wasOnSafeRouteRef = useRef(false);
  const lastSafePathRef = useRef<string>('/catalog');

  const isGuarded = Boolean(user && !loading);

  // Reset exit flags when user signs out completely
  useEffect(() => {
    if (!user) {
      allowExitRef.current = false;
      wasOnSafeRouteRef.current = false;
      setPendingExit(null);
      setStep(1);
    }
  }, [user]);

  // Track safe in-session route and intercept Back/Forward into exit-boundary routes
  useEffect(() => {
    if (!isGuarded || allowExitRef.current) return;

    const currentFullPath = `${location.pathname}${location.search}${location.hash}`;

    if (!EXIT_BOUNDARY_PATHS.has(location.pathname)) {
      lastSafePathRef.current = currentFullPath;
      wasOnSafeRouteRef.current = true;
      return;
    }

    // Authenticated user landed on /, /login, or /register (e.g. browser Back/Forward or direct URL)
    const fallbackRoute = wasOnSafeRouteRef.current ? lastSafePathRef.current : '/catalog';

    navigate(fallbackRoute, { replace: true });

    if (wasOnSafeRouteRef.current) {
      setStep(1);
      setPendingExit({ destination: currentFullPath, external: false });
    }
  }, [isGuarded, isAdmin, location.pathname, location.search, location.hash, navigate]);

  // Intercept clicks on any <a> / <Link> pointing to homepage (/), auth entry routes, or external URLs
  useEffect(() => {
    if (!isGuarded) return;

    const handleDocumentClick = (e: MouseEvent) => {
      if (allowExitRef.current) return;
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Allow explicit bypass elements (such as Logout button or modal controls)
      if (target.closest('[data-session-guard-bypass="true"]')) return;

      const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      const isExternal = parsed.origin !== window.location.origin;
      const isExitRoute = !isExternal && EXIT_BOUNDARY_PATHS.has(parsed.pathname);

      if (isExternal || isExitRoute) {
        e.preventDefault();
        e.stopPropagation();
        setStep(1);
        setPendingExit({
          destination: isExternal ? parsed.href : `${parsed.pathname}${parsed.search}${parsed.hash}`,
          external: isExternal,
        });
      }
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [isGuarded]);

  // Guard against browser Refresh / Reload / Tab close while an active session is open
  useEffect(() => {
    if (!isGuarded) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowExitRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isGuarded]);

  // Escape key closes the modal and keeps user in session
  useEffect(() => {
    if (!pendingExit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingExit(null);
        setStep(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingExit]);

  const requestSessionExit = useCallback(
    (destination: string, external = false) => {
      if (!isGuarded) {
        if (external) {
          window.location.assign(destination);
        } else {
          navigate(destination);
        }
        return;
      }
      setStep(1);
      setPendingExit({ destination, external });
    },
    [isGuarded, navigate]
  );

  const beginIntentionalLogout = useCallback(
    (redirectTo = '/login') => {
      allowExitRef.current = true;
      setPendingExit(null);
      setStep(1);
      logout();
      navigate(redirectTo, { replace: true });
    },
    [logout, navigate]
  );

  const handleConfirmLogoutAndLeave = () => {
    if (!pendingExit) return;
    const target = pendingExit;
    allowExitRef.current = true;
    setPendingExit(null);
    setStep(1);
    if (target.external) {
      logout();
      window.location.assign(target.destination);
    } else {
      localStorage.removeItem('library_token');
      localStorage.removeItem('library_user');
      navigate(target.destination, { replace: true });
      setTimeout(() => logout(), 50);
    }
  };

  const handleStayInSession = () => {
    setPendingExit(null);
    setStep(1);
  };

  return (
    <SessionGuardContext.Provider
      value={{
        requestSessionExit,
        beginIntentionalLogout,
        isGuarded,
      }}
    >
      {children}

      {pendingExit && user && (
        <div
          className="swiss-scrim archival-scrim-enter fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={handleStayInSession}
          data-session-guard-bypass="true"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-guard-title"
            onClick={(e) => e.stopPropagation()}
            className="swiss-modal-enter w-full max-w-lg border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[var(--hairline-rule)] pb-4">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-oxblood)]">
                  <ShieldAlert strokeWidth={1.35} className="h-3.5 w-3.5" />
                  {step === 1
                    ? 'STEP 01 / SESSION BOUNDARY WARNING'
                    : 'STEP 02 / CONFIRM SESSION TERMINATION'}
                </p>
                <h2
                  id="session-guard-title"
                  className="mt-2 font-serif text-2xl font-normal leading-[1.15] text-[var(--ink-primary)]"
                >
                  {step === 1 ? 'Active Session Protection' : 'Sign Out Before Leaving'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleStayInSession}
                aria-label="Stay in active session"
                className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                <X strokeWidth={1.25} className="h-4 w-4" />
              </button>
            </div>

            {/* Active Session Identity Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  ACTIVE ENVIRONMENT
                </p>
                <p className="truncate font-sans text-xs font-medium text-[var(--ink-primary)]">
                  {user.name} · {user.email}
                </p>
              </div>
              <span
                className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                  isAdmin
                    ? 'border-[var(--accent-oxblood)] text-[var(--accent-oxblood)]'
                    : 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                }`}
              >
                {isAdmin ? 'ADMIN SESSION' : 'MEMBER SESSION'}
              </span>
            </div>

            {/* Step Body */}
            {step === 1 ? (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  You attempted to navigate outside your authenticated workspace to{' '}
                  <code className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink-primary)]">
                    {pendingExit.destination}
                  </code>
                  .
                </p>
                <div className="flex items-start gap-2.5 border-l-2 border-[var(--accent-ochre)] bg-[var(--canvas-secondary)]/60 px-3.5 py-2.5 text-xs text-[var(--ink-primary)]">
                  <AlertTriangle strokeWidth={1.35} className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ochre)]" />
                  <p>
                    Leaving an active session via homepage links, browser Back/Forward, or browser
                    reload can cause session creep. Use the in-app{' '}
                    <span className="font-mono uppercase tracking-[0.06em]">Refresh Session</span>{' '}
                    control while working, or sign out first before exiting.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  Confirming below will sign out of{' '}
                  <span className="font-medium text-[var(--ink-primary)]">{user.email}</span>,
                  clear your active session token from this browser, and redirect safely to{' '}
                  <code className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink-primary)]">
                    {pendingExit.destination}
                  </code>
                  .
                </p>
              </div>
            )}

            {/* Step Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-rule)] pt-4">
              {step === 1 ? (
                <>
                  <button
                    type="button"
                    onClick={handleStayInSession}
                    className="swiss-btn-ghost h-10"
                  >
                    Stay in Session
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="swiss-btn-primary h-10 gap-2 px-5"
                  >
                    Proceed to Sign-Out
                    <ArrowRight strokeWidth={1.35} className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="swiss-btn-ghost h-10"
                  >
                    Back
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStayInSession}
                      className="swiss-btn-ghost h-10"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmLogoutAndLeave}
                      className="swiss-btn-destructive h-10 gap-2 px-5"
                    >
                      <LogOut strokeWidth={1.35} className="h-3.5 w-3.5" />
                      Sign Out & Leave Session
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </SessionGuardContext.Provider>
  );
};

export const useSessionGuard = (): SessionGuardContextType => {
  const context = useContext(SessionGuardContext);
  if (!context) {
    throw new Error('useSessionGuard must be used within a SessionGuardProvider');
  }
  return context;
};
