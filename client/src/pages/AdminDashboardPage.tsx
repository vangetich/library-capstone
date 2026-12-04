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
import { Book, BookSuggestion, Role, BorrowStatus, BookingStatus, SuggestionStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSessionGuard } from '../context/SessionGuardContext';
import { FormField, Input, Select, Textarea, extractFieldErrors } from '../components/ui/FormControls';
import {
  AnalyticsRange,
  LibraryAnalyticsPanel,
  LibraryAnalyticsPayload,
} from '../components/admin/LibraryAnalyticsPanel';
import { FinesLedgerPanel, AdminFinesPayload } from '../components/admin/FinesLedgerPanel';
import { Navbar } from '../components/navigation/Navbar';
import { AdminRail, AdminTabKey } from '../components/admin/AdminRail';
import { ArchivalMetricStrip } from '../components/admin/ArchivalMetricStrip';
import {
  CirculationFilter,
  CirculationRecord,
  CirculationStatus,
} from '../components/admin/CirculationLedger';
import { CirculationWorkbench } from '../components/admin/CirculationWorkbench';
import { AdminManualCard } from '../components/admin/AdminManualCard';
import { AthenaBackdrop } from '../components/AthenaBackdrop';

type Tab = AdminTabKey;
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
  const { beginIntentionalLogout, setUnsavedWork } = useSessionGuard();
  const [activeTab, setActiveTab] = useState<Tab>('borrows');
  const [circulationFilter, setCirculationFilter] = useState<CirculationFilter>('all');
  const [processingLoanId, setProcessingLoanId] = useState<string | null>(null);
  const [railOpen, setRailOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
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

  const [borrows, setBorrows] = useState<any[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [coverage, setCoverage] = useState<MetadataCoverage | null>(null);
  const [analytics, setAnalytics] = useState<LibraryAnalyticsPayload | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('6m');
  const [finesData, setFinesData] = useState<AdminFinesPayload | null>(null);
  const [suggestions, setSuggestions] = useState<BookSuggestion[]>([]);
  const [suggestionFilter, setSuggestionFilter] = useState<'ALL' | SuggestionStatus>('ALL');
  const [suggestionNoteById, setSuggestionNoteById] = useState<Record<string, string>>({});
  const [processingSuggestionId, setProcessingSuggestionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [bookSearch, setBookSearch] = useState('');
  const [bookMetaFilter, setBookMetaFilter] = useState<BookMetadataFilter>('ALL');
  const [visibleBooksCount, setVisibleBooksCount] = useState(50);
  const [lookingUpNew, setLookingUpNew] = useState(false);
  const [lookingUpEdit, setLookingUpEdit] = useState(false);
  const [enrichingBookId, setEnrichingBookId] = useState<string | null>(null);
  const [batchEnriching, setBatchEnriching] = useState(false);

  const [showAddBook, setShowAddBook] = useState(false);
  const [showCancelAddConfirm, setShowCancelAddConfirm] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [showCancelEditConfirm, setShowCancelEditConfirm] = useState(false);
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

  const isAddBookDirty = Boolean(
    showAddBook &&
      (newBook.title.trim() ||
        newBook.author.trim() ||
        newBook.isbn.trim() ||
        newBook.publisher.trim() ||
        newBook.description.trim())
  );

  useEffect(() => {
    setUnsavedWork('admin-catalog-form', isAddBookDirty || Boolean(editingBook));
    return () => setUnsavedWork('admin-catalog-form', false);
  }, [isAddBookDirty, editingBook, setUnsavedWork]);

  useEffect(() => {
    const onSessionClosed = () => {
      setShowAddBook(false);
      setShowCancelAddConfirm(false);
      setEditingBook(null);
      setShowCancelEditConfirm(false);
      setPendingDeleteBook(null);
      setPendingCancelBooking(null);
    };
    window.addEventListener('athena:session-closed', onSessionClosed);
    return () => window.removeEventListener('athena:session-closed', onSessionClosed);
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [
        borrowsRes,
        booksRes,
        bookingsRes,
        usersRes,
        coverageRes,
        analyticsRes,
        finesRes,
        suggestionsRes,
      ] = await Promise.all([
        api.get('/borrows'),
        api.get('/books'),
        api.get('/bookings'),
        api.get('/admin/users'),
        api.get('/admin/books/coverage').catch(() => ({ data: { coverage: null } })),
        api.get('/admin/analytics', { params: { range: analyticsRange } }).catch(() => ({ data: null })),
        api.get('/admin/fines').catch(() => ({ data: null })),
        api.get('/admin/suggestions').catch(() => ({ data: { suggestions: [] } })),
      ]);
      setBorrows(borrowsRes.data.requests);
      setBooks(booksRes.data.books);
      setBookings(bookingsRes.data.bookings);
      setUsers(usersRes.data.users);
      setCoverage(coverageRes.data.coverage || null);
      setAnalytics(analyticsRes.data || null);
      setFinesData(finesRes.data || null);
      setSuggestions(suggestionsRes.data.suggestions || []);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyticsRangeChange = async (nextRange: AnalyticsRange) => {
    setAnalyticsRange(nextRange);
    try {
      const res = await api.get('/admin/analytics', { params: { range: nextRange } });
      setAnalytics(res.data || null);
    } catch {
      toast.error('Failed to reload analytics timeframe');
    }
  };

  useEffect(() => {
    loadAll();
    const onSessionRefreshed = () => {
      loadAll();
    };
    window.addEventListener('athena:session-refreshed', onSessionRefreshed);
    return () => window.removeEventListener('athena:session-refreshed', onSessionRefreshed);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingBook) setEditingBook(null);
        else if (pendingDeleteBook) setPendingDeleteBook(null);
        else if (pendingCancelBooking) setPendingCancelBooking(null);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && e.key === '[') {
        e.preventDefault();
        setRailOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingBook, pendingDeleteBook, pendingCancelBooking]);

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

  const handleMembershipUpdate = async (
    targetId: string,
    payload: { status?: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'SUSPENDED'; extendTrialDays?: number; resetPinLockout?: boolean },
    successMessage: string
  ) => {
    try {
      await api.patch(`/admin/users/${targetId}/membership`, payload);
      toast.success(successMessage);
      await loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update membership');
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

  const pendingBorrows = useMemo(
    () => borrows.filter((b) => b.status === 'PENDING'),
    [borrows]
  );

  const circulationRecords = useMemo<CirculationRecord[]>(() => {
    const now = Date.now();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    return borrows
      .filter((b) => b.status === 'APPROVED' || b.status === 'RETURNED')
      .map((req, index) => {
        let status: CirculationStatus = 'active';
        if (req.status === 'RETURNED') {
          status = 'returned';
        } else if (req.dueDate) {
          const dueMs = new Date(req.dueDate).getTime();
          if (dueMs < now) status = 'overdue';
          else if (dueMs - now <= threeDaysMs) status = 'due_soon';
        }
        return {
          id: req.id,
          loanCode: `LN-${String(index + 1).padStart(4, '0')}`,
          bookTitle: req.book?.title || 'Untitled Volume',
          bookAuthor: req.book?.author || 'Unknown Author',
          callNumber: req.book?.callNumber || undefined,
          era: req.book?.era || undefined,
          patronName: req.user?.name || 'Member',
          patronIdentifier: req.user?.email || '—',
          checkedOutAt: new Date(req.requestDate || req.createdAt).toISOString().split('T')[0],
          dueAt: req.dueDate ? new Date(req.dueDate).toISOString().split('T')[0] : '—',
          returnedAt: req.returnDate ? new Date(req.returnDate).toISOString().split('T')[0] : undefined,
          status,
        };
      });
  }, [borrows]);

  const pendingCount = pendingBorrows.length;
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

  const handleSuggestionDecision = async (
    suggestionId: string,
    status: SuggestionStatus,
    publishToCatalog = false
  ) => {
    setProcessingSuggestionId(suggestionId);
    try {
      const note = suggestionNoteById[suggestionId]?.trim();
      const res = await api.patch(`/admin/suggestions/${suggestionId}/status`, {
        status,
        librarianNote: note || undefined,
        publishToCatalog,
      });
      toast.success(res.data.stageMessage || `Updated suggestion to ${status}`);
      setSuggestionNoteById((prev) => ({ ...prev, [suggestionId]: '' }));
      if (res.data.suggestion) {
        setSuggestions((prev) =>
          prev.map((s) => (s.id === suggestionId ? res.data.suggestion : s))
        );
      }
      if (publishToCatalog && res.data.catalogedBook) {
        setBooks((prev) =>
          prev.some((b) => b.id === res.data.catalogedBook.id)
            ? prev
            : [res.data.catalogedBook, ...prev]
        );
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update suggestion status');
    } finally {
      setProcessingSuggestionId(null);
    }
  };

  const pendingSuggestionsCount = suggestions.filter(
    (s) => s.status === 'PENDING' || s.status === 'UNDER_CONSIDERATION'
  ).length;

  const filteredSuggestions =
    suggestionFilter === 'ALL'
      ? suggestions
      : suggestions.filter((s) => s.status === suggestionFilter);

  const adminBreadcrumb: Record<Tab, string> = {
    borrows: 'ADMIN / CIRCULATION',
    fines: 'ADMIN / OVERDUE & FINES',
    books: 'ADMIN / CATALOGING',
    suggestions: 'ADMIN / ARCHIVE SUGGESTIONS',
    bookings: 'ADMIN / RESERVATIONS',
    users: 'ADMIN / MEMBERS',
    analytics: 'ADMIN / SYSTEM ANALYTICS',
  };

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[var(--canvas-primary)] text-[var(--ink-primary)]">
      <AthenaBackdrop />

      <div className="relative z-10 flex h-full flex-col overflow-hidden">
        <Navbar
          variant="admin"
          breadcrumb={adminBreadcrumb[activeTab]}
          railOpen={railOpen}
          onToggleRail={() => setRailOpen((prev) => !prev)}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
        />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <AdminRail
            open={railOpen}
            onCloseMobile={() => setRailOpen(false)}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            counts={{
              pendingBorrows: pendingCount,
              activeLoans: activeLoansCount,
              overdueLoans: overdueCount,
              books: books.length,
              pendingSuggestions: pendingSuggestionsCount,
              bookings: bookings.length,
              users: users.length,
              unpaidFines: finesData?.unpaidCount ?? 0,
            }}
          />

          <main className="min-w-0 flex-1 overflow-y-auto px-5 py-7 sm:px-8">
            <div className="mx-auto max-w-6xl space-y-8">
              {/* Header */}
              <div className="border-b border-[var(--hairline-rule)] pb-5">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                  {adminBreadcrumb[activeTab]} · LEDGER CONTROL
                </p>
                <h1 className="mt-1.5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
                  Admin Dashboard
                </h1>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                  Manage borrow approvals, catalog inventory, study room reservations, and user
                  roles
                </p>
              </div>

              {/* Exposed-Grid Metric Strip (hidden on borrows tab where CirculationWorkbench owns the strip) */}
              {activeTab !== 'borrows' && (
                <ArchivalMetricStrip
                  ariaLabel="Operational Telemetry"
                  metrics={[
                    {
                      id: 'total-volumes',
                      label: 'TOTAL VOLUMES',
                      value: loading ? '—' : books.length,
                      context: `${totalAvailableCopies.toLocaleString()} copies available on shelf`,
                      tone: 'default',
                      active: activeTab === 'books',
                      onClick: () => setActiveTab('books'),
                    },
                    {
                      id: 'active-loans',
                      label: 'ACTIVE LOANS',
                      value: loading ? '—' : activeLoansCount,
                      context: `${pendingCount} pending review`,
                      tone: pendingCount > 0 ? 'ochre' : 'olive',
                      active: false,
                      onClick: () => {
                        setActiveTab('borrows');
                        setCirculationFilter('all');
                      },
                    },
                    {
                      id: 'overdue-items',
                      label: 'OVERDUE ITEMS',
                      value: loading ? '—' : overdueCount,
                      context:
                        overdueCount === 0
                          ? 'All circulating loans current'
                          : 'Requires return follow-up',
                      tone: overdueCount > 0 ? 'oxblood' : 'olive',
                      active: false,
                      onClick: () => {
                        setActiveTab('borrows');
                        setCirculationFilter('overdue');
                      },
                    },
                    {
                      id: 'registered-readers',
                      label: 'REGISTERED READERS',
                      value: loading ? '—' : users.length,
                      context: `${confirmedBookingsCount} active study reservations`,
                      tone: 'default',
                      active: activeTab === 'users',
                      onClick: () => setActiveTab('users'),
                    },
                  ]}
                />
              )}

      {loading ? (
        <div className="divide-y divide-[var(--hairline-rule)] border-y border-[var(--hairline-rule)]">
          <div className="h-10 bg-[var(--canvas-secondary)]/50" />
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="flex h-14 items-center justify-between gap-4 py-3">
              <div className="h-3 w-48 animate-pulse bg-[var(--canvas-secondary)]" />
              <div className="h-3 w-24 animate-pulse bg-[var(--canvas-secondary)]" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* TAB 1: BORROW MANAGEMENT */}
          {activeTab === 'borrows' && (
            <div className="space-y-8">
              {/* Pending Request Approval Queue */}
              {pendingBorrows.length > 0 && (
                <div className="border-y border-[var(--hairline-rule)]">
                  <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/45 px-6 py-2.5">
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-primary)]">
                      <span className="h-1.5 w-1.5 bg-[var(--accent-ochre)]" />
                      PENDING APPROVAL QUEUE
                    </span>
                    <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                      {pendingBorrows.length} AWAITING DECISION
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[var(--hairline-rule)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        <tr>
                          <th className="px-6 py-3 font-medium">Member</th>
                          <th className="px-4 py-3 font-medium">Volume</th>
                          <th className="px-4 py-3 font-medium">Stock</th>
                          <th className="px-6 py-3 text-right font-medium">Decision</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--hairline-rule)]">
                        {pendingBorrows.map((req) => (
                          <tr
                            key={req.id}
                            className="group min-h-[54px] transition-colors duration-150 hover:bg-[var(--canvas-secondary)]"
                          >
                            <td className="px-6 py-3.5">
                              <p className="font-sans font-medium text-[var(--ink-primary)]">
                                {req.user.name}
                              </p>
                              <p className="font-sans text-xs text-[var(--ink-secondary)]">
                                {req.user.email}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-serif text-lg leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                              {req.book.title}
                            </td>
                            <td className="tabular-mono px-4 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                              {req.book.availableCopies}/{req.book.totalCopies} AVAIL.
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <div className="inline-flex divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] opacity-85 transition-opacity group-hover:opacity-100">
                                <button
                                  onClick={() => handleBorrowDecision(req.id, 'approve')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-olive)] transition-colors hover:bg-[var(--canvas-primary)]"
                                >
                                  <Check strokeWidth={1.25} className="h-3 w-3" />
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleBorrowDecision(req.id, 'reject')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--oxblood)] transition-colors hover:bg-[var(--canvas-primary)]"
                                >
                                  <X strokeWidth={1.25} className="h-3 w-3" />
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Active, Overdue & Returned Circulation Workbench */}
              <CirculationWorkbench
                records={circulationRecords}
                totalVolumes={books.length}
                initialFilter={circulationFilter}
                processingId={processingLoanId}
                isLoading={loading}
                onMarkReturned={async (record) => {
                  setProcessingLoanId(record.id);
                  try {
                    await handleAdminReturnBorrow(record.id);
                  } finally {
                    setProcessingLoanId(null);
                  }
                }}
                onRenewLoan={async (record) => {
                  setProcessingLoanId(record.id);
                  try {
                    await handleAdminRenewBorrow(record.id);
                  } finally {
                    setProcessingLoanId(null);
                  }
                }}
              />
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

                  {showCancelAddConfirm && (
                    <div className="border-l-2 border-[var(--oxblood)] bg-[var(--canvas-secondary)] px-6 py-4 text-xs">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--oxblood)]">
                        UNSAVED CATALOG ENTRY
                      </p>
                      <p className="mt-1 text-[var(--ink-secondary)]">
                        You have unsaved catalog details. Keep editing to save, discard the draft,
                        or cancel and close your admin session.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCancelAddConfirm(false)}
                          className="swiss-btn-ghost h-8 px-3 text-[10px]"
                        >
                          Keep Editing
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCancelAddConfirm(false);
                            setShowAddBook(false);
                          }}
                          className="swiss-btn-ghost h-8 px-3 text-[10px]"
                        >
                          Discard Draft
                        </button>
                        <button
                          type="button"
                          data-session-guard-bypass="true"
                          onClick={() => beginIntentionalLogout('/login')}
                          className="swiss-btn-destructive h-8 px-3 text-[10px]"
                        >
                          Cancel &amp; Close Session
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action Hierarchy */}
                  <div className="flex flex-wrap items-center justify-end gap-3 bg-[var(--canvas-secondary)] px-6 py-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (isAddBookDirty) {
                          setShowCancelAddConfirm(true);
                        } else {
                          setShowAddBook(false);
                        }
                      }}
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

              <div className="border-y border-[var(--hairline-rule)]">
                <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  <span className="tabular-mono">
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

                {/* Mobile Collapsed Typographic Blocks */}
                <div className="divide-y divide-[var(--hairline-rule)] md:hidden">
                  {filteredAdminBooks.slice(0, visibleBooksCount).map((book) => (
                    <div key={book.id} className="space-y-2 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 ${
                              book.availableCopies > 0
                                ? 'bg-[var(--accent-olive)]'
                                : 'bg-[var(--accent-ochre)]'
                            }`}
                          />
                          {book.availableCopies}/{book.totalCopies} AVAIL.
                        </span>
                        <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                          {book.isbn}
                        </span>
                      </div>
                      <div>
                        <p className="font-serif text-lg leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                          {book.title}
                        </p>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          {book.author} · {book.category}
                        </p>
                      </div>
                      <div className="inline-flex divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)]">
                        <button
                          type="button"
                          onClick={() => handleEnrichSingleBook(book)}
                          disabled={enrichingBookId === book.id}
                          aria-label={`Enrich ${book.title}`}
                          className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-40"
                        >
                          Enrich
                        </button>
                        <button
                          onClick={() => openEditBook(book)}
                          aria-label={`Edit ${book.title}`}
                          className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setPendingDeleteBook(book)}
                          aria-label={`Delete ${book.title}`}
                          className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--oxblood)]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Exposed Swiss Ledger */}
                <div className="hidden md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--hairline-rule)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      <tr>
                        <th className="py-3.5 pr-4 font-medium">Volume</th>
                        <th className="px-4 py-3.5 font-medium">Author</th>
                        <th className="px-4 py-3.5 font-medium">ISBN &amp; Edition</th>
                        <th className="px-4 py-3.5 font-medium">Copies</th>
                        <th className="py-3.5 pl-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline-rule)]">
                      {filteredAdminBooks.slice(0, visibleBooksCount).map((book) => (
                        <tr
                          key={book.id}
                          className="group min-h-[56px] transition-colors duration-150 hover:bg-[var(--canvas-secondary)]"
                        >
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="h-11 w-8 shrink-0 overflow-hidden border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]">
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
                                <p className="font-serif text-lg leading-snug tracking-[-0.015em] text-[var(--ink-primary)]">
                                  {book.title}
                                </p>
                                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                                  {book.category}
                                  {book.callNumber ? ` · ${book.callNumber}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                            {book.author}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                            <div className="tabular-mono">{book.isbn}</div>
                            <div className="tabular-mono mt-0.5 text-[var(--ink-secondary)]/80">
                              {book.publisher || '—'}
                              {book.publicationYear ? ` · ${book.publicationYear}` : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="tabular-mono inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-primary)]">
                              <span
                                className={`h-1.5 w-1.5 shrink-0 ${
                                  book.availableCopies > 0
                                    ? 'bg-[var(--accent-olive)]'
                                    : 'bg-[var(--accent-ochre)]'
                                }`}
                              />
                              {book.availableCopies}/{book.totalCopies} AVAIL.
                            </span>
                          </td>
                          <td className="py-3.5 pl-4 text-right">
                            <div className="inline-flex divide-x divide-[var(--hairline-rule)] border border-[var(--hairline-rule)] opacity-75 transition-opacity group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => handleEnrichSingleBook(book)}
                                disabled={enrichingBookId === book.id}
                                className="flex h-8 w-8 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:bg-[var(--canvas-primary)] hover:text-[var(--ink-primary)] disabled:opacity-40"
                                title="Enrich cover & metadata via Open Library"
                                aria-label={`Enrich ${book.title}`}
                              >
                                <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => openEditBook(book)}
                                className="flex h-8 w-8 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:bg-[var(--canvas-primary)] hover:text-[var(--ink-primary)]"
                                title="Edit Book"
                                aria-label={`Edit ${book.title}`}
                              >
                                <Pencil strokeWidth={1.25} className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => setPendingDeleteBook(book)}
                                className="flex h-8 w-8 items-center justify-center text-[var(--oxblood)] transition-colors hover:bg-[var(--oxblood)] hover:text-[var(--canvas-primary)]"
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
            <div className="border-y border-[var(--hairline-rule)]">
              {/* Mobile Collapsed Typographic Blocks */}
              <div className="divide-y divide-[var(--hairline-rule)] md:hidden">
                {bookings.map((b) => (
                  <div key={b.id} className="space-y-2 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 ${
                            b.status === ('CONFIRMED' as BookingStatus)
                              ? 'bg-[var(--accent-olive)]'
                              : 'border border-[var(--ink-secondary)]'
                          }`}
                        />
                        {b.status}
                      </span>
                      <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                        {new Date(b.bookingDate).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="font-serif text-lg tracking-[-0.015em] text-[var(--ink-primary)]">
                      {b.roomName}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                      <span>{b.user?.name}</span>
                      {b.status === 'CONFIRMED' && (
                        <button
                          onClick={() => setPendingCancelBooking(b)}
                          className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--oxblood)] underline"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Exposed Swiss Ledger */}
              <div className="hidden md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--hairline-rule)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="py-3.5 pr-4 font-medium">Room</th>
                      <th className="px-4 py-3.5 font-medium">Reserved By</th>
                      <th className="px-4 py-3.5 font-medium">Date &amp; Window</th>
                      <th className="px-4 py-3.5 font-medium">Status</th>
                      <th className="py-3.5 pl-4 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-rule)]">
                    {bookings.map((b) => (
                      <tr
                        key={b.id}
                        className="group min-h-[54px] transition-colors duration-150 hover:bg-[var(--canvas-secondary)]"
                      >
                        <td className="py-3.5 pr-4 font-serif text-lg tracking-[-0.015em] text-[var(--ink-primary)]">
                          {b.roomName}
                        </td>
                        <td className="px-4 py-3.5 font-sans text-xs text-[var(--ink-secondary)]">
                          {b.user?.name}
                        </td>
                        <td className="tabular-mono px-4 py-3.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                          {new Date(b.bookingDate).toLocaleDateString()} ·{' '}
                          {new Date(b.startTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          –{' '}
                          {new Date(b.endTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 ${
                                b.status === ('CONFIRMED' as BookingStatus)
                                  ? 'bg-[var(--accent-olive)]'
                                  : 'border border-[var(--ink-secondary)]'
                              }`}
                            />
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          {b.status === 'CONFIRMED' && (
                            <button
                              onClick={() => setPendingCancelBooking(b)}
                              className="border border-[var(--hairline-rule)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--oxblood)] opacity-80 transition-all hover:border-[var(--oxblood)] hover:bg-[var(--oxblood)] hover:text-[var(--canvas-primary)] group-hover:opacity-100"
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
            <div>
              <AdminManualCard />
              <div className="border-y border-[var(--hairline-rule)]">
              {/* Mobile Collapsed Typographic Blocks */}
              <div className="divide-y divide-[var(--hairline-rule)] md:hidden">
                {users.map((u) => (
                  <div key={u.id} className="space-y-2 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans font-medium text-[var(--ink-primary)]">
                        {u.name}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 ${
                            u.role === 'ADMIN'
                              ? 'bg-[var(--accent-olive)]'
                              : 'border border-[var(--ink-secondary)]'
                          }`}
                        />
                        {u.role}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-[var(--ink-secondary)]">{u.email}</p>
                    {u.id !== currentUser?.id && (
                      <div className="pt-1">
                        <Select
                          id={`mobile-role-${u.id}`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </Select>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Exposed Swiss Ledger */}
              <div className="hidden md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--hairline-rule)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="py-3.5 pr-4 font-medium">Patron</th>
                      <th className="px-4 py-3.5 font-medium">Member ID</th>
                      <th className="px-4 py-3.5 font-medium">Membership</th>
                      <th className="px-4 py-3.5 font-medium">Role</th>
                      <th className="py-3.5 pl-4 text-right font-medium">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-rule)]">
                    {users.map((u) => (
                      <tr
                        key={u.id}
                        className="group min-h-[54px] transition-colors duration-150 hover:bg-[var(--canvas-secondary)]"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="font-sans font-medium text-[var(--ink-primary)]">{u.name}</div>
                          <div className="font-mono text-[11px] text-[var(--ink-secondary)]">{u.email}</div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs tracking-[0.06em] text-[var(--ink-primary)]">
                          {u.memberId || '—'}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                              u.membershipStatus === 'ACTIVE'
                                ? 'border-[var(--accent-olive)] text-[var(--accent-olive)]'
                                : u.membershipStatus === 'TRIAL'
                                ? 'border-[var(--accent-ochre)] text-[var(--accent-ochre)]'
                                : 'border-[var(--oxblood)] text-[var(--oxblood)]'
                            }`}
                          >
                            {u.membershipStatus || 'TRIAL'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 ${
                                u.role === 'ADMIN'
                                  ? 'bg-[var(--accent-olive)]'
                                  : 'border border-[var(--ink-secondary)]'
                              }`}
                            />
                            <Shield strokeWidth={1.25} className="h-3 w-3 text-[var(--ink-secondary)]" />
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {u.membershipStatus !== 'ACTIVE' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMembershipUpdate(u.id, { status: 'ACTIVE' }, `${u.name} activated`)
                                }
                                className="swiss-btn-ghost h-8 border-[var(--accent-olive)] px-2.5 text-[10px] text-[var(--accent-olive)]"
                              >
                                Activate
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleMembershipUpdate(
                                  u.id,
                                  { extendTrialDays: 14 },
                                  `Extended ${u.name} trial by 14 days`
                                )
                              }
                              className="swiss-btn-ghost h-8 px-2.5 text-[10px]"
                            >
                              +14d Trial
                            </button>
                            {u.id !== currentUser?.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMembershipUpdate(
                                      u.id,
                                      {
                                        status:
                                          u.membershipStatus === 'SUSPENDED' ? 'TRIAL' : 'SUSPENDED',
                                      },
                                      u.membershipStatus === 'SUSPENDED'
                                        ? `${u.name} reinstated`
                                        : `${u.name} suspended`
                                    )
                                  }
                                  className="swiss-btn-ghost h-8 border-[var(--oxblood)] px-2.5 text-[10px] text-[var(--oxblood)]"
                                >
                                  {u.membershipStatus === 'SUSPENDED' ? 'Reinstate' : 'Suspend'}
                                </button>
                                <FormField
                                  label={`Role for ${u.name}`}
                                  htmlFor={`role-${u.id}`}
                                  srOnlyLabel
                                  className="w-28"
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
                              </>
                            ) : (
                              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]/70">
                                Current Session
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </div>
            </div>
          )}
          {/* TAB 5: LIBRARY ANALYTICS DASHBOARD */}
          {activeTab === 'analytics' && (
            <LibraryAnalyticsPanel
              analytics={analytics}
              onRefresh={loadAll}
              range={analyticsRange}
              onRangeChange={handleAnalyticsRangeChange}
            />
          )}

          {/* TAB 6: OVERDUE & FINE MANAGEMENT */}
          {activeTab === 'fines' && (
            <FinesLedgerPanel data={finesData} onSettleFine={handleSettleFine} />
          )}

          {/* TAB 7: CURATED ARCHIVE BOOK SUGGESTIONS */}
          {activeTab === 'suggestions' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-rule)] pb-4">
                <div>
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                    CURATED ARCHIVE · LIBRARIAN REVIEW QUEUE
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                    Reader Entry Suggestions
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      'ALL',
                      'PENDING',
                      'UNDER_CONSIDERATION',
                      'UPDATING_SOON',
                      'APPROVED',
                      'DECLINED',
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSuggestionFilter(st)}
                      className={`border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                        suggestionFilter === st
                          ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--canvas-primary)]'
                          : 'border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {filteredSuggestions.length === 0 ? (
                <div className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/40 py-12 text-center font-mono text-xs text-[var(--ink-secondary)]">
                  No book entry suggestions in this stage.
                </div>
              ) : (
                <div className="divide-y divide-[var(--hairline-rule)] border-y border-[var(--hairline-rule)]">
                  {filteredSuggestions.map((sug) => {
                    const isBusy = processingSuggestionId === sug.id;
                    return (
                      <div key={sug.id} className="space-y-4 py-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-serif text-xl text-[var(--ink-primary)]">
                                {sug.title}
                              </h3>
                              <span className="border border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                                {sug.status.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <p className="text-sm text-[var(--ink-secondary)]">
                              by {sug.author}
                              {sug.era ? ` · ${sug.era}` : ''}
                              {sug.isbn ? ` · ISBN ${sug.isbn}` : ''}
                              {` · ${sug.requestedCopies} requested`}
                            </p>
                            {sug.user && (
                              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                                SUBMITTED BY {sug.user.name} ({sug.user.email}) ·{' '}
                                {new Date(sug.createdAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>

                        {(sug.description || sug.justification) && (
                          <div className="grid grid-cols-1 gap-3 border-l-2 border-[var(--hairline-rule)] bg-[var(--canvas-secondary)]/40 px-4 py-3 text-xs sm:grid-cols-2">
                            {sug.description && (
                              <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                                  EDITION / SYNOPSIS
                                </p>
                                <p className="mt-1 leading-relaxed text-[var(--ink-primary)]">
                                  {sug.description}
                                </p>
                              </div>
                            )}
                            {sug.justification && (
                              <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                                  ARCHIVAL MERIT / JUSTIFICATION
                                </p>
                                <p className="mt-1 leading-relaxed text-[var(--ink-primary)]">
                                  {sug.justification}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                          <div className="flex-1">
                            <FormField
                              label="Message to Requester (Sent with Stage Update)"
                              htmlFor={`sug-note-${sug.id}`}
                            >
                              <Input
                                id={`sug-note-${sug.id}`}
                                value={suggestionNoteById[sug.id] ?? ''}
                                onChange={(e) =>
                                  setSuggestionNoteById((prev) => ({
                                    ...prev,
                                    [sug.id]: e.target.value,
                                  }))
                                }
                                placeholder="Optional Librarian note on archival merit, timing, or edition..."
                              />
                            </FormField>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleSuggestionDecision(sug.id, 'UNDER_CONSIDERATION')
                              }
                              className="swiss-btn-ghost h-10 px-3 text-[10px]"
                            >
                              Under Consideration
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSuggestionDecision(sug.id, 'UPDATING_SOON')}
                              className="swiss-btn-ghost h-10 px-3 text-[10px]"
                            >
                              Updating Soon
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleSuggestionDecision(sug.id, 'APPROVED', true)
                              }
                              className="swiss-btn-primary h-10 px-3 text-[10px]"
                            >
                              Approve &amp; Catalog
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSuggestionDecision(sug.id, 'DECLINED')}
                              className="swiss-btn-destructive h-10 px-3 text-[10px]"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Archival Activity & Audit Stream */}
      {!loading && (
        <section aria-label="Archival Activity Stream" className="border-y border-[var(--hairline-rule)]">
          <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] py-3.5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              ARCHIVAL ACTIVITY &amp; AUDIT STREAM
            </span>
            <span className="tabular-mono font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
              {recentAuditEvents.length} RECENT ENTRIES
            </span>
          </div>
          {recentAuditEvents.length === 0 ? (
            <div className="py-8 text-center font-mono text-xs text-[var(--ink-secondary)]">
              No circulation or reservation activity recorded in this ledger.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--hairline-rule)]">
              {recentAuditEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm transition-colors duration-150 hover:bg-[var(--canvas-secondary)]"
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
                        ? 'bg-[var(--accent-ochre)]'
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
          className="swiss-scrim archival-scrim-enter fixed inset-0 z-50 flex items-center justify-center p-4"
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
          className="swiss-scrim archival-scrim-enter fixed inset-0 z-50 flex items-center justify-center p-4"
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
          className="swiss-scrim archival-scrim-enter fixed inset-0 z-50 flex justify-end"
          onClick={() => setEditingBook(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Edit Volume"
            onClick={(e) => e.stopPropagation()}
            className="archival-drawer-enter flex h-full w-full max-w-2xl flex-col border-l border-[var(--hairline-rule)] bg-[var(--canvas-primary)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--hairline-rule)] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                  EDIT VOLUME · CATALOG RECORD
                </p>
                <h2 className="mt-1 font-serif text-2xl font-normal leading-tight text-[var(--ink-primary)]">
                  {editingBook.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                aria-label="Close edit drawer"
                className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                <X strokeWidth={1.25} className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleUpdateBook}
              className="flex flex-1 flex-col justify-between overflow-y-auto"
            >
              <div className="divide-y divide-[var(--hairline-rule)]">
                {/* 01 / BIBLIOGRAPHIC */}
                <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <div className="md:sticky md:top-4 space-y-2.5">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                        01 / BIBLIOGRAPHIC
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        Core title, attribution, ISBN-13, and Open Library enrichment.
                      </p>
                      <button
                        type="button"
                        onClick={handleLookupEditBook}
                        disabled={lookingUpEdit}
                        className="swiss-btn-ghost h-8 gap-1.5 px-2.5 text-[10px]"
                      >
                        <Sparkles strokeWidth={1.25} className="h-3 w-3" />
                        {lookingUpEdit ? 'Fetching...' : 'Auto-Enrich Fields'}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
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
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, title: e.target.value })
                        }
                      />
                    </FormField>

                    <FormField label="Author" htmlFor="editBookAuthor" error={editBookErrors.author}>
                      <Input
                        id="editBookAuthor"
                        required
                        value={editBookForm.author}
                        hasError={Boolean(editBookErrors.author)}
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, author: e.target.value })
                        }
                      />
                    </FormField>

                    <FormField label="ISBN" htmlFor="editBookIsbn" error={editBookErrors.isbn}>
                      <Input
                        id="editBookIsbn"
                        required
                        value={editBookForm.isbn}
                        hasError={Boolean(editBookErrors.isbn)}
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, isbn: e.target.value })
                        }
                      />
                    </FormField>
                  </div>
                </div>

                {/* 02 / TAXONOMY & COPIES */}
                <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <div className="md:sticky md:top-4 space-y-2">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                        02 / TAXONOMY &amp; COPIES
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        Subject classification, call number, and live stack counts.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
                    <FormField label="Category" htmlFor="editBookCategory">
                      <Select
                        id="editBookCategory"
                        value={editBookForm.category}
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, category: e.target.value })
                        }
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
                          setEditBookForm({
                            ...editBookForm,
                            totalCopies: Number(e.target.value),
                          })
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
                          setEditBookForm({
                            ...editBookForm,
                            availableCopies: Number(e.target.value),
                          })
                        }
                      />
                    </FormField>
                  </div>
                </div>

                {/* 03 / COVER & PROVENANCE */}
                <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <div className="md:sticky md:top-4 space-y-2.5">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                        03 / COVER &amp; PROVENANCE
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        Publisher imprint, edition year, cover plate, and archival synopsis.
                      </p>
                      {editBookForm.imageUrl && (
                        <img
                          src={editBookForm.imageUrl}
                          alt="Cover preview"
                          className="h-28 w-20 border border-[var(--hairline-rule)] object-cover"
                        />
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
                    <FormField label="Publisher" htmlFor="editPublisher">
                      <Input
                        id="editPublisher"
                        placeholder="e.g. Penguin Classics"
                        value={editBookForm.publisher}
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, publisher: e.target.value })
                        }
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

                    <FormField label="Translator" htmlFor="editTranslator" className="sm:col-span-2">
                      <Input
                        id="editTranslator"
                        value={editBookForm.translator}
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, translator: e.target.value })
                        }
                      />
                    </FormField>

                    <FormField
                      label="Cover Image URL"
                      htmlFor="editImageUrl"
                      className="sm:col-span-2"
                    >
                      <Input
                        id="editImageUrl"
                        type="url"
                        value={editBookForm.imageUrl}
                        onChange={(e) =>
                          setEditBookForm({ ...editBookForm, imageUrl: e.target.value })
                        }
                      />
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
                </div>
              </div>

              {showCancelEditConfirm && (
                <div className="border-t border-[var(--hairline-rule)] border-l-2 border-l-[var(--oxblood)] bg-[var(--canvas-secondary)] px-6 py-4 text-xs">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--oxblood)]">
                    UNSAVED VOLUME EDITS
                  </p>
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    Closing without saving will discard your edits. Keep editing to save, discard
                    changes, or cancel and close your admin session.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCancelEditConfirm(false)}
                      className="swiss-btn-ghost h-8 px-3 text-[10px]"
                    >
                      Keep Editing
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCancelEditConfirm(false);
                        setEditingBook(null);
                      }}
                      className="swiss-btn-ghost h-8 px-3 text-[10px]"
                    >
                      Discard Changes
                    </button>
                    <button
                      type="button"
                      data-session-guard-bypass="true"
                      onClick={() => beginIntentionalLogout('/login')}
                      className="swiss-btn-destructive h-8 px-3 text-[10px]"
                    >
                      Cancel &amp; Close Session
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-[var(--hairline-rule)] bg-[var(--canvas-secondary)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setShowCancelEditConfirm(true)}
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
          </main>
        </div>
      </div>
    </div>
  );
};
