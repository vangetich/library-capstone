import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  RotateCcw,
  BookOpen,
  CalendarPlus,
  AlertTriangle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { BorrowStatus } from '../types';
import { ErrorState } from '../components/ui/StateViews';

interface BorrowItem {
  id: string;
  bookId: string;
  status: BorrowStatus;
  requestDate: string;
  dueDate?: string | null;
  returnDate?: string | null;
  renewalCount?: number;
  lastRenewedAt?: string | null;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    category: string;
    imageUrl?: string;
  };
}

const MAX_RENEWALS = 2;
const DUE_SOON_DAYS = 3;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const STATUS_STYLES: Record<BorrowStatus, { dot: string; label: string }> = {
  PENDING: { dot: 'bg-accent', label: 'Pending Approval' },
  APPROVED: { dot: 'bg-[var(--accent-olive)]', label: 'Checked Out (Approved)' },
  REJECTED: { dot: 'bg-[var(--oxblood)]', label: 'Rejected' },
  RETURNED: { dot: 'border border-[var(--ink-secondary)]', label: 'Returned' },
};

function getLoanUrgency(req: BorrowItem): {
  kind: 'OVERDUE' | 'DUE_SOON' | 'ON_TIME' | null;
  days: number;
} {
  if (req.status !== 'APPROVED' || !req.dueDate) return { kind: null, days: 0 };
  const diffMs = new Date(req.dueDate).getTime() - Date.now();
  if (diffMs < 0) {
    return { kind: 'OVERDUE', days: Math.max(1, Math.ceil(Math.abs(diffMs) / MS_PER_DAY)) };
  }
  const daysRemaining = Math.ceil(diffMs / MS_PER_DAY);
  if (daysRemaining <= DUE_SOON_DAYS) {
    return { kind: 'DUE_SOON', days: daysRemaining };
  }
  return { kind: 'ON_TIME', days: daysRemaining };
}

