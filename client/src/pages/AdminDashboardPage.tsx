import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Users,
  Clock,
  Calendar,
  Check,
  X,
  Plus,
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-stonehair/80 pb-5 dark:border-obsidian-border">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-bronze dark:text-bronze-light">
          Administration
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink dark:text-[#F5F1EA]">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
          Manage borrow approvals, catalog inventory, study room reservations, and user roles
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stonehair pb-3 dark:border-obsidian-border">
        <button
          onClick={() => setActiveTab('borrows')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'borrows'
              ? 'bg-ink text-parchment dark:bg-bronze dark:text-obsidian'
              : 'border border-stonehair bg-white/80 text-ink-muted hover:border-bronze/50 hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-stone-300 dark:hover:text-[#F5F1EA]'
          }`}
        >
          <Clock className="h-4 w-4" />
          Borrow Requests
          {pendingCount > 0 && (
            <span className="rounded-full bg-bronze px-2 py-0.5 text-xs font-bold text-parchment dark:bg-obsidian dark:text-bronze-light">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('books')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'books'
              ? 'bg-ink text-parchment dark:bg-bronze dark:text-obsidian'
              : 'border border-stonehair bg-white/80 text-ink-muted hover:border-bronze/50 hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-stone-300 dark:hover:text-[#F5F1EA]'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Books ({books.length})
        </button>

        <button
          onClick={() => setActiveTab('bookings')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'bookings'
              ? 'bg-ink text-parchment dark:bg-bronze dark:text-obsidian'
              : 'border border-stonehair bg-white/80 text-ink-muted hover:border-bronze/50 hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-stone-300 dark:hover:text-[#F5F1EA]'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Bookings ({bookings.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'users'
              ? 'bg-ink text-parchment dark:bg-bronze dark:text-obsidian'
              : 'border border-stonehair bg-white/80 text-ink-muted hover:border-bronze/50 hover:text-ink dark:border-obsidian-border dark:bg-obsidian-surface dark:text-stone-300 dark:hover:text-[#F5F1EA]'
          }`}
        >
          <Users className="h-4 w-4" />
          Users ({users.length})
        </button>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-stone-200/70 dark:bg-obsidian-surface" />
      ) : (
        <>
          {/* TAB 1: BORROW MANAGEMENT */}
          {activeTab === 'borrows' && (
            <div className="athena-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-stonehair bg-parchment/80 text-xs uppercase tracking-wider text-ink-muted dark:border-obsidian-border dark:bg-obsidian/80 dark:text-stone-400">
                    <tr>
                      <th className="px-5 py-3.5">Member</th>
                      <th className="px-5 py-3.5">Book</th>
                      <th className="px-5 py-3.5">Stock</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stonehair/70 dark:divide-obsidian-border">
                    {borrows.map((req) => (
                      <tr key={req.id} className="hover:bg-parchment/50 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-ink dark:text-[#F5F1EA]">
                            {req.user.name}
                          </p>
                          <p className="text-xs text-ink-muted dark:text-stone-400">
                            {req.user.email}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-medium text-ink dark:text-stone-200">
                          {req.book.title}
                        </td>
                        <td className="px-5 py-4 text-xs text-ink-muted dark:text-stone-400">
                          {req.book.availableCopies} / {req.book.totalCopies}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              req.status === ('PENDING' as BorrowStatus)
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                : req.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                : req.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                : 'bg-stone-200/80 text-ink-muted dark:bg-white/10 dark:text-stone-300'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {req.status === 'PENDING' ? (
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleBorrowDecision(req.id, 'approve')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleBorrowDecision(req.id, 'reject')}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-ink-muted/70 dark:text-stone-500">
                              Processed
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

          {/* TAB 2: BOOK MANAGEMENT */}
          {activeTab === 'books' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => setShowAddBook(!showAddBook)}
                  className="athena-btn-primary inline-flex h-10 items-center gap-2 rounded-xl"
                >
                  <Plus className="h-4 w-4" />
                  {showAddBook ? 'Close Form' : 'Add New Book'}
                </button>
              </div>

              {showAddBook && (
                <form
                  onSubmit={handleCreateBook}
                  className="athena-card grid grid-cols-1 gap-4 p-6 sm:grid-cols-2"
                >
                  <FormField label="Book Title" htmlFor="bookTitle" error={bookErrors.title}>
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

                  <FormField
                    label="Description"
                    htmlFor="bookDescription"
                    className="sm:col-span-2"
                  >
                    <Textarea
                      id="bookDescription"
                      rows={3}
                      placeholder="Brief synopsis of the book..."
                      value={newBook.description}
                      onChange={(e) => setNewBook({ ...newBook, description: e.target.value })}
                    />
                  </FormField>

                  <button
                    type="submit"
                    className="athena-btn-primary h-11 rounded-xl sm:col-span-2"
                  >
                    Save Book to Catalog
                  </button>
                </form>
              )}

              <div className="athena-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stonehair bg-parchment/80 text-xs uppercase tracking-wider text-ink-muted dark:border-obsidian-border dark:bg-obsidian/80 dark:text-stone-400">
                      <tr>
                        <th className="px-5 py-3.5">Title</th>
                        <th className="px-5 py-3.5">Author</th>
                        <th className="px-5 py-3.5">Category</th>
                        <th className="px-5 py-3.5">Available / Total</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stonehair/70 dark:divide-obsidian-border">
                      {books.map((book) => (
                        <tr key={book.id}>
                          <td className="px-5 py-3.5 font-semibold text-ink dark:text-[#F5F1EA]">
                            {book.title}
                          </td>
                          <td className="px-5 py-3.5 text-ink-muted dark:text-stone-400">
                            {book.author}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-medium text-bronze dark:text-bronze-light">
                            {book.category}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-ink dark:text-stone-200">
                            {book.availableCopies} / {book.totalCopies}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => handleDeleteBook(book.id)}
                              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                              title="Delete Book"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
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
                  <thead className="border-b border-stonehair bg-parchment/80 text-xs uppercase tracking-wider text-ink-muted dark:border-obsidian-border dark:bg-obsidian/80 dark:text-stone-400">
                    <tr>
                      <th className="px-5 py-3.5">Room</th>
                      <th className="px-5 py-3.5">Reserved By</th>
                      <th className="px-5 py-3.5">Date &amp; Time</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stonehair/70 dark:divide-obsidian-border">
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="px-5 py-3.5 font-semibold text-ink dark:text-[#F5F1EA]">
                          {b.roomName}
                        </td>
                        <td className="px-5 py-3.5 text-ink-muted dark:text-stone-400">
                          {b.user?.name}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-muted dark:text-stone-400">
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
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              b.status === ('CONFIRMED' as BookingStatus)
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                : 'bg-stone-200/80 text-ink-muted dark:bg-white/10 dark:text-stone-400'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {b.status === 'CONFIRMED' && (
                            <button
                              onClick={() => handleCancelBooking(b.id)}
                              className="rounded-lg border border-stonehair px-3 py-1 text-xs font-medium text-ink-muted hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-obsidian-border dark:text-stone-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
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
                  <thead className="border-b border-stonehair bg-parchment/80 text-xs uppercase tracking-wider text-ink-muted dark:border-obsidian-border dark:bg-obsidian/80 dark:text-stone-400">
                    <tr>
                      <th className="px-5 py-3.5">Name</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5 text-right">Role Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stonehair/70 dark:divide-obsidian-border">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3.5 font-semibold text-ink dark:text-[#F5F1EA]">
                          {u.name}
                        </td>
                        <td className="px-5 py-3.5 text-ink-muted dark:text-stone-400">
                          {u.email}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.role === 'ADMIN'
                                ? 'bg-bronze/20 text-bronze-dark dark:bg-bronze/25 dark:text-bronze-light'
                                : 'bg-stone-200/80 text-ink-muted dark:bg-white/10 dark:text-stone-300'
                            }`}
                          >
                            <Shield className="h-3 w-3" />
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
                            <span className="text-xs text-ink-muted/70 dark:text-stone-500">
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
    </div>
  );
};
