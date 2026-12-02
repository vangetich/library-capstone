import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, BookCheck, Star, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Book, Review } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Textarea } from '../components/ui/FormControls';

export const BookDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState<(Book & { reviews?: Review[] }) | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [requestingBorrow, setRequestingBorrow] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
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
    setCommentError('');

    if (!user || !book) {
      toast.error('Please sign in to leave a review');
      return;
    }

    if (comment.trim().length < 2) {
      setCommentError('Please write at least 2 characters for your review.');
      return;
    }

    setSubmittingReview(true);
    try {
      await api.post('/reviews', { bookId: book.id, rating, comment });
      toast.success('Review submitted!');
      setComment('');
      fetchBook();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to submit review';
      setCommentError(msg);
      toast.error(msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading || !book) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-bronze border-t-transparent" />
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;

  return (
    <div className="space-y-8">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-bronze-dark dark:text-stone-400 dark:hover:text-bronze-light"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      {/* Main Book Card */}
      <div className="athena-card grid grid-cols-1 gap-8 p-6 md:grid-cols-3 md:p-8">
        <div className="overflow-hidden rounded-xl bg-stone-100 dark:bg-obsidian">
          {book.imageUrl ? (
            <img src={book.imageUrl} alt={book.title} className="h-80 w-full object-cover" />
          ) : (
            <div className="flex h-80 items-center justify-center text-bronze/40">
              <BookOpen className="h-16 w-16" />
            </div>
          )}
        </div>

        <div className="flex flex-col md:col-span-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-bronze/15 px-3 py-1 text-xs font-semibold text-bronze-dark dark:bg-bronze/20 dark:text-bronze-light">
              {book.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isAvailable
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
              }`}
            >
              {isAvailable
                ? `${book.availableCopies} of ${book.totalCopies} copies available`
                : 'Currently Unavailable'}
            </span>
            <span className="flex items-center gap-1 text-sm font-semibold text-amber-700 dark:text-amber-400">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              {book.averageRating
                ? `${book.averageRating} (${book.reviewCount} reviews)`
                : 'No ratings yet'}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-ink sm:text-4xl dark:text-[#F5F1EA]">
            {book.title}
          </h1>
          <p className="mt-1 text-base font-medium text-ink-muted dark:text-stone-300">
            by {book.author}
          </p>
          <p className="mt-1 text-xs text-ink-muted/80 dark:text-stone-400">ISBN: {book.isbn}</p>

          {(book.era || book.region || book.literaryTradition) && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {book.era && (
                <span className="rounded-lg border border-stonehair bg-parchment px-2.5 py-1 font-medium text-ink-muted dark:border-obsidian-border dark:bg-obsidian dark:text-stone-300">
                  Era: {book.era}
                </span>
              )}
              {book.region && (
                <span className="rounded-lg border border-stonehair bg-parchment px-2.5 py-1 font-medium text-ink-muted dark:border-obsidian-border dark:bg-obsidian dark:text-stone-300">
                  Region: {book.region}
                </span>
              )}
              {book.literaryTradition && (
                <span className="rounded-lg border border-stonehair bg-parchment px-2.5 py-1 font-medium text-ink-muted dark:border-obsidian-border dark:bg-obsidian dark:text-stone-300">
                  Tradition: {book.literaryTradition}
                </span>
              )}
            </div>
          )}

          <p className="mt-4 leading-relaxed text-ink/90 dark:text-stone-300">
            {book.description || 'No description provided for this title.'}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
            <button
              onClick={handleRequestBorrow}
              disabled={!isAvailable || requestingBorrow}
              className="athena-btn-primary inline-flex h-11 items-center gap-2 rounded-xl px-5"
            >
              <BookCheck className="h-4 w-4" />
              {requestingBorrow ? 'Submitting...' : 'Request Borrow'}
            </button>

            <button
              onClick={handleToggleReadingList}
              className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                isSaved
                  ? 'border-bronze/50 bg-bronze/10 text-bronze-dark dark:bg-bronze/20 dark:text-bronze-light'
                  : 'border-stonehair bg-white/80 text-ink hover:border-bronze/50 dark:border-obsidian-border dark:bg-obsidian dark:text-stone-200 dark:hover:border-bronze/50'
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
        <div className="athena-card p-6">
          <h2 className="font-serif text-xl font-bold text-ink dark:text-[#F5F1EA]">
            Write a Review
          </h2>
          <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
            <FormField label="Rating" helperText="Select 1 to 5 stars.">
              {/* Matches exact h-11, rounded-xl, border, and focus rhythm of <Input /> */}
              <div className="flex h-11 items-center justify-between rounded-xl border border-stonehair bg-white/90 px-3.5 shadow-sm backdrop-blur-sm transition-colors focus-within:border-bronze focus-within:ring-2 focus-within:ring-bronze/20 dark:border-obsidian-border dark:bg-obsidian dark:focus-within:border-bronze-light">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="rounded p-0.5 focus:outline-none focus:ring-2 focus:ring-bronze/30"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-5 w-5 transition-colors ${
                          star <= rating
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-stone-300 dark:text-stone-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-semibold text-ink-muted dark:text-stone-400">
                  {rating} / 5
                </span>
              </div>
            </FormField>

            <FormField
              label="Your Review"
              htmlFor="comment"
              helperText="One review per member per book."
              error={commentError}
            >
              <Textarea
                id="comment"
                rows={3}
                required
                value={comment}
                hasError={Boolean(commentError)}
                onChange={(e) => {
                  setComment(e.target.value);
                  setCommentError('');
                }}
                placeholder="Share your thoughts on this book..."
              />
            </FormField>

            <button
              type="submit"
              disabled={submittingReview}
              className="athena-btn-primary h-11 w-full rounded-xl"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        {/* Review List */}
        <div className="space-y-4 lg:col-span-2">
          <h2 className="font-serif text-xl font-bold text-ink dark:text-[#F5F1EA]">
            Reader Reviews ({book.reviews?.length || 0})
          </h2>
          {!book.reviews || book.reviews.length === 0 ? (
            <div className="athena-card p-8 text-center text-sm text-ink-muted dark:text-stone-400">
              No reviews yet. Be the first to review this book!
            </div>
          ) : (
            book.reviews.map((rev) => (
              <div key={rev.id} className="athena-card p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink dark:text-[#F5F1EA]">
                    {rev.user.name}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < rev.rating
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-stone-200 dark:text-stone-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm text-ink/90 dark:text-stone-300">{rev.comment}</p>
                <p className="mt-2 text-xs text-ink-muted/80 dark:text-stone-400">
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
