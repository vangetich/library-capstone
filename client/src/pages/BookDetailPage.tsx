import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  BookCheck,
  Clock,
  DoorOpen,
  Star,
  BookOpen,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { BookCover } from '../components/ui/BookCover';
import { LibrarianStudyDrawer } from '../components/study/LibrarianStudyDrawer';
import { SpaceBookingConnectorModal } from '../components/study/SpaceBookingConnectorModal';
import { Book, Review } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormField, Textarea } from '../components/ui/FormControls';

export const BookDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState<(Book & { reviews?: Review[] }) | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiStudyOpen, setAiStudyOpen] = useState(false);
  const [spaceConnectorOpen, setSpaceConnectorOpen] = useState(false);
  const [requestingBorrow, setRequestingBorrow] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [percentComplete, setPercentComplete] = useState<number>(0);
  const [currentPageInput, setCurrentPageInput] = useState<string>('');
  const [totalPagesInput, setTotalPagesInput] = useState<string>('');
  const [savingProgress, setSavingProgress] = useState(false);

  const [waitlistStatus, setWaitlistStatus] = useState<{
    queueLength: number;
    userEntry: { id: string; position: number; status: string; notifiedAt: string | null } | null;
  } | null>(null);
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [relatedBooks, setRelatedBooks] = useState<
    Array<{
      bookId: string;
      score: number;
      reason: string;
      book: Book;
    }>
  >([]);
  const [availabilityPrediction, setAvailabilityPrediction] = useState<{
    availableNow: boolean;
    activeLoansCount: number;
    waitlistCount: number;
    userPosition: number | null;
    avgLoanDays: number;
    estimatedWaitDays: number;
    estimatedAvailableDate: string;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    basis: string;
  } | null>(null);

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
    if (id) {
      api
        .get(`/recommendations/book/${id}?limit=4`)
        .then((res) => setRelatedBooks(res.data.recommendations || []))
        .catch(() => {});

      api
        .get(`/books/${id}/availability`)
        .then((res) => setAvailabilityPrediction(res.data.prediction || null))
        .catch(() => {});
    }
    if (user && id) {
      api
        .get('/reading-list')
        .then((res) => {
          setIsSaved(res.data.items.some((item: any) => item.bookId === id));
        })
        .catch(() => {});

      api
        .get(`/waitlist/book/${id}`)
        .then((res) => setWaitlistStatus(res.data))
        .catch(() => {});

      api
        .get('/scholar/dashboard')
        .then((res) => {
          const active = (res.data.currentReading || []).find((item: any) => item.bookId === id);
          if (active) {
            setPercentComplete(active.percentComplete || 0);
            setCurrentPageInput(active.currentPage ? String(active.currentPage) : '');
            setTotalPagesInput(active.totalPages ? String(active.totalPages) : '');
            return;
          }
          const done = (res.data.completedBooks || []).find((item: any) => item.bookId === id);
          if (done) {
            setPercentComplete(100);
          }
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

  const handleEnrichBook = async () => {
    if (!book || !isAdmin) return;
    setEnriching(true);
    try {
      const res = await api.post(`/admin/books/${book.id}/enrich`, { overwrite: false });
      const fields: string[] = res.data.enrichedFields || [];
      if (fields.length > 0) {
        toast.success(`Enriched ${fields.join(', ')} (${res.data.source})`);
        await fetchBook();
      } else {
        toast.success('All bibliographic metadata already complete');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Enrichment lookup failed');
    } finally {
      setEnriching(false);
    }
  };

  const handleSaveProgress = async (payload: {
    currentPage?: number;
    totalPages?: number;
    percentComplete?: number;
  }) => {
    if (!book || !user) return;
    setSavingProgress(true);
    try {
      const res = await api.put(`/scholar/progress/${book.id}`, payload);
      const st = res.data.state;
      setPercentComplete(st.percentComplete ?? 0);
      setCurrentPageInput(st.currentPage ? String(st.currentPage) : '');
      setTotalPagesInput(st.totalPages ? String(st.totalPages) : '');
      if (res.data.xpAwarded > 0) {
        toast.success(`Volume completed · +${res.data.xpAwarded} XP!`);
      } else {
        toast.success(`Progress updated (${st.percentComplete}%)`);
      }
      if (Array.isArray(res.data.newlyUnlockedBadges)) {
        for (const badge of res.data.newlyUnlockedBadges) {
          toast.success(`Badge unlocked: ${badge.name}`);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update reading progress');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleJoinWaitlist = async () => {
    if (!user || !book) {
      toast.error('Please sign in to join the waitlist');
      navigate('/login');
      return;
    }
    setWaitlistBusy(true);
    try {
      const res = await api.post('/waitlist', { bookId: book.id });
      toast.success(`Added to waitlist · Position #${res.data.position} (+10 XP)`);
      const statusRes = await api.get(`/waitlist/book/${book.id}`);
      setWaitlistStatus(statusRes.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to join waitlist');
    } finally {
      setWaitlistBusy(false);
    }
  };

  const handleLeaveWaitlist = async () => {
    if (!user || !book) return;
    setWaitlistBusy(true);
    try {
      await api.delete(`/waitlist/${book.id}`);
      toast.success('Removed from waitlist');
      const statusRes = await api.get(`/waitlist/book/${book.id}`);
      setWaitlistStatus(statusRes.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to leave waitlist');
    } finally {
      setWaitlistBusy(false);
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

  const bibliographicSpecs = [
    { label: 'ISBN-13', value: book.isbn, mono: true },
    book.callNumber ? { label: 'CALL NUMBER', value: book.callNumber, mono: true } : null,
    book.publisher ? { label: 'PUBLISHER', value: book.publisher, mono: false } : null,
    book.publicationYear
      ? { label: 'EDITION YEAR', value: String(book.publicationYear), mono: true }
      : null,
    book.translator ? { label: 'TRANSLATOR', value: book.translator, mono: false } : null,
    book.format || book.bilingualFacingText
      ? {
          label: 'FORMAT',
          value: [
            book.format || 'Archival Edition',
            book.bilingualFacingText ? 'Bilingual Facing Text' : null,
          ]
            .filter(Boolean)
            .join(' · '),
          mono: false,
        }
      : null,
    book.provenanceNote
      ? { label: 'PROVENANCE / SHELF', value: book.provenanceNote, mono: false }
      : null,
  ].filter(Boolean) as Array<{ label: string; value: string; mono: boolean }>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/catalog"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft strokeWidth={1.25} className="h-3.5 w-3.5" />
          Back to Catalog
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={handleEnrichBook}
              disabled={enriching}
              className="swiss-btn-ghost h-8 gap-1.5 px-3 text-[11px]"
            >
              <Sparkles strokeWidth={1.25} className="h-3.5 w-3.5" />
              {enriching ? 'Enriching...' : 'Enrich Metadata'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setAiStudyOpen(true)}
            className="swiss-btn-ghost min-h-[36px] gap-1.5 border-[var(--accent-olive)] px-3 text-[11px] text-[var(--accent-olive)]"
          >
            <Sparkles strokeWidth={1.5} className="h-3.5 w-3.5" />
            AI Study
          </button>
          <button
            type="button"
            onClick={() => setSpaceConnectorOpen(true)}
            className="swiss-btn-ghost min-h-[36px] gap-1.5 px-3 text-[11px]"
          >
            <DoorOpen strokeWidth={1.5} className="h-3.5 w-3.5" />
            Book Space / Group
          </button>
          <Link
            to={`/app?work=${book.id}`}
            className="swiss-btn-ghost min-h-[36px] gap-1.5 px-3 text-[11px]"
          >
            <span>Open in Study Desk</span>
            <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Main Book Card */}
      <div className="athena-card grid grid-cols-1 gap-8 p-6 md:grid-cols-3 md:p-8">
        <div className="h-80 overflow-hidden border border-[var(--hairline-rule)] bg-surface/40">
          <BookCover
            src={book.imageUrl}
            alt={book.title}
            category={book.category}
            iconSize="lg"
          />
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
          {book.originalTitle && (
            <p className="mt-0.5 font-serif text-lg italic text-accent dark:text-accent-dark">
              {book.originalTitle}
            </p>
          )}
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

          {/* Bibliographic Specification Ledger */}
          {bibliographicSpecs.length > 0 && (
            <dl className="mt-5 grid grid-cols-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] sm:grid-cols-3">
              {bibliographicSpecs.map((spec) => (
                <div
                  key={spec.label}
                  className="border-b border-r border-[var(--hairline-rule)] p-3 last:border-r-0"
                >
                  <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                    {spec.label}
                  </dt>
                  <dd
                    className={`mt-1 text-xs text-[var(--ink-primary)] ${
                      spec.mono ? 'tabular-mono font-mono' : ''
                    }`}
                  >
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
            {isAvailable ? (
              <button
                onClick={handleRequestBorrow}
                disabled={requestingBorrow}
                className="athena-btn-primary h-11 gap-2 px-5"
              >
                <BookCheck strokeWidth={1.25} className="h-4 w-4" />
                {requestingBorrow
                  ? 'Submitting...'
                  : waitlistStatus?.userEntry?.status === 'NOTIFIED'
                  ? 'Claim Available Copy'
                  : 'Request Borrow'}
              </button>
            ) : waitlistStatus?.userEntry ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="tabular-mono inline-flex h-11 items-center gap-2 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-4 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--accent-olive)]">
                  <Clock strokeWidth={1.25} className="h-4 w-4" />
                  WAITLIST · POSITION #{waitlistStatus.userEntry.position}
                </span>
                <button
                  type="button"
                  onClick={handleLeaveWaitlist}
                  disabled={waitlistBusy}
                  className="swiss-btn-destructive h-11 px-4 text-xs"
                >
                  {waitlistBusy ? 'Leaving...' : 'Leave Queue'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleJoinWaitlist}
                disabled={waitlistBusy}
                className="athena-btn-primary h-11 gap-2 px-5"
              >
                <Clock strokeWidth={1.25} className="h-4 w-4" />
                {waitlistBusy
                  ? 'Joining Queue...'
                  : `Join Waitlist (+10 XP)${
                      waitlistStatus && waitlistStatus.queueLength > 0
                        ? ` · ${waitlistStatus.queueLength} waiting`
                        : ''
                    }`}
              </button>
            )}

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

          {/* Smart Availability & Return Forecast */}
          {availabilityPrediction && !availabilityPrediction.availableNow && (
            <div className="mt-4 border border-[var(--hairline-rule)] border-l-2 border-l-[var(--accent-olive)] bg-[var(--canvas-secondary)] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                  AVAILABILITY PREDICTION · EST. READY IN{' '}
                  <span className="tabular-mono text-[var(--accent-olive)]">
                    {availabilityPrediction.estimatedWaitDays} DAYS
                  </span>
                </span>
                <span className="tabular-mono font-mono text-[10px] text-[var(--ink-secondary)]">
                  EST.{' '}
                  {new Date(availabilityPrediction.estimatedAvailableDate).toLocaleDateString()} ·{' '}
                  {availabilityPrediction.confidence} CONFIDENCE
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                {availabilityPrediction.basis}
              </p>
            </div>
          )}

          {/* Personal Reading Progress Strip (Authenticated) */}
          {user && (
            <div className="mt-5 border-t border-[var(--hairline-rule)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                  PERSONAL READING PROGRESS
                </span>
                <span className="tabular-mono font-mono text-[11px] font-medium text-[var(--accent-olive)]">
                  {percentComplete}% COMPLETE
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full border border-[var(--hairline-rule)] bg-surface/40">
                <div
                  className="h-full bg-[var(--accent-olive)] transition-all duration-300"
                  style={{ width: `${percentComplete}%` }}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const cp = Number(currentPageInput);
                    const tp = Number(totalPagesInput);
                    if (Number.isNaN(cp) || cp < 0) return;
                    handleSaveProgress({
                      currentPage: cp,
                      ...(tp > 0 ? { totalPages: tp } : {}),
                    });
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="number"
                    min={0}
                    value={currentPageInput}
                    onChange={(e) => setCurrentPageInput(e.target.value)}
                    placeholder="Page"
                    aria-label="Current page"
                    className="tabular-mono h-8 w-20 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                  />
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)]">/</span>
                  <input
                    type="number"
                    min={1}
                    value={totalPagesInput}
                    onChange={(e) => setTotalPagesInput(e.target.value)}
                    placeholder="Total"
                    aria-label="Total pages"
                    className="tabular-mono h-8 w-20 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-2 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={savingProgress}
                    className="swiss-btn-ghost h-8 px-2.5 text-[10px]"
                  >
                    Log Pages
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={savingProgress}
                      onClick={() => handleSaveProgress({ percentComplete: pct })}
                      className={`tabular-mono h-8 border px-2 font-mono text-[10px] transition-colors ${
                        percentComplete === pct
                          ? 'border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 text-[var(--accent-olive)]'
                          : 'border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {pct === 100 ? '100% (+100 XP)' : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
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

      {/* Companion / Recommended Volumes */}
      {relatedBooks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between border-b border-[var(--hairline-rule)] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                03 / RELATED HOLDINGS
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink-primary)]">
                Readers Also Explored
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] sm:grid-cols-2 lg:grid-cols-4">
            {relatedBooks.map((rec) => (
              <Link
                key={rec.bookId}
                to={`/books/${rec.book.id}`}
                className="group flex flex-col justify-between border-b border-r border-[var(--hairline-rule)] p-5 transition-colors hover:bg-surface/40"
              >
                <div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                    {rec.reason}
                  </span>
                  <h3 className="mt-2 line-clamp-2 font-serif text-xl font-normal leading-snug text-[var(--ink-primary)] group-hover:underline">
                    {rec.book.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">{rec.book.author}</p>
                </div>
                <div className="tabular-mono mt-4 flex items-center justify-between border-t border-[var(--hairline-rule)] pt-3 font-mono text-[10px] text-[var(--ink-secondary)]">
                  <span>{rec.book.category}</span>
                  <span>
                    {rec.book.availableCopies > 0
                      ? `${rec.book.availableCopies} ON SHELF`
                      : 'WAITLIST'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <LibrarianStudyDrawer
        open={aiStudyOpen}
        onClose={() => setAiStudyOpen(false)}
        book={book}
      />

      <SpaceBookingConnectorModal
        open={spaceConnectorOpen}
        onClose={() => setSpaceConnectorOpen(false)}
        book={book}
      />
    </div>
  );
};
