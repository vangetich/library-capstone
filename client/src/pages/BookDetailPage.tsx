import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, BookCheck, Star, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book, Review } from '../types';
import { useAuth } from '../context/AuthContext';

export const BookDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState<(Book & { reviews?: Review[] }) | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [requestingBorrow, setRequestingBorrow] = useState(false);

  // Review state (wired to Phase 8 endpoint)
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchBook = async () => {
    try {
      const res = await api.get(`/books/${id}`);
      setBook(res.data.book);
    } catch {
      toast.error('Book not found');
      navigate('/catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBook();
    if (user && id) {
      api
        .get('/reading-list')
        .then((res) => {
          setIsSaved(res.data.items.some((item: any) => item.bookId === id));
        })
        .catch(() => {});
    }
  }, [id, user]);

  const handleToggleReadingList = async () => {
    if (!user || !book) {
      toast.error('Please sign in first');
      return;
    }
    try {
      if (isSaved) {
        await api.delete(`/reading-list/${book.id}`);
        setIsSaved(false);
        toast.success('Removed from reading list');
      } else {
        await api.post('/reading-list', { bookId: book.id });
        setIsSaved(true);
        toast.success('Added to reading list');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update reading list');
    }
  };

  const handleRequestBorrow = async () => {
    if (!user || !book) {
      toast.error('Please sign in to borrow books');
      navigate('/login');
      return;
    }
    setRequestingBorrow(true);
    try {
      await api.post('/borrows', { bookId: book.id });
      toast.success('Borrow request submitted! Pending admin approval.');
      navigate('/borrows');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to request borrow');
    } finally {
      setRequestingBorrow(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !book) {
      toast.error('Please sign in to leave a review');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post('/reviews', { bookId: book.id, rating, comment });
      toast.success('Review submitted!');
      setComment('');
      fetchBook();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading || !book) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;

  return (
    <div className="space-y-8">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      {/* Main Book Card */}
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3 md:p-8">
        <div className="overflow-hidden rounded-xl bg-slate-100">
          {book.imageUrl ? (
            <img src={book.imageUrl} alt={book.title} className="h-80 w-full object-cover" />
          ) : (
            <div className="flex h-80 items-center justify-center text-slate-400">
              <BookOpen className="h-16 w-16" />
            </div>
          )}
        </div>

        <div className="flex flex-col md:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {book.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {isAvailable
                ? `${book.availableCopies} of ${book.totalCopies} copies available`
                : 'Currently Unavailable'}
            </span>
            <span className="flex items-center gap-1 text-sm font-semibold text-amber-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {book.averageRating ? `${book.averageRating} (${book.reviewCount} reviews)` : 'No ratings yet'}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-slate-900">{book.title}</h1>
          <p className="mt-1 text-base font-medium text-slate-600">by {book.author}</p>
          <p className="mt-1 text-xs text-slate-400">ISBN: {book.isbn}</p>

          <p className="mt-4 leading-relaxed text-slate-700">
            {book.description || 'No description provided for this title.'}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
            <button
              onClick={handleRequestBorrow}
              disabled={!isAvailable || requestingBorrow}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BookCheck className="h-4 w-4" />
              {requestingBorrow ? 'Submitting...' : 'Request Borrow'}
            </button>

            <button
              onClick={handleToggleReadingList}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                isSaved
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4" />
                  Saved in Reading List
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Add to Reading List
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Reviews & Ratings Section */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Submit Review Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Write a Review</h2>
          <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Rating</label>
              <div className="mt-1 flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 focus:outline-none"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="comment" className="block text-sm font-medium text-slate-700">
                Your Review
              </label>
              <textarea
                id="comment"
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your thoughts on this book..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        {/* Review List */}
        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">
            Reader Reviews ({book.reviews?.length || 0})
          </h2>
          {!book.reviews || book.reviews.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No reviews yet. Be the first to review this book!
            </div>
          ) : (
            book.reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{rev.user.name}</span>
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {new Date(rev.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};