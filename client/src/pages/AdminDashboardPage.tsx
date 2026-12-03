import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Users,
  Clock,
  Calendar,
  Check,
  X,
  Plus,
  Pencil,
  Trash2,
  Shield,
  Sparkles,
  Search,
  BarChart3,
  Banknote,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book, Role, BorrowStatus, BookingStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, Select, Textarea, extractFieldErrors } from '../components/ui/FormControls';
import {
  LibraryAnalyticsPanel,
  LibraryAnalyticsPayload,
} from '../components/admin/LibraryAnalyticsPanel';
import { FinesLedgerPanel, AdminFinesPayload } from '../components/admin/FinesLedgerPanel';

type Tab = 'borrows' | 'books' | 'bookings' | 'users' | 'analytics' | 'fines';
type BookMetadataFilter = 'ALL' | 'MISSING_COVER' | 'MISSING_SYNOPSIS';

interface MetadataCoverage {
  totalBooks: number;
  withCover: number;
  missingCover: number;
  withDescription: number;
  withPublisher: number;
  withPublicationYear: number;
  withCallNumber: number;
}

const BOOK_CATEGORIES = [
  'Programming',
  'Software Architecture',
  'Classics',
  'Fiction',
  'Historical Fiction',
  'Fantasy',
  'Science Fiction',
  'Mystery & Thriller',
  'Biography',
  'History',
  'Science',
  'Philosophy',
  'Psychology',
  'Self-Development',
];

