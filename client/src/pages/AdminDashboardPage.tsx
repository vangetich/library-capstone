import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book, Role, BorrowStatus, BookingStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Input, Select, Textarea, extractFieldErrors } from '../components/ui/FormControls';

type Tab = 'borrows' | 'books' | 'bookings' | 'users';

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
  const [loading, setLoading] = useState(true);

  const [showAddBook, setShowAddBook] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [editBookErrors, setEditBookErrors] = useState<Record<string, string>>({});
  const [savingEditBook, setSavingEditBook] = useState(false);
  const [editBookForm, setEditBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Programming',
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
    description: '',
    imageUrl: '',
    totalCopies: 3,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [borrowsRes, booksRes, bookingsRes, usersRes] = await Promise.all([
        api.get('/borrows'),
        api.get('/books'),
        api.get('/bookings'),
        api.get('/admin/users'),
      ]);
      setBorrows(borrowsRes.data.requests);
      setBooks(booksRes.data.books);
      setBookings(bookingsRes.data.bookings);
      setUsers(usersRes.data.users);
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
    } catch (err: any) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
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
        ...newBook,
        totalCopies: Number(newBook.totalCopies),
      });
      toast.success('Book added to catalog');
      setShowAddBook(false);
      setNewBook({
        title: '',
        author: '',
        isbn: '',
        category: 'Programming',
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
              <div className="flex justify-end">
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

              {showAddBook && (
                <form
                  onSubmit={handleCreateBook}
                  className="athena-card swiss-modal-enter divide-y divide-[var(--hairline-rule)]"
                >
                  {/* 01 / BIBLIOGRAPHIC */}
                  <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <div className="md:sticky md:top-20">
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          01 / BIBLIOGRAPHIC
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          Canonical title, primary author attribution, and standard ISBN identifier.
                        </p>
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
                      <div className="md:sticky md:top-20">
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          03 / COVER &amp; SYNOPSIS
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          Optional cover plate URL and archival synopsis for the catalog card.
                        </p>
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
                          placeholder="https://images.unsplash.com/..."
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
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--hairline-rule)] bg-surface/40 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Title</th>
                        <th className="px-5 py-3.5 font-medium">Author</th>
                        <th className="px-5 py-3.5 font-medium">Category</th>
                        <th className="px-5 py-3.5 font-medium">Available / Total</th>
                        <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline-rule)]">
                      {books.map((book) => (
                        <tr key={book.id} className="transition-colors duration-150 hover:bg-surface/40">
                          <td className="px-5 py-3.5 font-serif text-lg leading-snug text-[var(--ink-primary)]">
                            {book.title}
                          </td>
                          <td className="px-5 py-3.5 text-[var(--ink-secondary)]">{book.author}</td>
                          <td className="px-5 py-3.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                            {book.category}
                          </td>
                          <td className="tabular-mono px-5 py-3.5 text-xs text-[var(--ink-primary)]">
                            {book.availableCopies} / {book.totalCopies}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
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
