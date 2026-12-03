import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, CheckCircle2, XCircle, RotateCcw, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { BorrowStatus } from '../types';

interface BorrowItem {
  id: string;
  bookId: string;
  status: BorrowStatus;
  requestDate: string;
  dueDate?: string | null;
  returnDate?: string | null;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    category: string;
    imageUrl?: string;
  };
}

const STATUS_STYLES: Record<BorrowStatus, { dot: string; label: string }> = {
  PENDING: { dot: 'bg-accent', label: 'Pending Approval' },
  APPROVED: { dot: 'bg-[var(--accent-olive)]', label: 'Checked Out (Approved)' },
  REJECTED: { dot: 'bg-[var(--oxblood)]', label: 'Rejected' },
  RETURNED: { dot: 'border border-[var(--ink-secondary)]', label: 'Returned' },
};

export const MyBorrowsPage: React.FC = () => {
  const [requests, setRequests] = useState<BorrowItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | BorrowStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [returningId, setReturningId] = useState<string | null>(null);

  const loadBorrows = async () => {
    try {
      const res = await api.get('/borrows/me');
      setRequests(res.data.requests);
    } catch {
      toast.error('Failed to load borrow history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBorrows();
  }, []);

  const handleReturn = async (requestId: string) => {
    setReturningId(requestId);
    try {
      await api.patch(`/borrows/${requestId}/return`);
      toast.success('Book marked as returned! Inventory updated.');
      await loadBorrows();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to return book');
    } finally {
      setReturningId(null);
    }
  };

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
          Track request approvals, due dates, and return checked-out books
        </p>
      </div>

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
                        <span>Due: {new Date(req.dueDate).toLocaleDateString()}</span>
                      )}
                      {req.returnDate && (
                        <span>Returned: {new Date(req.returnDate).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>

                {req.status === 'APPROVED' && (
                  <button
                    onClick={() => handleReturn(req.id)}
                    disabled={returningId === req.id}
                    className="athena-btn-primary h-10 gap-2 px-4"
                  >
                    <RotateCcw strokeWidth={1.25} className="h-3.5 w-3.5" />
                    {returningId === req.id ? 'Returning...' : 'Mark Returned'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};