import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, DoorOpen, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Book, Review } from '../../types';
import { MarginaliaNote, ReadingStatus, StudyFolio } from '../../types/classical';
import { useAuth } from '../../context/AuthContext';
import { FormField, Input, Textarea } from '../ui/FormControls';
import { FOCUS_RING } from '../landing/types';
import { LibrarianStudyDrawer } from './LibrarianStudyDrawer';
import { SpaceBookingConnectorModal } from './SpaceBookingConnectorModal';
import { CommonplaceReflectionCard } from './CommonplaceReflectionCard';

export type InspectorTab = 'EDITION' | 'MARGINALIA' | 'PROVENANCE';

interface EditionInspectorProps {
  bookId: string | null;
  commandOpen: boolean;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  focusMarginaliaSignal: number;
  isSaved: boolean;
  onToggleReadingList: (bookId: string) => Promise<void>;
  readingStatus: ReadingStatus;
  onStatusChange: (bookId: string, status: ReadingStatus) => void;
  readingProgress: string;
  onProgressChange: (bookId: string, progress: string) => void;
  marginalia: MarginaliaNote[];
  onAddMarginalia: (bookId: string, citation: string, note: string) => Promise<void> | void;
  onDeleteMarginalia: (bookId: string, noteId: string) => Promise<void> | void;
  folios: StudyFolio[];
  activeFolio?: { id: string; name: string } | null;
  onToggleBookFolio: (folioId: string, bookId: string) => Promise<void> | void;
  onCreateFolio: (name: string) => Promise<void> | void;
  isCloudSynced: boolean;
  onClose: () => void;
}

