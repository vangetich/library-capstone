import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookCheck,
  Star,
  BookOpen,
  Pencil,
  Trash2,
} from 'lucide-react';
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

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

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

  const startEditReview = (rev: Review) => {
    setEditingReviewId(rev.id);
    setEditRating(rev.rating);
    setEditComment(rev.comment);
  };

  const handleSaveEditReview = async (reviewId: string) => {
    if (editComment.trim().length < 2) {
      toast.error('Review must be at least 2 characters');
      return;
    }
    setSavingEdit(true);
    try {
      await api.patch(`/reviews/${reviewId}`, {
        rating: editRating,
        comment: editComment.trim(),
      });
      toast.success('Review updated');
      setEditingReviewId(null);
      await fetchBook();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update review');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted');
      await fetchBook();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete review');
    }
  };

  if (loading || !book) {
    return (
      <div className="space-y-8">
        <div className="h-4 w-32 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
        <div className="athena-card grid grid-cols-1 gap-8 p-6 md:grid-cols-3 md:p-8">
          <div className="h-80 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
          <div className="space-y-4 md:col-span-2">
            <div className="h-5 w-48 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
            <div className="h-10 w-3/4 animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
            <div className="h-24 w-full animate-pulse border border-[var(--hairline-rule)] bg-surface/40" />
          </div>
        </div>
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;

  return (
    <div className="space-y-8">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
      >
        <ArrowLeft strokeWidth={1.25} className="h-3.5 w-3.5" />
        Back to Catalog
      </Link>

      {/* Main Book Card */}
      <div className="athena-card grid grid-cols-1 gap-8 p-6 md:grid-cols-3 md:p-8">
        <div className="overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
          {book.imageUrl ? (
            <img src={book.imageUrl} alt={book.title} className="h-80 w-full object-cover" />
          ) : (
            <div className="flex h-80 items-center justify-center text-[var(--ink-secondary)]/40">
              <BookOpen strokeWidth={1.25} className="h-12 w-12" />
            </div>
          )}
        </div>

        <div className="flex flex-col md:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
              {book.category}
            </span>
            <span className="inline-flex items-center gap-2 border border-[var(--hairline-rule)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-primary)]">
              <span
                className={`h-1.5 w-1.5 ${
                  isAvailable ? 'bg-[var(--accent-olive)]' : 'bg-[var(--oxblood)]'
                }`}
              />
              {isAvailable
                ? `${book.availableCopies} of ${book.totalCopies} copies available`
                : 'Currently Unavailable'}
            </span>
            <span className="tabular-mono flex items-center gap-1.5 font-mono text-[11px] text-[var(--ink-secondary)]">
              <Star strokeWidth={1.25} className="h-3.5 w-3.5 fill-accent text-accent" />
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
            <div className="mt-3 flex flex-wrap gap-2">
              {book.era && (
                <span className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  Era: {book.era}
                </span>
              )}
              {book.region && (
                <span className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  Region: {book.region}
                </span>
              )}
              {book.literaryTradition && (
                <span className="border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
                  Tradition: {book.literaryTradition}
                </span>
              )}
            </div>
          )}

          <p className="mt-4 leading-relaxed text-[var(--ink-primary)]/90">
            {book.description || 'No description provided for this title.'}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
            <button
              onClick={handleRequestBorrow}
              disabled={!isAvailable || requestingBorrow}
              className="athena-btn-primary h-11 gap-2 px-5"
            >
              <BookCheck strokeWidth={1.25} className="h-4 w-4" />
              {requestingBorrow ? 'Submitting...' : 'Request Borrow'}
            </button>

            <button
              onClick={handleToggleReadingList}
              className={`h-11 gap-2 px-4 ${
                isSaved
                  ? 'swiss-btn-ghost border-[var(--accent-olive)] text-[var(--accent-olive)]'
                  : 'swiss-btn-ghost'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck strokeWidth={1.25} className="h-4 w-4" />
                  Saved in Reading List
                </>
              ) : (
                <>
                  <Bookmark strokeWidth={1.25} className="h-4 w-4" />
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
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            01 / READER ANNOTATION
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-normal leading-[1.12] tracking-[-0.015em] text-[var(--ink-primary)]">
            Write a Review
          </h2>
          <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
            <FormField label="Rating" helperText="Select 1 to 5 stars.">
              <div className="flex h-11 items-center justify-between border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3.5 transition-colors focus-within:border-[var(--ink-primary)]">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-0.5 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--ink-primary)]"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        strokeWidth={1.25}
                        className={`h-4 w-4 transition-colors ${
                          star <= rating
                            ? 'fill-accent text-accent'
                            : 'text-[var(--hairline-rule)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="tabular-mono text-xs text-[var(--ink-secondary)]">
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
              className="athena-btn-primary h-11 w-full"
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
            book.reviews.map((rev) => {
              const isOwner = user?.id === rev.userId;
              const canModerate = isOwner || user?.role === 'ADMIN';
              const isEditing = editingReviewId === rev.id;

              return (
                <div key={rev.id} className="athena-card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-[var(--ink-primary)]">{rev.user.name}</span>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, idx) => (
                          <Star
                            key={idx}
                            strokeWidth={1.25}
                            className={`h-3.5 w-3.5 ${
                              idx < (isEditing ? editRating : rev.rating)
                                ? 'fill-accent text-accent'
                                : 'text-[var(--hairline-rule)]'
                            }`}
                          />
                        ))}
                      </div>
                      {canModerate && !isEditing && (
                        <div className="flex items-center gap-1.5">
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => startEditReview(rev)}
                              className="swiss-btn-ghost h-7 w-7 p-0"
                              title="Edit Review"
                              aria-label="Edit review"
                            >
                              <Pencil strokeWidth={1.25} className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            className="swiss-btn-destructive h-7 w-7 p-0"
                            title="Delete Review"
                            aria-label="Delete review"
                          >
                            <Trash2 strokeWidth={1.25} className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="mt-4 space-y-3 border-t border-[var(--hairline-rule)] pt-4">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setEditRating(star)}
                            className="p-0.5"
                            aria-label={`Set rating to ${star} stars`}
                          >
                            <Star
                              strokeWidth={1.25}
                              className={`h-4 w-4 ${
                                star <= editRating
                                  ? 'fill-accent text-accent'
                                  : 'text-[var(--hairline-rule)]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <Textarea
                        rows={3}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingReviewId(null)}
                          className="swiss-btn-ghost h-8 px-3"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleSaveEditReview(rev.id)}
                          className="athena-btn-primary h-8 px-4"
                        >
                          {savingEdit ? 'Saving...' : 'Save Review'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]/90">
                        {rev.comment}
                      </p>
                      <p className="tabular-mono mt-2 font-mono text-[10px] text-[var(--ink-secondary)]">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
