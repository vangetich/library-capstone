import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  FolderPlus,
  Sparkles,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

export interface BridgeBookRef {
  id: string;
  title: string;
  author: string;
  category: string;
  callNumber: string | null;
  era: string | null;
  region: string | null;
  availableCopies: number;
  totalCopies: number;
}

export interface UnstickingCompanionBridge {
  bridgeType: 'UNSTICKING_COMPANION';
  pausedBook: {
    id: string;
    title: string;
    author: string;
    category: string;
    callNumber: string | null;
    percentComplete: number;
    currentPage: number;
    totalPages: number;
    readingProgress: string;
  };
  daysPaused: number;
  lastCitation: string | null;
  companionBook: BridgeBookRef | null;
  warmupPrompts: string[];
  librarianAiSeedPrompt: string;
  cadenceNote: string;
}

export interface UnwrittenSyllabusBridge {
  bridgeType: 'UNWRITTEN_SYLLABUS';
  motifLabel: string;
  clusterNoteCount: number;
  distinctBooksAnnotated: number;
  proposedFolioName: string;
  proposedDescription: string;
  weeks: Array<{
    week: 1 | 2 | 3;
    role: 'ANCHOR_1' | 'ANCHOR_2' | 'KEYSTONE_BRIDGE';
    roleLabel: string;
    book: BridgeBookRef;
    weeklyPrompt: string;
    sampleCitation: string | null;
  }>;
  alreadySavedAsFolio: boolean;
  cadenceNote: string;
}

export interface AfterwordLabBridge {
  bridgeType: 'AFTERWORD_LAB';
  completedBook: {
    id: string;
    title: string;
    author: string;
    category: string;
    callNumber: string | null;
    era: string | null;
    region: string | null;
    completedAt: string;
  };
  hoursSinceCompletion: number;
  inIdealSettlingWindow: boolean;
  savedNotesCount: number;
  contrastingBook: BridgeBookRef | null;
  synthesisExercise: {
    durationLabel: string;
    thesisPrompt: string;
    debateSeedPrompt: string;
  };
  cadenceNote: string;
}

export interface RecommendationBridgesData {
  evaluatedAt: string;
  maxSlotsPerSurface: 1;
  unstickingCompanion: UnstickingCompanionBridge | null;
  unwrittenSyllabus: UnwrittenSyllabusBridge | null;
  afterwordLab: AfterwordLabBridge | null;
}

interface UnstickingCompanionInlineRowProps {
  bridge: UnstickingCompanionBridge;
  onDismiss: () => void;
  onOpenWarmupDrawer?: (bridge: UnstickingCompanionBridge) => void;
}

