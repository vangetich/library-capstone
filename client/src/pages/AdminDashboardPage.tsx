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

type Tab = 'borrows' | 'books' | 'bookings' | 'users';

export const AdminDashboardPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('borrows');

  const [borrows, setBorrows] = useState<any[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Book modal/form state
  const [showAddBook, setShowAddBook] = useState(false);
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

  // Borrow actions
  const handleBorrowDecision = async (id: string, action: 'approve' | 'reject') => {
    try {
      await api.patch(`/borrows/${id}/${action}`);
      toast.success(`Borrow request ${action}d`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
    }
  };

  // Book actions
  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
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

  // Booking actions
  const handleCancelBooking = async (bookingId: string) => {
    try {
      await api.patch(`/bookings/${bookingId}/cancel`);
      toast.success('Booking cancelled');
      await loadAll();
    } catch {
      toast.error('Failed to cancel booking');
    }
  };

  // User role action
  const handleToggleRole = async (targetId: string, currentRole: Role) => {
    const nextRole: Role = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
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
      {/* Header + Quick Stats */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Manage borrow approvals, catalog inventory, study room reservations, and user roles
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('borrows')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'borrows'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Clock className="h-4 w-4" />
          Borrow Requests
          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('books')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'books'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Books ({books.length})
        </button>

        <button
          onClick={() => setActiveTab('bookings')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'bookings'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Bookings ({bookings.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Users className="h-4 w-4" />
          Users ({users.length})
        </button>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <>
          {/* TAB 1: BORROW MANAGEMENT */}
          {activeTab === 'borrows' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Member</th>
                      <th className="px-5 py-3.5">Book</th>
                      <th className="px-5 py-3.5">Stock</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {borrows.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">{req.user.name}</p>
                          <p className="text-xs text-slate-500">{req.user.email}</p>
                        </td>
                        <td className="px-5 py-4 font-medium text-slate-800">{req.book.title}</td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          {req.book.availableCopies} / {req.book.totalCopies}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              req.status === ('PENDING' as BorrowStatus)
                                ? 'bg-amber-100 text-amber-800'
                                : req.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : req.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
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
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleBorrowDecision(req.id, 'reject')}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Processed</span>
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
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  {showAddBook ? 'Close Form' : 'Add New Book'}
                </button>
              </div>

              {showAddBook && (
                <form
                  onSubmit={handleCreateBook}
                  className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
                >
                  <input
                    required
                    placeholder="Book Title"
                    value={newBook.title}
                    onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Author"
                    value={newBook.author}
                    onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="ISBN (e.g. 978-0132350884)"
                    value={newBook.isbn}
                    onChange={(e) => setNewBook({ ...newBook, isbn: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Category (e.g. Programming)"
                    value={newBook.category}
                    onChange={(e) => setNewBook({ ...newBook, category: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Total Copies"
                    value={newBook.totalCopies}
                    onChange={(e) =>
                      setNewBook({ ...newBook, totalCopies: Number(e.target.value) })
                    }
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    placeholder="Cover Image URL (optional)"
                    value={newBook.imageUrl}
                    onChange={(e) => setNewBook({ ...newBook, imageUrl: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <textarea
                    placeholder="Book description..."
                    value={newBook.description}
                    onChange={(e) => setNewBook({ ...newBook, description: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 sm:col-span-2"
                  >
                    Save Book to Catalog
                  </button>
                </form>
              )}

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Title</th>
                      <th className="px-5 py-3.5">Author</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Available / Total</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {books.map((book) => (
                      <tr key={book.id}>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{book.title}</td>
                        <td className="px-5 py-3.5 text-slate-600">{book.author}</td>
                        <td className="px-5 py-3.5 text-xs text-indigo-600">{book.category}</td>
                        <td className="px-5 py-3.5 font-medium">
                          {book.availableCopies} / {book.totalCopies}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => handleDeleteBook(book.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
          )}

          {/* TAB 3: BOOKING MANAGEMENT */}
          {activeTab === 'bookings' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Room</th>
                    <th className="px-5 py-3.5">Reserved By</th>
                    <th className="px-5 py-3.5">Date & Time</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{b.roomName}</td>
                      <td className="px-5 py-3.5 text-slate-600">{b.user?.name}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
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
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {b.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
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
          )}

          {/* TAB 4: USER MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5 text-right">Role Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{u.name}</td>
                      <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.role === 'ADMIN'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-700'
                          }`}
                        >
                          <Shield className="h-3 w-3" />
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {u.id !== currentUser?.id ? (
                          <button
                            onClick={() => handleToggleRole(u.id, u.role)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Make {u.role === 'ADMIN' ? 'USER' : 'ADMIN'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Current Session</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};