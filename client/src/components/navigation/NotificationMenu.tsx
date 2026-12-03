import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import api from '../../api/axios';

export interface DueAlert {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  dueDate: string;
  severity: 'OVERDUE' | 'DUE_SOON';
  daysDelta: number;
}

export interface DueNotificationsPayload {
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

interface NotificationMenuProps {
  enabled: boolean;
  pathname: string;
}

export const NotificationMenu: React.FC<NotificationMenuProps> = ({ enabled, pathname }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<DueNotificationsPayload | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) {
      setNotifications(null);
      setOpen(false);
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
    window.addEventListener('athena:borrows-updated', fetchNotifications);
    window.addEventListener('athena:session-refreshed', fetchNotifications);
    return () => {
      cancelled = true;
      window.removeEventListener('athena:borrows-updated', fetchNotifications);
      window.removeEventListener('athena:session-refreshed', fetchNotifications);
    };
  }, [enabled, pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!enabled) return null;

  const totalAlerts = notifications?.totalAlerts ?? 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Circulation due-date notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Due-date notices"
        className={`flex h-8 items-center gap-1.5 border bg-[var(--canvas-primary)] px-2 text-xs transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-olive)] ${
          totalAlerts > 0
            ? 'border-[var(--oxblood)] text-[var(--oxblood)]'
            : 'border-[var(--hairline-rule)] text-[var(--ink-secondary)]'
        }`}
      >
        <Bell strokeWidth={1.25} className="h-3.5 w-3.5" />
        {totalAlerts > 0 && <span className="tabular-mono font-mono text-[10px]">{totalAlerts}</span>}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Circulation notices"
          className="swiss-modal-enter absolute right-0 top-full z-50 mt-2 w-80 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] pb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              CIRCULATION NOTICES
            </span>
            <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
              {totalAlerts} ACTIVE
            </span>
          </div>

          {!notifications || totalAlerts === 0 ? (
            <p className="py-5 text-center font-mono text-[11px] text-[var(--ink-secondary)]">
              All circulating loans and waitlist holds are current.
            </p>
          ) : (
            <ul className="max-h-72 divide-y divide-[var(--hairline-rule)] overflow-y-auto py-1">
              {notifications.alerts.map((alert) => (
                <li key={alert.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[9px] uppercase tracking-[0.12em] ${
                        alert.severity === 'OVERDUE'
                          ? 'text-[var(--oxblood)]'
                          : 'text-[var(--accent-ochre)]'
                      }`}
                    >
                      {alert.severity === 'OVERDUE' ? 'OVERDUE' : 'DUE SOON'}
                    </span>
                    <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                      {new Date(alert.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 font-serif text-sm text-[var(--ink-primary)]">
                    {alert.bookTitle}
                  </p>
                </li>
              ))}
              {notifications.waitlistReady?.map((wl) => (
                <li key={wl.id} className="py-2.5 text-xs">
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                    WAITLIST READY
                  </span>
                  <p className="mt-1 font-serif text-sm text-[var(--ink-primary)]">
                    {wl.bookTitle}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-2 border-t border-[var(--hairline-rule)] pt-2 text-right">
            <Link
              to="/borrows"
              onClick={() => setOpen(false)}
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-olive)] hover:underline"
            >
              OPEN BORROW LEDGER →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
