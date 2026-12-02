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

const STATUS_STYLES: Record<BorrowStatus, { badge: string; label: string }> = {
  PENDING: { badge: 'bg-amber-100 text-amber-800', label: 'Pending Approval' },
  APPROVED: { badge: 'bg-emerald-100 text-emerald-800', label: 'Checked Out (Approved)' },
  REJECTED: { badge: 'bg-rose-100 text-rose-800', label: 'Rejected' },
  RETURNED: { badge: 'bg-slate-100 text-slate-700', label: 'Returned' },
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Borrow Requests</h1>
        <p className="text-sm text-slate-500">
          Track request approvals, due dates, and return checked-out books
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'APPROVED', 'RETURNED', 'REJECTED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              filter === tab
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab === 'ALL' ? `All (${requests.length})` : tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Clock className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">No borrow records</h3>
          <p className="mt-1 text-sm text-slate-500">
            Browse the catalog and request a book to see your borrow status here.
          </p>
          <Link
            to="/catalog"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const style = STATUS_STYLES[req.status];
            return (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {req.book.imageUrl ? (
                      <img
                        src={req.book.imageUrl}
                        alt={req.book.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-400">
                        <BookOpen className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                      >
                        {req.status === 'APPROVED' && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {req.status === 'REJECTED' && <XCircle className="h-3.5 w-3.5" />}
                        {req.status === 'PENDING' && <Clock className="h-3.5 w-3.5" />}
                        {style.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        Requested {new Date(req.requestDate).toLocaleDateString()}
                      </span>
                    </div>

                    <Link
                      to={`/books/${req.book.id}`}
                      className="mt-1 block text-base font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {req.book.title}
                    </Link>
                    <p className="text-xs text-slate-500">{req.book.author}</p>

                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                      {req.dueDate && (
                        <span>
                          <strong>Due Date:</strong>{' '}
                          {new Date(req.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      {req.returnDate && (
                        <span>
                          <strong>Returned:</strong>{' '}
                          {new Date(req.returnDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {req.status === 'APPROVED' && (
                  <button
                    onClick={() => handleReturn(req.id)}
                    disabled={returningId === req.id}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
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