export const AdminDashboardPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('borrows');

  const [borrows, setBorrows] = useState<any[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [coverage, setCoverage] = useState<MetadataCoverage | null>(null);
  const [analytics, setAnalytics] = useState<LibraryAnalyticsPayload | null>(null);
  const [finesData, setFinesData] = useState<AdminFinesPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [bookSearch, setBookSearch] = useState('');
  const [bookMetaFilter, setBookMetaFilter] = useState<BookMetadataFilter>('ALL');
  const [visibleBooksCount, setVisibleBooksCount] = useState(50);
  const [lookingUpNew, setLookingUpNew] = useState(false);
  const [lookingUpEdit, setLookingUpEdit] = useState(false);
  const [enrichingBookId, setEnrichingBookId] = useState<string | null>(null);
  const [batchEnriching, setBatchEnriching] = useState(false);

  const [showAddBook, setShowAddBook] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [editBookErrors, setEditBookErrors] = useState<Record<string, string>>({});
  const [savingEditBook, setSavingEditBook] = useState(false);
  const [editBookForm, setEditBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Programming',
    publisher: '',
    publicationYear: '',
    translator: '',
    callNumber: '',
    description: '',
    imageUrl: '',
    totalCopies: 1,
    availableCopies: 1,
  });
  const [pendingDeleteBook, setPendingDeleteBook] = useState<Book | null>(null);
  const [pendingCancelBooking, setPendingCancelBooking] = useState<any | null>(null);
  const [bookErrors, setBookErrors] = useState<Record<string, string>>({});
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Programming',
    publisher: '',
    publicationYear: '',
    translator: '',
    callNumber: '',
    description: '',
    imageUrl: '',
    totalCopies: 3,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [borrowsRes, booksRes, bookingsRes, usersRes, coverageRes, analyticsRes, finesRes] =
        await Promise.all([
          api.get('/borrows'),
          api.get('/books'),
          api.get('/bookings'),
          api.get('/admin/users'),
          api.get('/admin/books/coverage').catch(() => ({ data: { coverage: null } })),
          api.get('/admin/analytics').catch(() => ({ data: null })),
          api.get('/admin/fines').catch(() => ({ data: null })),
        ]);
      setBorrows(borrowsRes.data.requests);
      setBooks(booksRes.data.books);
      setBookings(bookingsRes.data.bookings);
      setUsers(usersRes.data.users);
      setCoverage(coverageRes.data.coverage || null);
      setAnalytics(analyticsRes.data || null);
      setFinesData(finesRes.data || null);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleBorrowDecision = async (id: string, action: 'approve' | 'reject') => {
    try {
      await api.patch(`/borrows/${id}/${action}`);
      toast.success(`Borrow request ${action}d`);
      await loadAll();
      window.dispatchEvent(new CustomEvent('athena:borrows-updated'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
    }
  };

  const handleAdminRenewBorrow = async (id: string) => {
    try {
      const res = await api.patch(`/borrows/${id}/renew`);
      const nextDue = res.data.borrowRequest?.dueDate
        ? new Date(res.data.borrowRequest.dueDate).toLocaleDateString()
        : '+7 days';
      toast.success(`Loan extended to ${nextDue}`);
      await loadAll();
      window.dispatchEvent(new CustomEvent('athena:borrows-updated'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to renew loan');
    }
  };

  const handleAdminReturnBorrow = async (id: string) => {
    try {
      await api.patch(`/borrows/${id}/return`);
      toast.success('Volume marked returned and inventory restored');
      await loadAll();
      window.dispatchEvent(new CustomEvent('athena:borrows-updated'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to mark loan returned');
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!newBook.title.trim()) errors.title = 'Title is required.';
    if (!newBook.author.trim()) errors.author = 'Author is required.';
    if (newBook.isbn.trim().length < 4) errors.isbn = 'ISBN must be at least 4 characters.';
    if (Number(newBook.totalCopies) < 1) errors.totalCopies = 'At least 1 copy is required.';
    if (Object.keys(errors).length > 0) {
      setBookErrors(errors);
      return;
    }

    setBookErrors({});
    try {
      await api.post('/admin/books', {
        title: newBook.title.trim(),
        author: newBook.author.trim(),
        isbn: newBook.isbn.trim(),
        category: newBook.category,
        publisher: newBook.publisher.trim() || undefined,
        publicationYear: newBook.publicationYear.trim()
          ? Number(newBook.publicationYear)
          : undefined,
        translator: newBook.translator.trim() || undefined,
        callNumber: newBook.callNumber.trim() || undefined,
        description: newBook.description.trim() || undefined,
        imageUrl: newBook.imageUrl.trim(),
        totalCopies: Number(newBook.totalCopies),
      });
      toast.success('Book added to catalog');
      setShowAddBook(false);
      setNewBook({
        title: '',
        author: '',
        isbn: '',
        category: 'Programming',
        publisher: '',
        publicationYear: '',
        translator: '',
        callNumber: '',
        description: '',
        imageUrl: '',
        totalCopies: 3,
      });
      await loadAll();
    } catch (err: any) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) setBookErrors(serverFields);
      toast.error(err.response?.data?.message || 'Failed to create book');
    }
  };

  const handleLookupNewBook = async () => {
    if (!newBook.isbn.trim() && !newBook.title.trim()) {
      toast.error('Enter an ISBN or title first to look up metadata');
      return;
    }
    setLookingUpNew(true);
    try {
      const res = await api.post('/admin/books/lookup', {
        isbn: newBook.isbn.trim() || undefined,
        title: newBook.title.trim() || undefined,
        author: newBook.author.trim() || undefined,
      });
      const meta = res.data.metadata;
      if (!meta || meta.source === 'none') {
        toast.error('No matching record found in Open Library or Google Books');
        return;
      }
      setNewBook((prev) => ({
        ...prev,
        title: prev.title.trim() || meta.title || prev.title,
        author: prev.author.trim() || meta.author || prev.author,
        isbn: prev.isbn.trim() || meta.isbn || prev.isbn,
        publisher: meta.publisher || prev.publisher,
        publicationYear: meta.publicationYear ? String(meta.publicationYear) : prev.publicationYear,
        imageUrl: meta.imageUrl || prev.imageUrl,
        description: meta.description || prev.description,
      }));
      toast.success(`Metadata populated via ${meta.source}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Metadata lookup failed');
    } finally {
      setLookingUpNew(false);
    }
  };

  const handleLookupEditBook = async () => {
    if (!editBookForm.isbn.trim() && !editBookForm.title.trim()) return;
    setLookingUpEdit(true);
    try {
      const res = await api.post('/admin/books/lookup', {
        isbn: editBookForm.isbn.trim() || undefined,
        title: editBookForm.title.trim() || undefined,
        author: editBookForm.author.trim() || undefined,
      });
      const meta = res.data.metadata;
      if (!meta || meta.source === 'none') {
        toast.error('No external metadata match found');
        return;
      }
      setEditBookForm((prev) => ({
        ...prev,
        publisher: meta.publisher || prev.publisher,
        publicationYear: meta.publicationYear ? String(meta.publicationYear) : prev.publicationYear,
        imageUrl: meta.imageUrl || prev.imageUrl,
        description: prev.description.trim().length > 20 ? prev.description : meta.description || prev.description,
      }));
      toast.success(`Draft enriched via ${meta.source} — click Save Changes to commit`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Metadata lookup failed');
    } finally {
      setLookingUpEdit(false);
    }
  };

  const handleEnrichSingleBook = async (book: Book) => {
    setEnrichingBookId(book.id);
    try {
      const res = await api.post(`/admin/books/${book.id}/enrich`, { overwrite: false });
      const fields: string[] = res.data.enrichedFields || [];
      if (fields.length > 0) {
        toast.success(`Enriched ${book.title}: ${fields.join(', ')}`);
        await loadAll();
      } else {
        toast.success(`${book.title}: metadata already complete`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Enrichment failed');
    } finally {
      setEnrichingBookId(null);
    }
  };

  const handleBatchEnrich = async () => {
    setBatchEnriching(true);
    try {
      const res = await api.post('/admin/books/enrich-batch', { limit: 5 });
      const { processed, updated } = res.data;
      toast.success(`Batch complete: ${updated} of ${processed} volumes enriched`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Batch enrichment failed');
    } finally {
      setBatchEnriching(false);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    try {
      await api.delete(`/admin/books/${bookId}`);
      toast.success('Book deleted');
      await loadAll();
    } catch {
      toast.error('Failed to delete book');
    }
  };

  const openEditBook = (book: Book) => {
    setEditBookErrors({});
    setEditBookForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      publisher: book.publisher || '',
      publicationYear: book.publicationYear ? String(book.publicationYear) : '',
      translator: book.translator || '',
      callNumber: book.callNumber || '',
      description: book.description || '',
      imageUrl: book.imageUrl || '',
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
    });
    setEditingBook(book);
  };

  const handleUpdateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    const errors: Record<string, string> = {};
    if (!editBookForm.title.trim()) errors.title = 'Title is required.';
    if (!editBookForm.author.trim()) errors.author = 'Author is required.';
    if (editBookForm.isbn.trim().length < 4) errors.isbn = 'ISBN must be at least 4 characters.';
    if (Number(editBookForm.totalCopies) < 1) errors.totalCopies = 'At least 1 copy is required.';
    if (Number(editBookForm.availableCopies) < 0) errors.availableCopies = 'Cannot be negative.';
    if (Object.keys(errors).length > 0) {
      setEditBookErrors(errors);
      return;
    }

    setSavingEditBook(true);
    setEditBookErrors({});
    try {
      await api.patch(`/admin/books/${editingBook.id}`, {
        title: editBookForm.title.trim(),
        author: editBookForm.author.trim(),
        isbn: editBookForm.isbn.trim(),
        category: editBookForm.category,
        publisher: editBookForm.publisher.trim() || undefined,
        publicationYear: editBookForm.publicationYear.trim()
          ? Number(editBookForm.publicationYear)
          : null,
        translator: editBookForm.translator.trim() || undefined,
        callNumber: editBookForm.callNumber.trim() || undefined,
        description: editBookForm.description,
        imageUrl: editBookForm.imageUrl.trim(),
        totalCopies: Number(editBookForm.totalCopies),
        availableCopies: Number(editBookForm.availableCopies),
      });
      toast.success('Book updated');
      setEditingBook(null);
      await loadAll();
    } catch (err: any) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) setEditBookErrors(serverFields);
      toast.error(err.response?.data?.message || 'Failed to update book');
    } finally {
      setSavingEditBook(false);
    }
  };

  const filteredAdminBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return books.filter((b) => {
      if (bookMetaFilter === 'MISSING_COVER' && b.imageUrl && b.imageUrl.trim()) return false;
      if (bookMetaFilter === 'MISSING_SYNOPSIS' && b.description && b.description.trim().length >= 20)
        return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        (b.publisher || '').toLowerCase().includes(q)
      );
    });
  }, [books, bookSearch, bookMetaFilter]);

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await api.patch(`/bookings/${bookingId}/cancel`);
      toast.success('Booking cancelled');
      await loadAll();
    } catch {
      toast.error('Failed to cancel booking');
    }
  };

  const handleRoleChange = async (targetId: string, nextRole: Role) => {
    try {
      await api.patch(`/admin/users/${targetId}/role`, { role: nextRole });
      toast.success(`User role updated to ${nextRole}`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleSettleFine = async (fineId: string, status: 'PAID' | 'WAIVED') => {
    try {
      await api.patch(`/admin/fines/${fineId}/settle`, { status });
      toast.success(status === 'PAID' ? 'Fine marked as paid' : 'Fine waived');
      await loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to settle fine');
    }
  };

  const pendingCount = borrows.filter((b) => b.status === 'PENDING').length;
  const activeLoansCount = borrows.filter((b) => b.status === 'APPROVED').length;
  const overdueCount = borrows.filter(
    (b) => b.status === 'APPROVED' && b.dueDate && new Date(b.dueDate) < new Date()
  ).length;
  const totalAvailableCopies = books.reduce((sum, b) => sum + (b.availableCopies ?? 0), 0);
  const confirmedBookingsCount = bookings.filter((b) => b.status === 'CONFIRMED').length;

  const recentAuditEvents = [
    ...borrows.map((req) => ({
      id: `borrow-${req.id}`,
      timestamp: req.requestDate || req.createdAt,
      message: `${req.user?.name || 'Member'} — ${req.book?.title || 'Volume'} (${req.status.toLowerCase()})`,
      tone:
        req.status === 'APPROVED'
          ? 'olive'
          : req.status === 'PENDING'
          ? 'ochre'
          : req.status === 'REJECTED'
          ? 'oxblood'
          : 'neutral',
    })),
    ...bookings.map((b) => ({
      id: `booking-${b.id}`,
      timestamp: b.bookingDate || b.startTime,
      message: `${b.user?.name || 'Reader'} reserved ${b.roomName}`,
      tone: b.status === 'CONFIRMED' ? 'olive' : 'neutral',
    })),
  ]
    .filter((ev) => ev.timestamp)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[var(--hairline-rule)] pb-5">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          Administration · Ledger Control
        </p>
        <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
          Admin Dashboard
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Manage borrow approvals, catalog inventory, study room reservations, and user roles
        </p>
      </div>

      {/* Exposed-Grid Metric Strip */}
      <section
        aria-label="Operational Telemetry"
        className="grid grid-cols-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] divide-y divide-[var(--hairline-rule)] lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      >
        <div className="p-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            TOTAL VOLUMES
          </p>
          <p className="tabular-mono mt-2 font-serif text-4xl font-normal leading-none tracking-[-0.02em] text-[var(--ink-primary)]">
            {loading ? '—' : books.length}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)]">
            <span className="tabular-mono">{totalAvailableCopies}</span> copies available on shelf
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            ACTIVE LOANS
          </p>
          <p className="tabular-mono mt-2 font-serif text-4xl font-normal leading-none tracking-[-0.02em] text-[var(--ink-primary)]">
            {loading ? '—' : activeLoansCount}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)]">
            <span className="tabular-mono">{pendingCount}</span> pending review
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            OVERDUE ITEMS
          </p>
          <p
            className={`tabular-mono mt-2 font-serif text-4xl font-normal leading-none tracking-[-0.02em] ${
              overdueCount > 0 ? 'text-[var(--oxblood)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {loading ? '—' : overdueCount}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)]">
            {overdueCount === 0 ? 'All circulating loans current' : 'Requires return follow-up'}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            REGISTERED READERS
          </p>
          <p className="tabular-mono mt-2 font-serif text-4xl font-normal leading-none tracking-[-0.02em] text-[var(--ink-primary)]">
            {loading ? '—' : users.length}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)]">
            <span className="tabular-mono">{confirmedBookingsCount}</span> active study reservations
          </p>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-[var(--hairline-rule)]">
        <button
          onClick={() => setActiveTab('borrows')}
          className={`inline-flex items-center gap-2 border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
            activeTab === 'borrows'
              ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Clock strokeWidth={1.25} className="h-3.5 w-3.5" />
          Borrow Requests
          {pendingCount > 0 && (
            <span className="tabular-mono border border-[var(--hairline-rule)] px-1.5 py-0.5 text-[10px] text-[var(--ink-primary)]">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('books')}
          className={`inline-flex items-center gap-2 border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
            activeTab === 'books'
              ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <BookOpen strokeWidth={1.25} className="h-3.5 w-3.5" />
          Books (<span className="tabular-mono">{books.length}</span>)
        </button>

        <button
          onClick={() => setActiveTab('bookings')}
          className={`inline-flex items-center gap-2 border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
            activeTab === 'bookings'
              ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Calendar strokeWidth={1.25} className="h-3.5 w-3.5" />
          Bookings (<span className="tabular-mono">{bookings.length}</span>)
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
            activeTab === 'users'
              ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Users strokeWidth={1.25} className="h-3.5 w-3.5" />
          Users (<span className="tabular-mono">{users.length}</span>)
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex items-center gap-2 border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
            activeTab === 'analytics'
              ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <BarChart3 strokeWidth={1.25} className="h-3.5 w-3.5" />
          Analytics
        </button>

        <button
          onClick={() => setActiveTab('fines')}
          className={`inline-flex items-center gap-2 border-b pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-150 ${
            activeTab === 'fines'
              ? 'border-[var(--accent-olive)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Banknote strokeWidth={1.25} className="h-3.5 w-3.5" />
          Fines
          {finesData && finesData.unpaidCount > 0 && (
            <span className="tabular-mono border border-[var(--oxblood)] px-1.5 py-0.5 text-[10px] text-[var(--oxblood)]">
              {finesData.unpaidCount}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div className="divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)]">
          <div className="h-11 bg-surface/40" />
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-14 animate-pulse bg-surface/20" />
          ))}
        </div>
      ) : (
        <>
          {/* TAB 1: BORROW MANAGEMENT */}
          {activeTab === 'borrows' && (
            <div className="athena-card overflow-hidden">
              {borrows.length === 0 ? (
                <div className="p-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
                  No borrow requests recorded in this ledger.
                </div>
              ) : (
                <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--hairline-rule)] bg-surface/40 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Member</th>
                      <th className="px-5 py-3.5 font-medium">Book</th>
                      <th className="px-5 py-3.5 font-medium">Stock</th>
                      <th className="px-5 py-3.5 font-medium">Status</th>
                      <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-rule)]">
                    {borrows.map((req) => (
                      <tr key={req.id} className="transition-colors duration-150 hover:bg-surface/40">
                        <td className="px-5 py-4">
                          <p className="font-medium text-[var(--ink-primary)]">{req.user.name}</p>
                          <p className="font-mono text-[11px] text-[var(--ink-secondary)]">
                            {req.user.email}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-serif text-lg leading-snug text-[var(--ink-primary)]">
                          {req.book.title}
                        </td>
                        <td className="tabular-mono px-5 py-4 text-xs text-[var(--ink-secondary)]">
                          {req.book.availableCopies} / {req.book.totalCopies}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
                            <span
                              className={`h-1.5 w-1.5 ${
                                req.status === ('PENDING' as BorrowStatus)
                                  ? 'bg-accent'
                                  : req.status === 'APPROVED'
                                  ? 'bg-[var(--accent-olive)]'
                                  : req.status === 'REJECTED'
                                  ? 'bg-[var(--oxblood)]'
                                  : 'border border-[var(--ink-secondary)]'
                              }`}
                            />
                            {req.status}
                          </span>
                          {req.status === 'APPROVED' && req.dueDate && (
                            <div className="tabular-mono mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
                              <span
                                className={
                                  new Date(req.dueDate) < new Date()
                                    ? 'font-medium text-[var(--oxblood)]'
                                    : ''
                                }
                              >
                                {new Date(req.dueDate) < new Date() ? 'OVERDUE · ' : 'Due '}
                                {new Date(req.dueDate).toLocaleDateString()}
                              </span>
                              {typeof req.renewalCount === 'number' && req.renewalCount > 0 && (
                                <span> · Renewed {req.renewalCount}/2</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {req.status === 'PENDING' ? (
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleBorrowDecision(req.id, 'approve')}
                                className="athena-btn-primary h-8 gap-1.5 px-3"
                              >
                                <Check strokeWidth={1.25} className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleBorrowDecision(req.id, 'reject')}
                                className="swiss-btn-destructive h-8 gap-1.5 px-3"
                              >
                                <X strokeWidth={1.25} className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          ) : req.status === 'APPROVED' ? (
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleAdminRenewBorrow(req.id)}
                                disabled={(req.renewalCount ?? 0) >= 2}
                                className="swiss-btn-ghost h-8 px-2.5 text-[11px] disabled:opacity-40"
                              >
                                Renew (+7d)
                              </button>
                              <button
                                onClick={() => handleAdminReturnBorrow(req.id)}
                                className="athena-btn-primary h-8 px-3 text-[11px]"
                              >
                                Mark Returned
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]/70">
                              Processed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BOOK MANAGEMENT */}
          {activeTab === 'books' && (
            <div className="space-y-6">
              {/* Metadata & Cover Coverage Strip */}
              {coverage && (
                <div className="grid grid-cols-2 divide-y divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                  <div className="p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      COVER PLATE COVERAGE
                    </p>
                    <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
                      {coverage.withCover} / {coverage.totalBooks}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--ink-secondary)]">
                      {coverage.missingCover} missing cover
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      ARCHIVAL SYNOPSES
                    </p>
                    <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
                      {coverage.withDescription} / {coverage.totalBooks}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      PUBLISHER RECORDS
                    </p>
                    <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
                      {coverage.withPublisher} / {coverage.totalBooks}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      EDITION YEARS
                    </p>
                    <p className="tabular-mono mt-1.5 font-serif text-2xl text-[var(--ink-primary)]">
                      {coverage.withPublicationYear} / {coverage.totalBooks}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Fast Books Search + Missing Metadata Filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-64">
                    <Search
                      strokeWidth={1.25}
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]"
                    />
                    <input
                      type="text"
                      value={bookSearch}
                      onChange={(e) => {
                        setBookSearch(e.target.value);
                        setVisibleBooksCount(50);
                      }}
                      placeholder="Filter title, author, ISBN..."
                      className="h-10 w-full border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] pl-9 pr-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                    />
                  </div>
                  <div className="inline-flex border border-[var(--hairline-rule)]">
                    {(
                      [
                        { key: 'ALL', label: 'All' },
                        { key: 'MISSING_COVER', label: 'Missing Cover' },
                        { key: 'MISSING_SYNOPSIS', label: 'Missing Synopsis' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setBookMetaFilter(opt.key);
                          setVisibleBooksCount(50);
                        }}
                        className={`h-10 border-r border-[var(--hairline-rule)] px-3 font-mono text-[10px] uppercase tracking-[0.1em] last:border-r-0 ${
                          bookMetaFilter === opt.key
                            ? 'bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                            : 'bg-[var(--canvas-primary)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBatchEnrich}
                    disabled={batchEnriching}
                    className="swiss-btn-ghost h-10 gap-2 px-3.5 text-xs"
                  >
                    <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5" />
                    {batchEnriching ? 'Enriching...' : 'Batch Enrich (5)'}
                  </button>

                  <button
                    onClick={() => setShowAddBook(!showAddBook)}
                    className={showAddBook ? 'swiss-btn-ghost h-10 gap-2' : 'athena-btn-primary h-10 gap-2'}
                  >
                    {showAddBook ? (
                      <X strokeWidth={1.25} className="h-3.5 w-3.5" />
                    ) : (
                      <Plus strokeWidth={1.25} className="h-3.5 w-3.5" />
                    )}
                    {showAddBook ? 'Close Form' : 'Add New Book'}
                  </button>
                </div>
              </div>

              {showAddBook && (
                <form
                  onSubmit={handleCreateBook}
                  className="athena-card swiss-modal-enter divide-y divide-[var(--hairline-rule)]"
                >
                  {/* 01 / BIBLIOGRAPHIC */}
                  <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <div className="md:sticky md:top-20 space-y-3">
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          01 / BIBLIOGRAPHIC
                        </p>
                        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                          Enter an ISBN or title and auto-fill cover art, publisher, edition year,
                          and synopsis from Open Library &amp; Google Books.
                        </p>
                        <button
                          type="button"
                          onClick={handleLookupNewBook}
                          disabled={lookingUpNew}
                          className="swiss-btn-ghost h-9 gap-1.5 px-3 text-[11px]"
                        >
                          <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5" />
                          {lookingUpNew ? 'Looking Up...' : 'Auto-Fill via ISBN / Title'}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
                      <FormField
                        label="Book Title"
                        htmlFor="bookTitle"
                        error={bookErrors.title}
                        className="sm:col-span-2"
                      >
                        <Input
                          id="bookTitle"
                          required
                          placeholder="e.g. Clean Architecture"
                          value={newBook.title}
                          hasError={Boolean(bookErrors.title)}
                          onChange={(e) => {
                            setNewBook({ ...newBook, title: e.target.value });
                            setBookErrors((prev) => ({ ...prev, title: '' }));
                          }}
                        />
                      </FormField>

                      <FormField label="Author" htmlFor="bookAuthor" error={bookErrors.author}>
                        <Input
                          id="bookAuthor"
                          required
                          placeholder="e.g. Robert C. Martin"
                          value={newBook.author}
                          hasError={Boolean(bookErrors.author)}
                          onChange={(e) => {
                            setNewBook({ ...newBook, author: e.target.value });
                            setBookErrors((prev) => ({ ...prev, author: '' }));
                          }}
                        />
                      </FormField>

                      <FormField
                        label="ISBN"
                        htmlFor="bookIsbn"
                        helperText="Unique ISBN-10 or ISBN-13 identifier."
                        error={bookErrors.isbn}
                      >
                        <Input
                          id="bookIsbn"
                          required
                          placeholder="978-0132350884"
                          value={newBook.isbn}
                          hasError={Boolean(bookErrors.isbn)}
                          onChange={(e) => {
                            setNewBook({ ...newBook, isbn: e.target.value });
                            setBookErrors((prev) => ({ ...prev, isbn: '' }));
                          }}
                        />
                      </FormField>

                      <FormField label="Publisher" htmlFor="bookPublisher">
                        <Input
                          id="bookPublisher"
                          placeholder="e.g. Penguin Classics"
                          value={newBook.publisher}
                          onChange={(e) => setNewBook({ ...newBook, publisher: e.target.value })}
                        />
                      </FormField>

                      <FormField label="Edition Year" htmlFor="bookYear">
                        <Input
                          id="bookYear"
                          type="number"
                          min={1}
                          max={2100}
                          placeholder="e.g. 2006"
                          value={newBook.publicationYear}
                          onChange={(e) =>
                            setNewBook({ ...newBook, publicationYear: e.target.value })
                          }
                        />
                      </FormField>

                      <FormField label="Translator" htmlFor="bookTranslator">
                        <Input
                          id="bookTranslator"
                          placeholder="Optional translator"
                          value={newBook.translator}
                          onChange={(e) => setNewBook({ ...newBook, translator: e.target.value })}
                        />
                      </FormField>

                      <FormField label="Call Number" htmlFor="bookCallNumber">
                        <Input
                          id="bookCallNumber"
                          placeholder="e.g. PA 3939 .A2"
                          value={newBook.callNumber}
                          onChange={(e) => setNewBook({ ...newBook, callNumber: e.target.value })}
                        />
                      </FormField>
                    </div>
                  </div>

                  {/* 02 / TAXONOMY & ERA */}
                  <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <div className="md:sticky md:top-20">
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          02 / TAXONOMY &amp; COPIES
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          Shelf classification and initial circulating copy count.
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
                      <FormField label="Category" htmlFor="bookCategory">
                        <Select
                          id="bookCategory"
                          value={newBook.category}
                          onChange={(e) => setNewBook({ ...newBook, category: e.target.value })}
                        >
                          {BOOK_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </Select>
                      </FormField>

                      <FormField
                        label="Total Copies"
                        htmlFor="bookCopies"
                        error={bookErrors.totalCopies}
                      >
                        <Input
                          id="bookCopies"
                          type="number"
                          min={1}
                          required
                          value={newBook.totalCopies}
                          hasError={Boolean(bookErrors.totalCopies)}
                          onChange={(e) =>
                            setNewBook({ ...newBook, totalCopies: Number(e.target.value) })
                          }
                        />
                      </FormField>
                    </div>
                  </div>

                  {/* 03 / COPIES & PROVENANCE */}
                  <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <div className="md:sticky md:top-20 space-y-3">
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          03 / COVER &amp; SYNOPSIS
                        </p>
                        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                          Optional cover plate URL and archival synopsis for the catalog card.
                        </p>
                        {newBook.imageUrl && (
                          <img
                            src={newBook.imageUrl}
                            alt="Cover preview"
                            className="h-32 w-22 border border-[var(--hairline-rule)] object-cover"
                          />
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:col-span-8">
                      <FormField
                        label="Cover Image URL"
                        htmlFor="bookImageUrl"
                        helperText="Optional HTTPS image URL."
                      >
                        <Input
                          id="bookImageUrl"
                          type="url"
                          placeholder="https://covers.openlibrary.org/..."
                          value={newBook.imageUrl}
                          onChange={(e) => setNewBook({ ...newBook, imageUrl: e.target.value })}
                        />
                      </FormField>

                      <FormField label="Description" htmlFor="bookDescription">
                        <Textarea
                          id="bookDescription"
                          rows={3}
                          placeholder="Brief synopsis of the book..."
                          value={newBook.description}
                          onChange={(e) => setNewBook({ ...newBook, description: e.target.value })}
                        />
                      </FormField>
                    </div>
                  </div>

                  {/* Action Hierarchy */}
                  <div className="flex flex-wrap items-center justify-end gap-3 bg-surface/30 px-6 py-4">
                    <button
                      type="button"
                      onClick={() => setShowAddBook(false)}
                      className="swiss-btn-ghost h-10"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="athena-btn-primary h-10">
                      Save Book to Catalog
                    </button>
                  </div>
                </form>
              )}

              <div className="athena-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  <span>
                    SHOWING {Math.min(visibleBooksCount, filteredAdminBooks.length)} OF{' '}
                    {filteredAdminBooks.length} MATCHING VOLUMES
                  </span>
                  {bookMetaFilter !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setBookMetaFilter('ALL')}
                      className="text-[var(--accent-olive)] hover:underline"
                    >
                      CLEAR FILTER
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--hairline-rule)] bg-surface/40 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Volume</th>
                        <th className="px-5 py-3.5 font-medium">Author</th>
                        <th className="px-5 py-3.5 font-medium">Metadata</th>
                        <th className="px-5 py-3.5 font-medium">Available / Total</th>
                        <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline-rule)]">
                      {filteredAdminBooks.slice(0, visibleBooksCount).map((book) => (
                        <tr key={book.id} className="transition-colors duration-150 hover:bg-surface/40">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="h-11 w-8 shrink-0 overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
                                {book.imageUrl ? (
                                  <img
                                    src={book.imageUrl}
                                    alt={book.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-[var(--ink-secondary)]/40">
                                    <BookOpen strokeWidth={1.25} className="h-3.5 w-3.5" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-serif text-lg leading-snug text-[var(--ink-primary)]">
                                  {book.title}
                                </p>
                                <p className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                                  {book.category} · {book.isbn}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[var(--ink-secondary)]">{book.author}</td>
                          <td className="px-5 py-3.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                            <div className="space-y-0.5">
                              <div>{book.publisher || '—'}</div>
                              <div className="tabular-mono">
                                {book.publicationYear ? `Ed. ${book.publicationYear}` : 'Year missing'}
                              </div>
                            </div>
                          </td>
                          <td className="tabular-mono px-5 py-3.5 text-xs text-[var(--ink-primary)]">
                            {book.availableCopies} / {book.totalCopies}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleEnrichSingleBook(book)}
                                disabled={enrichingBookId === book.id}
                                className="swiss-btn-ghost h-8 w-8 p-0 disabled:opacity-40"
                                title="Enrich cover & metadata via Open Library"
                                aria-label={`Enrich ${book.title}`}
                              >
                                <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => openEditBook(book)}
                                className="swiss-btn-ghost h-8 w-8 p-0"
                                title="Edit Book"
                                aria-label={`Edit ${book.title}`}
                              >
                                <Pencil strokeWidth={1.25} className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => setPendingDeleteBook(book)}
                                className="swiss-btn-destructive h-8 w-8 p-0"
                                title="Delete Book"
                                aria-label={`Delete ${book.title}`}
                              >
                                <Trash2 strokeWidth={1.25} className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredAdminBooks.length > visibleBooksCount && (
                  <div className="border-t border-[var(--hairline-rule)] p-4 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleBooksCount((prev) => prev + 50)}
                      className="swiss-btn-ghost h-9 px-4 text-xs"
                    >
                      Load 50 More ({filteredAdminBooks.length - visibleBooksCount} remaining)
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: BOOKING MANAGEMENT */}
          {activeTab === 'bookings' && (
            <div className="athena-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--hairline-rule)] bg-surface/40 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Room</th>
                      <th className="px-5 py-3.5 font-medium">Reserved By</th>
                      <th className="px-5 py-3.5 font-medium">Date &amp; Time</th>
                      <th className="px-5 py-3.5 font-medium">Status</th>
                      <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-rule)]">
                    {bookings.map((b) => (
                      <tr key={b.id} className="transition-colors duration-150 hover:bg-surface/40">
                        <td className="px-5 py-3.5 font-medium text-[var(--ink-primary)]">
                          {b.roomName}
                        </td>
                        <td className="px-5 py-3.5 text-[var(--ink-secondary)]">{b.user?.name}</td>
                        <td className="tabular-mono px-5 py-3.5 text-xs text-[var(--ink-secondary)]">
                          {new Date(b.bookingDate).toLocaleDateString()} (
                          {new Date(b.startTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          –{' '}
                          {new Date(b.endTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          )
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
                            <span
                              className={`h-1.5 w-1.5 ${
                                b.status === ('CONFIRMED' as BookingStatus)
                                  ? 'bg-[var(--accent-olive)]'
                                  : 'border border-[var(--ink-secondary)]'
                              }`}
                            />
                            {b.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {b.status === 'CONFIRMED' && (
                            <button
                              onClick={() => setPendingCancelBooking(b)}
                              className="swiss-btn-destructive h-8 px-3"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: USER MANAGEMENT (Standardized <Select /> for Role Control) */}
          {activeTab === 'users' && (
            <div className="athena-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--hairline-rule)] bg-surface/40 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Name</th>
                      <th className="px-5 py-3.5 font-medium">Email</th>
                      <th className="px-5 py-3.5 font-medium">Role</th>
                      <th className="px-5 py-3.5 text-right font-medium">Role Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-rule)]">
                    {users.map((u) => (
                      <tr key={u.id} className="transition-colors duration-150 hover:bg-surface/40">
                        <td className="px-5 py-3.5 font-medium text-[var(--ink-primary)]">
                          {u.name}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[var(--ink-secondary)]">
                          {u.email}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
                            <Shield strokeWidth={1.25} className="h-3 w-3 text-[var(--ink-secondary)]" />
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {u.id !== currentUser?.id ? (
                            <FormField
                              label={`Role for ${u.name}`}
                              htmlFor={`role-${u.id}`}
                              srOnlyLabel
                              className="ml-auto w-36"
                            >
                              <Select
                                id={`role-${u.id}`}
                                value={u.role}
                                onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                              >
                                <option value="USER">USER</option>
                                <option value="ADMIN">ADMIN</option>
                              </Select>
                            </FormField>
                          ) : (
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]/70">
                              Current Session
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* TAB 5: LIBRARY ANALYTICS DASHBOARD */}
          {activeTab === 'analytics' && (
            <LibraryAnalyticsPanel analytics={analytics} onRefresh={loadAll} />
          )}

          {/* TAB 6: OVERDUE & FINE MANAGEMENT */}
          {activeTab === 'fines' && (
            <FinesLedgerPanel data={finesData} onSettleFine={handleSettleFine} />
          )}
        </>
      )}

      {/* Archival Activity & Audit Stream */}
      {!loading && (
        <section aria-label="Archival Activity Stream" className="athena-card">
          <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] px-5 py-3.5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              ARCHIVAL ACTIVITY &amp; AUDIT STREAM
            </span>
            <span className="tabular-mono font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              {recentAuditEvents.length} RECENT ENTRIES
            </span>
          </div>
          {recentAuditEvents.length === 0 ? (
            <div className="p-8 text-center font-mono text-xs text-[var(--ink-secondary)]">
              No circulation or reservation activity recorded in this ledger.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--hairline-rule)]">
              {recentAuditEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-4 px-5 py-3 text-sm transition-colors duration-150 hover:bg-surface/30"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="tabular-mono w-24 shrink-0 font-mono text-[11px] text-[var(--ink-secondary)]">
                      {new Date(ev.timestamp).toLocaleDateString()}
                    </span>
                    <span className="truncate font-sans text-sm text-[var(--ink-primary)]">
                      {ev.message}
                    </span>
                  </div>
                  <span
                    className={`h-1.5 w-1.5 shrink-0 ${
                      ev.tone === 'olive'
                        ? 'bg-[var(--accent-olive)]'
                        : ev.tone === 'ochre'
                        ? 'bg-accent'
                        : ev.tone === 'oxblood'
                        ? 'bg-[var(--oxblood)]'
                        : 'border border-[var(--ink-secondary)]'
                    }`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Destructive Confirmation: Remove Volume */}
      {pendingDeleteBook && (
        <div
          className="swiss-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setPendingDeleteBook(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Remove Volume"
            onClick={(e) => e.stopPropagation()}
            className="swiss-modal-enter w-full max-w-md border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--oxblood)]">
              Destructive Action · Catalog Inventory
            </p>
            <h2 className="mt-2 font-serif text-2xl font-normal leading-[1.15] text-[var(--ink-primary)]">
              Remove Volume
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Permanently remove <span className="text-[var(--ink-primary)]">{pendingDeleteBook.title}</span> by{' '}
              {pendingDeleteBook.author} from the AthenaLib catalog?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] pt-4">
              <button
                type="button"
                onClick={() => setPendingDeleteBook(null)}
                className="swiss-btn-ghost h-10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = pendingDeleteBook.id;
                  setPendingDeleteBook(null);
                  await handleDeleteBook(id);
                }}
                className="swiss-btn-destructive h-10 px-5"
              >
                Remove Volume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Destructive Confirmation: Revoke Reservation */}
      {pendingCancelBooking && (
        <div
          className="swiss-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setPendingCancelBooking(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Revoke Reservation"
            onClick={(e) => e.stopPropagation()}
            className="swiss-modal-enter w-full max-w-md border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--oxblood)]">
              Destructive Action · Study Space
            </p>
            <h2 className="mt-2 font-serif text-2xl font-normal leading-[1.15] text-[var(--ink-primary)]">
              Revoke Reservation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Cancel the reservation for <span className="text-[var(--ink-primary)]">{pendingCancelBooking.roomName}</span>?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] pt-4">
              <button
                type="button"
                onClick={() => setPendingCancelBooking(null)}
                className="swiss-btn-ghost h-10"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = pendingCancelBooking.id;
                  setPendingCancelBooking(null);
                  await handleCancelBooking(id);
                }}
                className="swiss-btn-destructive h-10 px-5"
              >
                Revoke Reservation
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Book Slide-Over Drawer */}
      {editingBook && (
        <div
          className="swiss-scrim fixed inset-0 z-50 flex justify-end"
          onClick={() => setEditingBook(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Edit Volume"
            onClick={(e) => e.stopPropagation()}
            className="athena-drawer-enter flex h-full w-full max-w-lg flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)] p-6"
          >
            <div className="mb-5 flex items-center justify-between border-b border-[var(--hairline-rule)] pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                  Edit Volume · Catalog Record
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal leading-tight text-[var(--ink-primary)]">
                  {editingBook.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                aria-label="Close edit drawer"
                className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                <X strokeWidth={1.25} className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleUpdateBook}
              className="flex flex-1 flex-col justify-between overflow-y-auto"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between border border-[var(--hairline-rule)] bg-surface/30 px-3.5 py-2.5 sm:col-span-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    OPEN LIBRARY &amp; GOOGLE BOOKS ENRICHMENT
                  </span>
                  <button
                    type="button"
                    onClick={handleLookupEditBook}
                    disabled={lookingUpEdit}
                    className="swiss-btn-ghost h-7 gap-1.5 px-2.5 text-[10px]"
                  >
                    <Sparkles strokeWidth={1.25} className="h-3 w-3" />
                    {lookingUpEdit ? 'Fetching...' : 'Auto-Enrich Fields'}
                  </button>
                </div>

                <FormField
                  label="Book Title"
                  htmlFor="editBookTitle"
                  error={editBookErrors.title}
                  className="sm:col-span-2"
                >
                  <Input
                    id="editBookTitle"
                    required
                    value={editBookForm.title}
                    hasError={Boolean(editBookErrors.title)}
                    onChange={(e) => setEditBookForm({ ...editBookForm, title: e.target.value })}
                  />
                </FormField>

                <FormField label="Author" htmlFor="editBookAuthor" error={editBookErrors.author}>
                  <Input
                    id="editBookAuthor"
                    required
                    value={editBookForm.author}
                    hasError={Boolean(editBookErrors.author)}
                    onChange={(e) => setEditBookForm({ ...editBookForm, author: e.target.value })}
                  />
                </FormField>

                <FormField label="ISBN" htmlFor="editBookIsbn" error={editBookErrors.isbn}>
                  <Input
                    id="editBookIsbn"
                    required
                    value={editBookForm.isbn}
                    hasError={Boolean(editBookErrors.isbn)}
                    onChange={(e) => setEditBookForm({ ...editBookForm, isbn: e.target.value })}
                  />
                </FormField>

                <FormField label="Category" htmlFor="editBookCategory" className="sm:col-span-2">
                  <Select
                    id="editBookCategory"
                    value={editBookForm.category}
                    onChange={(e) => setEditBookForm({ ...editBookForm, category: e.target.value })}
                  >
                    {!BOOK_CATEGORIES.includes(editBookForm.category) && (
                      <option value={editBookForm.category}>{editBookForm.category}</option>
                    )}
                    {BOOK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField
                  label="Total Copies"
                  htmlFor="editTotalCopies"
                  error={editBookErrors.totalCopies}
                >
                  <Input
                    id="editTotalCopies"
                    type="number"
                    min={1}
                    required
                    value={editBookForm.totalCopies}
                    hasError={Boolean(editBookErrors.totalCopies)}
                    onChange={(e) =>
                      setEditBookForm({ ...editBookForm, totalCopies: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField
                  label="Available Copies"
                  htmlFor="editAvailableCopies"
                  error={editBookErrors.availableCopies}
                >
                  <Input
                    id="editAvailableCopies"
                    type="number"
                    min={0}
                    required
                    value={editBookForm.availableCopies}
                    hasError={Boolean(editBookErrors.availableCopies)}
                    onChange={(e) =>
                      setEditBookForm({ ...editBookForm, availableCopies: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField label="Publisher" htmlFor="editPublisher">
                  <Input
                    id="editPublisher"
                    placeholder="e.g. Penguin Classics"
                    value={editBookForm.publisher}
                    onChange={(e) => setEditBookForm({ ...editBookForm, publisher: e.target.value })}
                  />
                </FormField>

                <FormField label="Edition Year" htmlFor="editPublicationYear">
                  <Input
                    id="editPublicationYear"
                    type="number"
                    min={1}
                    max={2100}
                    placeholder="e.g. 2006"
                    value={editBookForm.publicationYear}
                    onChange={(e) =>
                      setEditBookForm({ ...editBookForm, publicationYear: e.target.value })
                    }
                  />
                </FormField>

                <FormField label="Translator" htmlFor="editTranslator">
                  <Input
                    id="editTranslator"
                    value={editBookForm.translator}
                    onChange={(e) =>
                      setEditBookForm({ ...editBookForm, translator: e.target.value })
                    }
                  />
                </FormField>

                <FormField label="Call Number" htmlFor="editCallNumber">
                  <Input
                    id="editCallNumber"
                    value={editBookForm.callNumber}
                    onChange={(e) =>
                      setEditBookForm({ ...editBookForm, callNumber: e.target.value })
                    }
                  />
                </FormField>

                <FormField
                  label="Cover Image URL"
                  htmlFor="editImageUrl"
                  className="sm:col-span-2"
                >
                  <div className="flex items-center gap-3">
                    {editBookForm.imageUrl && (
                      <img
                        src={editBookForm.imageUrl}
                        alt="Cover preview"
                        className="h-11 w-8 shrink-0 border border-[var(--hairline-rule)] object-cover"
                      />
                    )}
                    <Input
                      id="editImageUrl"
                      type="url"
                      value={editBookForm.imageUrl}
                      onChange={(e) =>
                        setEditBookForm({ ...editBookForm, imageUrl: e.target.value })
                      }
                    />
                  </div>
                </FormField>

                <FormField
                  label="Description"
                  htmlFor="editDescription"
                  className="sm:col-span-2"
                >
                  <Textarea
                    id="editDescription"
                    rows={3}
                    value={editBookForm.description}
                    onChange={(e) =>
                      setEditBookForm({ ...editBookForm, description: e.target.value })
                    }
                  />
                </FormField>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] pt-4">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="swiss-btn-ghost h-10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditBook}
                  className="athena-btn-primary h-10 px-6"
                >
                  {savingEditBook ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
};