export const EditionInspector: React.FC<EditionInspectorProps> = ({
  bookId,
  commandOpen,
  activeTab,
  onTabChange,
  focusMarginaliaSignal,
  isSaved,
  onToggleReadingList,
  readingStatus,
  onStatusChange,
  readingProgress,
  onProgressChange,
  marginalia,
  onAddMarginalia,
  onDeleteMarginalia,
  folios,
  activeFolio = null,
  onToggleBookFolio,
  onCreateFolio,
  isCloudSynced,
  onClose,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState<(Book & { reviews?: Review[] }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [requestingBorrow, setRequestingBorrow] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [aiStudyOpen, setAiStudyOpen] = useState(false);
  const [spaceConnectorOpen, setSpaceConnectorOpen] = useState(false);

  // Marginalia quick-log state
  const [citation, setCitation] = useState('');
  const [reflection, setReflection] = useState('');
  const [quickFolioName, setQuickFolioName] = useState('');
  const citationInputRef = useRef<HTMLInputElement | null>(null);

  const loadBook = async (id: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/books/${id}`);
      setBook(res.data.book);
    } catch {
      toast.error('Failed to load edition details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!bookId) {
      setBook(null);
      return;
    }
    loadBook(bookId);
  }, [bookId]);

  useEffect(() => {
    if (activeTab === 'MARGINALIA' && focusMarginaliaSignal > 0) {
      window.setTimeout(() => citationInputRef.current?.focus(), 20);
    }
  }, [activeTab, focusMarginaliaSignal]);

  useEffect(() => {
    if (!bookId || commandOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bookId, commandOpen, onClose]);

  if (!bookId) return null;

  const triggerSavedFlash = () => {
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 800);
  };

  const handleRequestBorrow = async () => {
    if (!user || !book) {
      toast.error('Please sign in to request a loan');
      navigate('/login');
      return;
    }
    setRequestingBorrow(true);
    try {
      await api.post('/borrows', { bookId: book.id });
      toast.success('Borrow request submitted!');
      await loadBook(book.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to request borrow');
    } finally {
      setRequestingBorrow(false);
    }
  };

  const handleMarginaliaSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!book) return;
    if (!citation.trim() || !reflection.trim()) return;
    onAddMarginalia(book.id, citation.trim(), reflection.trim());
    setCitation('');
    setReflection('');
    triggerSavedFlash();
  };

  return (
    <aside
      aria-label="Edition Inspector"
      className="athena-drawer-enter fixed inset-0 z-40 flex flex-col border-l border-stone-300/80 bg-canvas lg:static lg:z-10 lg:w-[420px] lg:shrink-0 dark:border-obsidian-border dark:bg-obsidian"
    >
      {/* Inspector Header (48px) */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-stone-300/80 px-5 dark:border-obsidian-border">
        <div className="flex items-center gap-2.5">
          <span className="swiss-index">EDITION INSPECTOR</span>
          {savedFlash && (
            <span className="tabular-mono text-[10px] font-medium text-[#2F5D46] dark:text-[#6BAF8D]">
              SAVED
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {book && (
            <Link
              to={`/books/${book.id}`}
              className="swiss-index inline-flex items-center gap-1 text-accent hover:text-ink dark:text-accent-dark dark:hover:text-[#F2EFE9]"
            >
              <span>Full Folio</span>
              <ArrowUpRight strokeWidth={1.25} className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="flex h-7 w-7 items-center justify-center border border-stone-300/80 text-ink-muted transition-colors hover:border-ink hover:text-ink dark:border-obsidian-border dark:text-[#9A958C] dark:hover:border-[#F2EFE9] dark:hover:text-[#F2EFE9]"
          >
            <X strokeWidth={1.25} className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Three Clean Text-Only Tabs */}
      <div
        role="tablist"
        aria-label="Edition Inspector sections"
        className="flex shrink-0 gap-6 border-b border-stone-300/80 px-5 dark:border-obsidian-border"
      >
        {(['EDITION', 'MARGINALIA', 'PROVENANCE'] as InspectorTab[]).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => onTabChange(tab)}
              className={`swiss-index py-3 transition-colors duration-150 ${
                active
                  ? 'border-b-2 border-accent text-ink dark:border-accent-dark dark:text-[#F2EFE9]'
                  : 'border-b-2 border-transparent text-ink-muted hover:text-ink dark:text-[#9A958C] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {tab}
              {tab === 'MARGINALIA' && marginalia.length > 0 ? ` (${marginalia.length})` : ''}
            </button>
          );
        })}
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading || !book ? (
          <div className="space-y-4">
            <div className="aspect-[3/4] w-40 animate-pulse border border-stone-300/80 bg-surface dark:border-obsidian-border dark:bg-obsidian-surface" />
            <div className="h-7 w-3/4 animate-pulse bg-surface dark:bg-obsidian-surface" />
            <div className="h-4 w-1/2 animate-pulse bg-surface dark:bg-obsidian-surface" />
          </div>
        ) : activeTab === 'EDITION' ? (
          <div className="space-y-6">
            {/* Cover Plate + Core Metadata */}
            <div className="flex gap-5">
              <div className="aspect-[3/4] w-28 shrink-0 overflow-hidden border border-stone-300/80 bg-surface dark:border-obsidian-border dark:bg-obsidian-surface">
                {book.imageUrl ? (
                  <img
                    src={book.imageUrl}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <span className="swiss-index">NO PLATE</span>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="swiss-index truncate">
                  {book.callNumber ? `${book.callNumber} · ${book.category}` : book.category}
                </p>
                <h2 className="font-serif text-2xl font-normal leading-[1.12] tracking-[-0.02em] text-ink dark:text-[#F2EFE9]">
                  {book.title}
                </h2>
                {book.originalTitle && (
                  <p className="font-serif text-base italic text-accent dark:text-accent-dark">
                    {book.originalTitle}
                  </p>
                )}
                <p className="text-sm text-ink-muted dark:text-[#9A958C]">
                  by {book.author}
                  {book.century ? ` (${book.century})` : ''}
                </p>
              </div>
            </div>

            {/* Inline Frictionless Reading Status Selector */}
            <div className="flex items-center justify-between border border-stone-300/80 bg-surface/35 px-3.5 py-2.5 dark:border-obsidian-border dark:bg-obsidian-surface/60">
              <span className="swiss-index">READING STATUS</span>
              <select
                aria-label="Reading status"
                value={readingStatus}
                onChange={(e) => {
                  onStatusChange(book.id, e.target.value as ReadingStatus);
                  triggerSavedFlash();
                }}
                className="tabular-mono bg-transparent text-xs font-medium text-ink focus:outline-none dark:text-[#F2EFE9]"
              >
                <option value="On Desk">On Desk</option>
                <option value="Shelved">Shelved</option>
                <option value="Completed">Completed</option>
                <option value="Reference">Reference</option>
              </select>
            </div>

            {/* 1px Spec Grid */}
            <dl className="grid grid-cols-2 divide-x divide-y divide-stone-300/80 border border-stone-300/80 text-xs dark:divide-obsidian-border dark:border-obsidian-border">
              <div className="p-3">
                <dt className="swiss-index">AVAILABILITY</dt>
                <dd
                  className={`tabular-mono mt-1 font-medium ${
                    book.availableCopies > 0
                      ? 'text-[#2F5D46] dark:text-[#6BAF8D]'
                      : 'text-[#8C3B32] dark:text-[#D97C72]'
                  }`}
                >
                  {book.availableCopies > 0
                    ? `${book.availableCopies} / ${book.totalCopies} ON SHELF`
                    : 'REFERENCE ONLY'}
                </dd>
              </div>
              <div className="p-3">
                <dt className="swiss-index">ERA</dt>
                <dd className="mt-1 text-ink dark:text-[#F2EFE9]">{book.era || '—'}</dd>
              </div>
              <div className="p-3">
                <dt className="swiss-index">TRANSLATOR</dt>
                <dd className="mt-1 text-ink dark:text-[#F2EFE9]">{book.translator || '—'}</dd>
              </div>
              <div className="p-3">
                <dt className="swiss-index">PUBLISHER</dt>
                <dd className="mt-1 truncate text-ink dark:text-[#F2EFE9]">
                  {book.publisher
                    ? `${book.publisher}${book.publicationYear ? ` (${book.publicationYear})` : ''}`
                    : book.literaryTradition || '—'}
                </dd>
              </div>
            </dl>

            <p className="text-sm leading-[1.65] text-ink-muted dark:text-[#9A958C]">
              {book.description || 'No archival synopsis recorded for this edition.'}
            </p>

            {/* Circulation & Reading List Actions (typographic, zero icon bloat) */}
            <div className="grid grid-cols-2 gap-2.5 border-t border-stone-300/80 pt-4 dark:border-obsidian-border">
              <button
                type="button"
                onClick={handleRequestBorrow}
                disabled={book.availableCopies <= 0 || requestingBorrow}
                className={`inline-flex h-10 items-center justify-center border border-ink bg-ink px-3 text-xs font-medium text-canvas transition-colors duration-150 hover:bg-canvas hover:text-ink disabled:opacity-45 dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-obsidian dark:hover:bg-obsidian dark:hover:text-[#F2EFE9] ${FOCUS_RING}`}
              >
                {requestingBorrow ? 'Submitting...' : 'Request Borrow'}
              </button>

              <button
                type="button"
                onClick={() => onToggleReadingList(book.id)}
                className={`inline-flex h-10 items-center justify-center border px-3 text-xs font-medium transition-colors duration-150 ${FOCUS_RING} ${
                  isSaved
                    ? 'border-accent bg-accent/10 text-accent dark:border-accent-dark dark:text-accent-dark'
                    : 'border-stone-300/80 text-ink hover:border-ink dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9]'
                }`}
              >
                {isSaved ? 'Saved in List' : 'Save to List'}
              </button>

              <button
                type="button"
                onClick={() => setAiStudyOpen(true)}
                className={`inline-flex h-10 items-center justify-center gap-1.5 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--accent-olive)] transition-colors hover:bg-[var(--accent-olive)] hover:text-[var(--canvas-primary)] ${FOCUS_RING}`}
              >
                <Sparkles strokeWidth={1.5} className="h-3.5 w-3.5" />
                AI Study
              </button>

              <button
                type="button"
                onClick={() => setSpaceConnectorOpen(true)}
                className={`inline-flex h-10 items-center justify-center gap-1.5 border border-stone-300/80 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:border-ink dark:border-obsidian-border dark:text-[#F2EFE9] dark:hover:border-[#F2EFE9] ${FOCUS_RING}`}
              >
                <DoorOpen strokeWidth={1.5} className="h-3.5 w-3.5" />
                Space / Group
              </button>
            </div>

            {/* Personal Reading Folios Assignment */}
            <div className="space-y-2.5 border-t border-stone-300/80 pt-4 dark:border-obsidian-border">
              <div className="flex items-center justify-between">
                <span className="swiss-index">PERSONAL FOLIOS</span>
                <span className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
                  {folios.filter((f) => f.bookIds.includes(book.id)).length} ASSIGNED
                </span>
              </div>

              {folios.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {folios.map((folio) => {
                    const assigned = folio.bookIds.includes(book.id);
                    return (
                      <button
                        key={folio.id}
                        type="button"
                        onClick={() => {
                          onToggleBookFolio(folio.id, book.id);
                          triggerSavedFlash();
                        }}
                        className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] transition-colors ${FOCUS_RING} ${
                          assigned
                            ? 'border-accent bg-accent/10 font-medium text-accent dark:border-accent-dark dark:text-accent-dark'
                            : 'border-stone-300/80 text-ink-muted hover:border-ink hover:text-ink dark:border-obsidian-border dark:text-[#9A958C] dark:hover:border-[#F2EFE9] dark:hover:text-[#F2EFE9]'
                        }`}
                      >
                        <span className="tabular-mono">{assigned ? '✓' : '+'}</span>
                        <span>{folio.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!quickFolioName.trim()) return;
                    await onCreateFolio(quickFolioName.trim());
                    setQuickFolioName('');
                    triggerSavedFlash();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={quickFolioName}
                    onChange={(e) => setQuickFolioName(e.target.value)}
                    placeholder="Create first folio (e.g. Stoicism)"
                    maxLength={80}
                    className="min-w-0 flex-1 border border-stone-300/80 bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent dark:border-obsidian-border dark:bg-obsidian dark:text-[#F2EFE9] dark:focus:border-accent-dark"
                  />
                  <button
                    type="submit"
                    disabled={!quickFolioName.trim()}
                    className="swiss-btn-ghost h-8 px-3 text-[11px]"
                  >
                    + Add
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : activeTab === 'MARGINALIA' ? (
          <div className="space-y-6">
            {/* Cloud Sync Telemetry Bar */}
            <div className="flex items-center justify-between border border-stone-300/80 px-3 py-2 dark:border-obsidian-border">
              {isCloudSynced ? (
                <>
                  <span className="tabular-mono inline-flex items-center gap-1.5 text-[10px] text-[#2F5D46] dark:text-[#6BAF8D]">
                    <span className="inline-block h-1.5 w-1.5 bg-[#2F5D46] dark:bg-[#6BAF8D]" />
                    SYNCED TO ARCHIVE
                  </span>
                  <span className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
                    POSTGRESQL
                  </span>
                </>
              ) : (
                <>
                  <span className="tabular-mono inline-flex items-center gap-1.5 text-[10px] text-ink-muted dark:text-[#9A958C]">
                    <span className="inline-block h-1.5 w-1.5 border border-ink-muted dark:border-[#9A958C]" />
                    LOCAL PREVIEW
                  </span>
                  <Link
                    to="/login"
                    className="swiss-index text-[10px] text-accent hover:text-ink dark:text-accent-dark dark:hover:text-[#F2EFE9]"
                  >
                    SIGN IN TO SYNC →
                  </Link>
                </>
              )}
            </div>

            {/* Passage-Anchored Quick-Log Form */}
            <form
              onSubmit={handleMarginaliaSubmit}
              className="space-y-3 border border-stone-300/80 bg-surface/35 p-4 dark:border-obsidian-border dark:bg-obsidian-surface/60"
            >
              <div className="flex items-center justify-between">
                <span className="swiss-index">LOG PASSAGE MARGINALIA</span>
                <span className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
                  ⌘+ENTER SAVE
                </span>
              </div>

              <FormField label="Citation Anchor" htmlFor="marginaliaCitation">
                <Input
                  ref={citationInputRef}
                  id="marginaliaCitation"
                  value={citation}
                  onChange={(e) => setCitation(e.target.value)}
                  placeholder="e.g. Bk. III.14 or Stephanus 514a"
                />
              </FormField>

              <FormField label="Reflection" htmlFor="marginaliaReflection">
                <Textarea
                  id="marginaliaReflection"
                  rows={3}
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleMarginaliaSubmit();
                    }
                  }}
                  placeholder="Concise philological or critical reflection..."
                />
              </FormField>

              <button
                type="submit"
                disabled={!citation.trim() || !reflection.trim()}
                className="athena-btn-primary h-9 w-full text-xs"
              >
                Record Footnote
              </button>
            </form>

            {/* Typographic Footnote List */}
            {marginalia.length === 0 ? (
              <div className="border border-stone-300/80 p-6 text-center dark:border-obsidian-border">
                <p className="swiss-index">
                  NO MARGINALIA RECORDED — PRESS ⌘E TO ANNOTATE
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-stone-300/80 border-y border-stone-300/80 dark:divide-obsidian-border dark:border-obsidian-border">
                {marginalia.map((item, idx) => (
                  <li key={item.id} className="grid grid-cols-[88px_1fr] gap-3 py-3.5 text-xs">
                    <span className="tabular-mono font-medium text-accent dark:text-accent-dark">
                      [{idx + 1}] {item.citation}
                    </span>
                    <div className="space-y-1">
                      <p className="max-w-[52ch] leading-relaxed text-ink dark:text-[#F2EFE9]">
                        {item.note}
                      </p>
                      <div className="flex items-center justify-between pt-0.5">
                        <p className="tabular-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
                          {item.createdAt}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMarginalia(book.id, item.id);
                            triggerSavedFlash();
                          }}
                          className="swiss-index text-[10px] text-ink-muted underline-offset-2 hover:text-[#8C3B32] hover:underline dark:text-[#9A958C] dark:hover:text-[#D97C72]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {/* Collision #1: Living Commonplace Reflection & Curator's Deep-Dive Unlock */}
            <CommonplaceReflectionCard
              book={book}
              marginalia={marginalia}
              onOpenAiStudy={() => setAiStudyOpen(true)}
            />
          </div>
        ) : (
          /* PROVENANCE TAB */
          <div className="space-y-6">
            <dl className="divide-y divide-stone-300/80 border border-stone-300/80 text-xs dark:divide-obsidian-border dark:border-obsidian-border">
              <div className="p-3.5">
                <dt className="swiss-index">PHYSICAL SHELF MARK</dt>
                <dd className="mt-1 text-sm text-ink dark:text-[#F2EFE9]">
                  {book.provenanceNote || 'Main Archival Stack'}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="swiss-index">ISBN-13 / CALL NUMBER</dt>
                <dd className="tabular-mono mt-1 text-sm text-ink dark:text-[#F2EFE9]">
                  {book.isbn} {book.callNumber ? `· ${book.callNumber}` : ''}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="swiss-index">FORMAT &amp; BILINGUAL TEXT</dt>
                <dd className="mt-1 text-sm text-ink dark:text-[#F2EFE9]">
                  {book.format || 'Standard Edition'} ·{' '}
                  {book.bilingualFacingText ? 'Facing Original Text' : 'Monolingual'}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="swiss-index">READING PROGRESS (BOOK / LINE)</dt>
                <dd className="mt-2">
                  <Input
                    aria-label="Reading progress"
                    value={readingProgress}
                    onChange={(e) => {
                      onProgressChange(book.id, e.target.value);
                      triggerSavedFlash();
                    }}
                    placeholder="e.g. Book IV, §12"
                  />
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="swiss-index">THEMATIC FOLIOS</dt>
                <dd className="mt-1.5 text-ink-muted dark:text-[#9A958C]">
                  {book.folios && book.folios.length > 0
                    ? book.folios.join(' · ')
                    : book.literaryTradition || book.category}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>

      <LibrarianStudyDrawer
        open={aiStudyOpen}
        onClose={() => setAiStudyOpen(false)}
        book={book}
        activeFolio={activeFolio}
      />

      <SpaceBookingConnectorModal
        open={spaceConnectorOpen}
        onClose={() => setSpaceConnectorOpen(false)}
        book={book}
        activeFolio={activeFolio}
      />
    </aside>
  );
};