export const UnstickingCompanionInlineRow: React.FC<UnstickingCompanionInlineRowProps> = ({
  bridge,
  onDismiss,
  onOpenWarmupDrawer,
}) => {
  const [showPrompts, setShowPrompts] = useState(false);

  return (
    <div className="border-t border-dashed border-[var(--accent-ochre)]/45 bg-[var(--canvas-secondary)]/55 px-5 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-ochre)]">
            <Compass strokeWidth={1.4} className="h-3.5 w-3.5" />
            THE UNSTICKING COMPANION · PAUSED {bridge.daysPaused}D AT{' '}
            {bridge.pausedBook.percentComplete}%
          </p>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            No rush — ease back in with a 3-question chapter warm-up
            {bridge.companionBook ? (
              <>
                {' '}
                or pair a concise companion volume:{' '}
                <Link
                  to={`/books/${bridge.companionBook.id}`}
                  className="font-medium text-[var(--ink-primary)] underline underline-offset-2 hover:text-[var(--accent-olive)]"
                >
                  {bridge.companionBook.title}
                </Link>{' '}
                <span className="font-mono text-[10px]">({bridge.companionBook.author})</span>.
              </>
            ) : (
              '.'
            )}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPrompts((prev) => !prev)}
            className="swiss-btn-ghost h-8 gap-1 px-2.5 text-[10px]"
          >
            <span>3-Question Warm-Up</span>
            {showPrompts ? (
              <ChevronUp strokeWidth={1.5} className="h-3 w-3" />
            ) : (
              <ChevronDown strokeWidth={1.5} className="h-3 w-3" />
            )}
          </button>

          {onOpenWarmupDrawer ? (
            <button
              type="button"
              onClick={() => onOpenWarmupDrawer(bridge)}
              className="inline-flex h-8 items-center gap-1 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-olive)] transition-colors hover:bg-[var(--accent-olive)] hover:text-[var(--canvas-primary)]"
            >
              <Sparkles strokeWidth={1.5} className="h-3 w-3" />
              AI Warm-Up
            </button>
          ) : (
            <Link
              to="/assistant"
              className="inline-flex h-8 items-center gap-1 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-olive)] hover:bg-[var(--accent-olive)] hover:text-[var(--canvas-primary)]"
            >
              <Sparkles strokeWidth={1.5} className="h-3 w-3" />
              AI Warm-Up
            </Link>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss unsticking companion suggestion"
            className="flex h-8 w-8 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
          >
            <X strokeWidth={1.5} className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showPrompts && (
        <ol className="mt-3 space-y-1.5 border-t border-[var(--hairline-rule)] pt-2.5 text-xs text-[var(--ink-primary)]">
          {bridge.warmupPrompts.map((q, idx) => (
            <li
              key={idx}
              className="border-l-2 border-[var(--accent-ochre)]/60 pl-2.5 leading-relaxed"
            >
              <span className="font-mono text-[10px] text-[var(--ink-secondary)]">0{idx + 1}. </span>
              {q}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

interface UnwrittenSyllabusCardProps {
  bridge: UnwrittenSyllabusBridge;
  onDismiss: () => void;
  onFolioSaved?: () => void;
}

export const UnwrittenSyllabusCard: React.FC<UnwrittenSyllabusCardProps> = ({
  bridge,
  onDismiss,
  onFolioSaved,
}) => {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(bridge.alreadySavedAsFolio);

  const handleSaveMiniCourse = async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      const created = await api.post('/study/folios', {
        name: bridge.proposedFolioName,
        description: bridge.proposedDescription,
      });
      const folioId: string | undefined = created.data?.folio?.id;
      if (folioId) {
        await Promise.all(
          bridge.weeks.map((w) =>
            api.post(`/study/folios/${folioId}/books`, { bookId: w.book.id }).catch(() => null)
          )
        );
      }
      setSaved(true);
      toast.success(`Saved "${bridge.proposedFolioName}" to your Personal Folios`);
      onFolioSaved?.();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Unable to save mini-course folio');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article
      className="border border-[var(--accent-olive)]/45 bg-[var(--canvas-secondary)]/35 p-5"
      aria-label="Your Unwritten Syllabus Recommendation Bridge"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline-rule)] pb-3.5">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-olive)]">
            <BookOpen strokeWidth={1.4} className="h-3.5 w-3.5" />
            RECOMMENDATION BRIDGE · YOUR UNWRITTEN SYLLABUS
          </p>
          <h3 className="mt-1 font-serif text-xl font-normal text-[var(--ink-primary)]">
            {bridge.proposedFolioName}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Detected {bridge.clusterNoteCount} marginalia notes across{' '}
            {bridge.distinctBooksAnnotated} volumes in{' '}
            <strong className="font-medium text-[var(--ink-primary)]">{bridge.motifLabel}</strong>{' '}
            — paired with 1 bridging keystone work from the catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss unwritten syllabus for this week"
          className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
        >
          <X strokeWidth={1.5} className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 3-Week Mini-Course Sequence */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {bridge.weeks.map((w) => (
          <div
            key={w.week}
            className={`flex flex-col justify-between border p-3.5 ${
              w.role === 'KEYSTONE_BRIDGE'
                ? 'border-[var(--accent-olive)]/55 bg-[var(--canvas-primary)]'
                : 'border-[var(--hairline-rule)] bg-[var(--canvas-primary)]'
            }`}
          >
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--accent-olive)]">
                WEEK 0{w.week} ·{' '}
                {w.role === 'KEYSTONE_BRIDGE' ? 'KEYSTONE DISCOVERY' : 'YOUR ANNOTATED ANCHOR'}
              </p>
              <Link
                to={`/books/${w.book.id}`}
                className="mt-1 block font-serif text-base leading-snug text-[var(--ink-primary)] hover:underline"
              >
                {w.book.title}
              </Link>
              <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                {w.book.author}
                {w.book.callNumber ? ` · ${w.book.callNumber}` : ''}
              </p>
            </div>
            <p className="mt-2.5 border-t border-[var(--hairline-rule)] pt-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {w.weeklyPrompt}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-rule)] pt-3">
        <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
          {bridge.cadenceNote}
        </span>

        {saved ? (
          <Link
            to="/app"
            className="inline-flex h-9 items-center gap-1.5 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-3.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--accent-olive)] hover:bg-[var(--accent-olive)] hover:text-[var(--canvas-primary)]"
          >
            <Check strokeWidth={1.5} className="h-3.5 w-3.5" />
            Saved in Personal Folios · Open /app
            <ArrowUpRight strokeWidth={1.4} className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveMiniCourse}
            className="athena-btn-primary h-9 gap-1.5 px-4 text-[10px]"
          >
            <FolderPlus strokeWidth={1.5} className="h-3.5 w-3.5" />
            {saving ? 'Assembling Folio...' : 'Save as 3-Week Mini-Course Folio'}
          </button>
        )}
      </div>
    </article>
  );
};

interface AfterwordLabCardProps {
  bridge: AfterwordLabBridge;
  onDismiss: () => void;
  onOpenDebateDrawer: (bridge: AfterwordLabBridge) => void;
  onOpenSpaceConnector: (bridge: AfterwordLabBridge) => void;
}

export const AfterwordLabCard: React.FC<AfterwordLabCardProps> = ({
  bridge,
  onDismiss,
  onOpenDebateDrawer,
  onOpenSpaceConnector,
}) => {
  const settledDays = Math.max(1, Math.floor(bridge.hoursSinceCompletion / 24));

  return (
    <div
      className="mt-4 space-y-3 border border-[var(--accent-olive)]/45 bg-[var(--canvas-secondary)]/45 p-3.5"
      aria-label="The Afterword Lab Recommendation Bridge"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-[var(--accent-olive)]">
            <Sparkles strokeWidth={1.5} className="h-3 w-3" />
            THE AFTERWORD LAB · SETTLED {settledDays}D
          </p>
          <p className="mt-0.5 font-serif text-base leading-snug text-[var(--ink-primary)]">
            {bridge.completedBook.title}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss Afterword Lab suggestion"
          className="flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--hairline-rule)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
        >
          <X strokeWidth={1.5} className="h-3 w-3" />
        </button>
      </div>

      <p className="text-xs italic leading-relaxed text-[var(--ink-primary)]">
        Reading met practice. Your completed chapter and lab synthesis are now sealed quietly inside
        your Study Dossier.
      </p>

      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
        <strong className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-primary)]">
          {bridge.synthesisExercise.durationLabel}:{' '}
        </strong>
        {bridge.synthesisExercise.thesisPrompt}
      </p>

      {bridge.contrastingBook && (
        <Link
          to={`/books/${bridge.contrastingBook.id}`}
          className="flex items-center justify-between gap-2 border border-[var(--hairline-rule)] bg-[var(--canvas-primary)] px-3 py-2 text-xs transition-colors hover:border-[var(--ink-primary)]"
        >
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--accent-ochre)]">
              CONTRASTING PERSPECTIVE VOLUME
            </p>
            <p className="truncate font-serif text-sm text-[var(--ink-primary)]">
              {bridge.contrastingBook.title}
            </p>
            <p className="truncate font-mono text-[10px] text-[var(--ink-secondary)]">
              {bridge.contrastingBook.author} · {bridge.contrastingBook.category}
            </p>
          </div>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
        </Link>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpenDebateDrawer(bridge)}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1 border border-[var(--accent-olive)] bg-[var(--accent-olive)]/10 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-olive)] transition-colors hover:bg-[var(--accent-olive)] hover:text-[var(--canvas-primary)]"
        >
          <Sparkles strokeWidth={1.5} className="h-3 w-3" />
          AI Debate
        </button>
        <button
          type="button"
          onClick={() => onOpenSpaceConnector(bridge)}
          className="swiss-btn-ghost h-8 flex-1 gap-1 px-2.5 text-[10px]"
        >
          <CalendarPlus strokeWidth={1.5} className="h-3 w-3" />
          Study Pod
        </button>
      </div>
    </div>
  );
};