export const MyBorrowsPage: React.FC = () => {
  const [requests, setRequests] = useState<BorrowItem[]>([]);
  const [finesSummary, setFinesSummary] = useState<{
    dailyRateKes: number;
    totalUnpaidKes: number;
    fines: Array<{ id: string; borrowRequestId: string; daysLate: number; amountKes: number; status: string }>;
  } | null>(null);
  const [filter, setFilter] = useState<'ALL' | BorrowStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [returningId, setReturningId] = useState<string | null>(null);
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBorrows = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [borrowsRes, finesRes] = await Promise.all([
        api.get('/borrows/me'),
        api.get('/borrows/me/fines').catch(() => ({ data: null })),
      ]);
      setRequests(borrowsRes.data.requests);
      setFinesSummary(finesRes.data || null);
    } catch {
      setLoadError('Unable to reach the circulation ledger. Please retry.');
      toast.error('Failed to load borrow history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBorrows();
  }, []);

  const notifyNavbar = () => {
    window.dispatchEvent(new CustomEvent('athena:borrows-updated'));
  };

  const handleReturn = async (requestId: string) => {
    setReturningId(requestId);
    try {
      await api.patch(`/borrows/${requestId}/return`);
      toast.success('Book marked as returned! Inventory updated.');
      await loadBorrows();
      notifyNavbar();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to return book');
    } finally {
      setReturningId(null);
    }
  };

  const handleRenew = async (requestId: string) => {
    setRenewingId(requestId);
    try {
      const res = await api.patch(`/borrows/${requestId}/renew`);
      const nextDue = res.data.borrowRequest?.dueDate
        ? new Date(res.data.borrowRequest.dueDate).toLocaleDateString()
        : '7 days';
      toast.success(`Loan renewed through ${nextDue}`);
      await loadBorrows();
      notifyNavbar();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to renew loan');
    } finally {
      setRenewingId(null);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    setCancellingId(requestId);
    try {
      await api.delete(`/borrows/${requestId}`);
      toast.success('Pending borrow request withdrawn');
      await loadBorrows();
      notifyNavbar();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to cancel request');
    } finally {
      setCancellingId(null);
    }
  };

  const telemetry = useMemo(() => {
    let active = 0;
    let pending = 0;
    let returned = 0;
    const overdue: BorrowItem[] = [];
    const dueSoon: BorrowItem[] = [];

    for (const r of requests) {
      if (r.status === 'APPROVED') {
        active += 1;
        const u = getLoanUrgency(r);
        if (u.kind === 'OVERDUE') overdue.push(r);
        else if (u.kind === 'DUE_SOON') dueSoon.push(r);
      } else if (r.status === 'PENDING') {
        pending += 1;
      } else if (r.status === 'RETURNED') {
        returned += 1;
      }
    }

    return { active, pending, returned, overdue, dueSoon };
  }, [requests]);

  const filteredRequests =
    filter === 'ALL' ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--hairline-rule)] pb-5">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          Circulation Ledger · Personal Record
        </p>
        <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
          My Borrow Requests
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Track request approvals, renew active loans (+7 days, up to {MAX_RENEWALS}×), and return
          checked-out volumes
        </p>
      </div>

      {/* Circulation Telemetry Strip */}
      <section
        aria-label="Circulation Telemetry"
        className="grid grid-cols-2 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      >
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            ACTIVE LOANS
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl font-normal leading-none text-[var(--ink-primary)]">
            {loading ? '—' : telemetry.active}
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            DUE ALERTS
          </p>
          <p
            className={`tabular-mono mt-1.5 font-serif text-3xl font-normal leading-none ${
              telemetry.overdue.length > 0
                ? 'text-[var(--oxblood)]'
                : telemetry.dueSoon.length > 0
                ? 'text-accent dark:text-accent-dark'
                : 'text-[var(--ink-primary)]'
            }`}
          >
            {loading ? '—' : telemetry.overdue.length + telemetry.dueSoon.length}
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            PENDING REVIEW
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl font-normal leading-none text-[var(--ink-primary)]">
            {loading ? '—' : telemetry.pending}
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            RETURNED VOLUMES
          </p>
          <p className="tabular-mono mt-1.5 font-serif text-3xl font-normal leading-none text-[var(--ink-primary)]">
            {loading ? '—' : telemetry.returned}
          </p>
        </div>
      </section>

      {/* Due-Date Notification Banner */}
      {!loading && (telemetry.overdue.length > 0 || telemetry.dueSoon.length > 0) && (
        <div
          role="status"
          className={`border border-[var(--hairline-rule)] border-l-2 bg-[var(--canvas-secondary)] p-4 ${
            telemetry.overdue.length > 0
              ? 'border-l-[var(--oxblood)]'
              : 'border-l-[var(--accent-olive)]'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              strokeWidth={1.25}
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                telemetry.overdue.length > 0
                  ? 'text-[var(--oxblood)]'
                  : 'text-[var(--accent-olive)]'
              }`}
            />
            <div className="space-y-1 text-xs">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                {telemetry.overdue.length > 0
                  ? `ACTION REQUIRED · ${telemetry.overdue.length} OVERDUE LOAN${
                      telemetry.overdue.length > 1 ? 'S' : ''
                    }`
                  : `CIRCULATION NOTICE · ${telemetry.dueSoon.length} LOAN${
                      telemetry.dueSoon.length > 1 ? 'S' : ''
                    } DUE WITHIN ${DUE_SOON_DAYS} DAYS`}
              </p>
              <p className="text-[var(--ink-secondary)]">
                {telemetry.overdue.length > 0
                  ? 'Overdue volumes should be marked returned promptly to restore stack availability.'
                  : 'Renew eligible volumes below to extend your loan window by 7 days.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Outstanding Fines Banner (KES 50/day) */}
      {!loading && finesSummary && finesSummary.totalUnpaidKes > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 border border-[var(--hairline-rule)] border-l-2 border-l-[var(--oxblood)] bg-[var(--canvas-secondary)] p-4"
        >
          <div className="space-y-1 text-xs">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--oxblood)]">
              OUTSTANDING OVERDUE FINES · KES {finesSummary.dailyRateKes} / DAY LATE
            </p>
            <p className="text-[var(--ink-secondary)]">
              Return overdue volumes promptly and settle accrued fines at the circulation desk.
            </p>
          </div>
          <span className="tabular-mono font-serif text-2xl text-[var(--oxblood)]">
            KES {finesSummary.totalUnpaidKes.toLocaleString()}
          </span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-[var(--hairline-rule)]">
        {(['ALL', 'PENDING', 'APPROVED', 'RETURNED', 'REJECTED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
              filter === tab
                ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {tab === 'ALL' ? `All (${requests.length})` : tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse bg-surface/40" />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState
          title="Circulation Ledger Unavailable"
          message={loadError}
          onRetry={loadBorrows}
        />
      ) : filteredRequests.length === 0 ? (
        <div className="athena-card p-12 text-center">
          <Clock strokeWidth={1.25} className="mx-auto h-8 w-8 text-[var(--ink-secondary)]/50" />
          <h3 className="mt-3 font-serif text-2xl font-normal text-[var(--ink-primary)]">
            No circulation records in this ledger
          </h3>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Browse the catalog and request a volume to record a loan here.
          </p>
          <Link to="/catalog" className="athena-btn-primary mt-5 h-10">
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
          {filteredRequests.map((req) => {
            const style = STATUS_STYLES[req.status];
            const urgency = getLoanUrgency(req);
            const renewalsUsed = req.renewalCount ?? 0;
            const canRenew =
              req.status === 'APPROVED' &&
              renewalsUsed < MAX_RENEWALS &&
              urgency.kind !== 'OVERDUE';

            return (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-4 p-5 transition-colors duration-150 hover:bg-surface/40 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-14 shrink-0 overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
                    {req.book.imageUrl ? (
                      <img
                        src={req.book.imageUrl}
                        alt={req.book.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[var(--ink-secondary)]/50">
                        <BookOpen strokeWidth={1.25} className="h-5 w-5" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
                        <span className={`h-1.5 w-1.5 ${style.dot}`} />
                        {style.label}
                      </span>

                      {urgency.kind === 'OVERDUE' && (
                        <span className="tabular-mono border border-[var(--oxblood)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--oxblood)]">
                          OVERDUE {urgency.days}D · KES {urgency.days * (finesSummary?.dailyRateKes ?? 50)}
                        </span>
                      )}
                      {urgency.kind === 'DUE_SOON' && (
                        <span className="tabular-mono border border-accent px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-accent dark:border-accent-dark dark:text-accent-dark">
                          DUE IN {urgency.days}D
                        </span>
                      )}

                      <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                        Requested {new Date(req.requestDate).toLocaleDateString()}
                      </span>
                    </div>

                    <Link
                      to={`/books/${req.book.id}`}
                      className="mt-1.5 block font-serif text-xl font-normal leading-snug tracking-[-0.01em] text-[var(--ink-primary)] hover:underline"
                    >
                      {req.book.title}
                    </Link>
                    <p className="text-xs text-[var(--ink-secondary)]">{req.book.author}</p>

                    <div className="tabular-mono mt-2 flex flex-wrap gap-4 font-mono text-[11px] text-[var(--ink-secondary)]">
                      {req.dueDate && (
                        <span>
                          Due: {new Date(req.dueDate).toLocaleDateString()}
                          {urgency.kind === 'ON_TIME' ? ` (${urgency.days}d left)` : ''}
                        </span>
                      )}
                      {req.status === 'APPROVED' && (
                        <span>
                          Renewals: {renewalsUsed} / {MAX_RENEWALS}
                        </span>
                      )}
                      {req.returnDate && (
                        <span>Returned: {new Date(req.returnDate).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Loan Actions */}
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {req.status === 'APPROVED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRenew(req.id)}
                        disabled={!canRenew || renewingId === req.id}
                        title={
                          urgency.kind === 'OVERDUE'
                            ? 'Overdue loans cannot be self-renewed'
                            : renewalsUsed >= MAX_RENEWALS
                            ? 'Maximum renewals reached'
                            : 'Extend due date by 7 days'
                        }
                        className="swiss-btn-ghost h-10 gap-1.5 px-3.5 text-xs disabled:opacity-45"
                      >
                        <CalendarPlus strokeWidth={1.25} className="h-3.5 w-3.5" />
                        {renewingId === req.id
                          ? 'Renewing...'
                          : renewalsUsed >= MAX_RENEWALS
                          ? 'Max Renewed'
                          : 'Renew (+7d)'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReturn(req.id)}
                        disabled={returningId === req.id}
                        className="athena-btn-primary h-10 gap-2 px-4"
                      >
                        <RotateCcw strokeWidth={1.25} className="h-3.5 w-3.5" />
                        {returningId === req.id ? 'Returning...' : 'Mark Returned'}
                      </button>
                    </>
                  )}

                  {req.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleCancelRequest(req.id)}
                      disabled={cancellingId === req.id}
                      className="swiss-btn-destructive h-9 gap-1.5 px-3 text-xs"
                    >
                      <X strokeWidth={1.25} className="h-3.5 w-3.5" />
                      {cancellingId === req.id ? 'Withdrawing...' : 'Withdraw'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
