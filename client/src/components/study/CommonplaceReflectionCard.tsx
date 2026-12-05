import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Eye, KeyRound, Lock, Sparkles } from 'lucide-react';
import { Book } from '../../types';
import { MarginaliaNote } from '../../types/classical';

interface CommonplaceReflectionCardProps {
  book: Pick<Book, 'id' | 'title' | 'author' | 'category' | 'era' | 'region' | 'callNumber'>;
  marginalia: MarginaliaNote[];
  onOpenAiStudy: () => void;
}

interface CuratorsDeepDive {
  badgeTitle: string;
  lensTitle: string;
  briefing: string;
  seminarPrompts: string[];
}

function resolveCuratorsDeepDive(
  book: Pick<Book, 'title' | 'author' | 'category' | 'era' | 'region' | 'callNumber'>
): CuratorsDeepDive {
  const cat = book.category.toLowerCase();

  if (cat.includes('music') || cat.includes('instrument') || cat.includes('dance')) {
    return {
      badgeTitle: "Curator's Deep-Dive · Organology & Sonic Lineage",
      lensTitle: 'Listening Across Polyrhythm, Performance & Oral Memory',
      briefing: `When studying "${book.title}" (${book.callNumber || book.category}), trace how rhythm, tuning systems, and instrument craftsmanship act as historical archives — preserving lineage, ceremony, and community ethics alongside spoken language.`,
      seminarPrompts: [
        'Which physical instrument or rhythmic pattern in your 3 annotations anchors the community role of the performer?',
        'How does this work bridge regional sonic heritage with contemporary African or diasporic music?',
      ],
    };
  }

  if (cat.includes('african') || cat.includes('africa')) {
    return {
      badgeTitle: "Curator's Deep-Dive · African Archival Synthesis",
      lensTitle: 'Primary Provenance, Oral Heritage & Material Continuity',
      briefing: `Your three passages in "${book.title}" by ${book.author} form a personal primary-source lens across ${
        book.region || 'African'
      } heritage (${book.era || 'Archive Edition'}). Compare how local terminology, craft provenance, and oral historiography challenge external summaries.`,
      seminarPrompts: [
        'What core concept or indigenous term across your 3 citations deserves its own cross-referenced Folio?',
        'How does this text connect material culture (art, textiles, architecture, or language) to lived philosophy?',
      ],
    };
  }

  if (cat.includes('philosophy') || cat.includes('classic') || cat.includes('history')) {
    return {
      badgeTitle: "Curator's Deep-Dive · Philological & Ethical Inquiry",
      lensTitle: 'First Principles, Counter-Arguments & Enduring Relevance',
      briefing: `Having annotated 3 passages in "${book.title}", step back from individual lines to examine ${book.author}'s underlying structure of argument — noticing where rhetoric, historical context (${
        book.era || 'Classical'
      }), and ethical tension intersect.`,
      seminarPrompts: [
        'If you had to distill all 3 of your cited passages into one 15-word thesis, what would it be?',
        'Which other work in your Folios directly agrees with or challenges this author?',
      ],
    };
  }

  return {
    badgeTitle: "Curator's Deep-Dive · Applied Systems Synthesis",
    lensTitle: 'From Reading Notes to Mental Models',
    briefing: `With 3 passage citations recorded in "${book.title}" (${book.category}), shift from passive absorption to synthesis: map the core trade-offs, invariants, and real-world failure modes ${book.author} highlights.`,
    seminarPrompts: [
      'Which single principle from your 3 notes changes how you would approach a real project this week?',
      'What edge case or counter-example would you test against this author’s framework?',
    ],
  };
}

export const CommonplaceReflectionCard: React.FC<CommonplaceReflectionCardProps> = ({
  book,
  marginalia,
  onOpenAiStudy,
}) => {
  const storageKey = `athena_curators_unlock_${book.id}`;
  const requiredNotes = 3;
  const noteCount = marginalia.length;
  const gateMet = noteCount >= requiredNotes;

  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [recalledIds, setRecalledIds] = useState<Set<string>>(new Set());
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setRevealedIds(new Set());
    setRecalledIds(new Set());
    try {
      setUnlocked(localStorage.getItem(storageKey) === 'true');
    } catch {
      setUnlocked(false);
    }
  }, [book.id, storageKey]);

  const reflectionItems = useMemo(() => marginalia.slice(0, requiredNotes), [marginalia]);
  const deepDive = useMemo(() => resolveCuratorsDeepDive(book), [book]);

  // Passive local pacing cue (Brass Astrolabe 72h maturation & Commonplace Keychain depth check)
  const quietPacingCue = useMemo(() => {
    const nowMs = Date.now();
    const maturedNotes = marginalia.filter((m) => {
      const parsed = Date.parse(m.createdAt);
      return !Number.isNaN(parsed) && nowMs - parsed >= 72 * 3600 * 1000;
    });

    const seenCitations = new Set<string>();
    const seenTexts = new Set<string>();
    const sessionDays = new Set<string>();
    let qualifyingNotes = 0;

    for (const m of marginalia) {
      const clean = m.note.trim().replace(/\s+/g, ' ');
      const cit = m.citation.trim().toLowerCase();
      if (clean.length < 40 || !cit || seenCitations.has(cit) || seenTexts.has(clean.toLowerCase())) {
        continue;
      }
      seenCitations.add(cit);
      seenTexts.add(clean.toLowerCase());
      qualifyingNotes += 1;
      const parsed = Date.parse(m.createdAt);
      if (!Number.isNaN(parsed)) {
        sessionDays.add(new Date(parsed).toISOString().slice(0, 10));
      } else {
        sessionDays.add(m.createdAt.slice(0, 10));
      }
    }

    const keyForged = qualifyingNotes >= 3 && sessionDays.size >= 2;
    return {
      maturedCount: maturedNotes.length,
      qualifyingNotes,
      sessionCount: sessionDays.size,
      keyForged,
    };
  }, [marginalia]);

  const handleMarkRecalled = (noteId: string) => {
    setRecalledIds((prev) => {
      const next = new Set(prev);
      next.add(noteId);
      if (next.size >= requiredNotes && !unlocked) {
        setUnlocked(true);
        try {
          localStorage.setItem(storageKey, 'true');
        } catch {
          // Ignore storage quota errors
        }
      }
      return next;
    });
  };

  if (!gateMet && !unlocked) {
    const remaining = requiredNotes - noteCount;
    const pct = Math.min(100, Math.round((noteCount / requiredNotes) * 100));

    return (
      <div className="border border-stone-300/80 bg-surface/30 p-4 dark:border-obsidian-border dark:bg-obsidian-surface/50">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted dark:text-[#9A958C]">
            <Lock strokeWidth={1.5} className="h-3 w-3" />
            LIVING COMMONPLACE REFLECTION
          </span>
          <span className="tabular-mono font-mono text-[10px] text-accent dark:text-accent-dark">
            {noteCount} / {requiredNotes} NOTES
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full bg-stone-200 dark:bg-obsidian">
          <div
            className="h-full bg-accent transition-all duration-300 dark:bg-accent-dark"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted dark:text-[#9A958C]">
          {noteCount > 0
            ? 'A passage worth keeping. When you are ready, a short interactive lab explores this exact idea.'
            : `Record ${remaining} marginalia footnotes on this work to unlock your 3-passage reflection lab.`}
        </p>
        {quietPacingCue.maturedCount > 0 && (
          <p className="mt-2 border-t border-stone-300/70 pt-2 font-mono text-[10px] text-accent dark:border-obsidian-border dark:text-accent-dark">
            Brass Astrolabe · {quietPacingCue.maturedCount} passage
            {quietPacingCue.maturedCount === 1 ? '' : 's'} matured 72h+ — ready for orbital review.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 border border-accent/50 bg-accent/[0.04] p-4 dark:border-accent-dark/50 dark:bg-accent-dark/[0.06]">
      <div className="flex items-center justify-between gap-2 border-b border-stone-300/70 pb-2.5 dark:border-obsidian-border">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-accent dark:text-accent-dark">
          {unlocked ? (
            <KeyRound strokeWidth={1.5} className="h-3.5 w-3.5" />
          ) : (
            <BookOpenCheck strokeWidth={1.5} className="h-3.5 w-3.5" />
          )}
          {unlocked ? 'CURATOR KEY UNLOCKED' : 'LIVING COMMONPLACE REFLECTION'}
        </span>
        <span className="tabular-mono font-mono text-[10px] text-ink-muted dark:text-[#9A958C]">
          {unlocked ? '3 / 3 COMPLETE' : `${recalledIds.size} / ${requiredNotes} REFLECTED`}
        </span>
      </div>

      {/* 3 Calm Self-Recall Cards */}
      {!unlocked && (
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-ink-muted dark:text-[#9A958C]">
            Take a quiet moment to recall what stood out at each of your 3 passages before revealing
            your note. Completing all 3 unlocks the Curator&apos;s Deep-Dive brief.
          </p>

          {reflectionItems.map((item, idx) => {
            const isRevealed = revealedIds.has(item.id);
            const isRecalled = recalledIds.has(item.id);
            return (
              <div
                key={item.id}
                className="border border-stone-300/80 bg-canvas p-3 dark:border-obsidian-border dark:bg-obsidian"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-accent dark:text-accent-dark">
                    0{idx + 1} · {item.citation}
                  </span>
                  {isRecalled && (
                    <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase text-[#2F5D46] dark:text-[#6BAF8D]">
                      <CheckCircle2 strokeWidth={1.5} className="h-3 w-3" />
                      Reflected
                    </span>
                  )}
                </div>

                {isRevealed ? (
                  <div className="mt-2 space-y-2">
                    <p className="text-xs leading-relaxed text-ink dark:text-[#F2EFE9]">
                      &ldquo;{item.note}&rdquo;
                    </p>
                    {!isRecalled && (
                      <button
                        type="button"
                        onClick={() => handleMarkRecalled(item.id)}
                        className="athena-btn-primary h-8 px-3 text-[10px]"
                      >
                        Mark Reflected
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealedIds((prev) => new Set(prev).add(item.id))}
                    className="mt-2 inline-flex h-8 items-center gap-1.5 border border-stone-300/80 px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink dark:border-obsidian-border dark:text-[#F2EFE9]"
                  >
                    <Eye strokeWidth={1.5} className="h-3 w-3" />
                    Recall &amp; Reveal My Note
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Unlocked Curator's Deep-Dive Bonus Module */}
      {unlocked && (
        <div className="space-y-3">
          <p className="border-l-2 border-accent pl-2.5 text-xs italic leading-relaxed text-ink dark:border-accent-dark dark:text-[#F2EFE9]">
            Reading met practice. Your completed chapter and lab synthesis are now sealed quietly
            inside your Study Dossier.
          </p>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent dark:text-accent-dark">
              {deepDive.badgeTitle}
            </p>
            <h3 className="mt-1 font-serif text-lg font-normal text-ink dark:text-[#F2EFE9]">
              {deepDive.lensTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted dark:text-[#9A958C]">
              {deepDive.briefing}
            </p>
          </div>

          <div className="space-y-1.5 border-t border-stone-300/70 pt-2.5 dark:border-obsidian-border">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted dark:text-[#9A958C]">
              SEMINAR SYNTHESIS PROMPTS
            </p>
            <ul className="space-y-1.5 text-xs text-ink dark:text-[#F2EFE9]">
              {deepDive.seminarPrompts.map((prompt) => (
                <li key={prompt} className="border-l border-accent pl-2.5 dark:border-accent-dark">
                  {prompt}
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={onOpenAiStudy}
            className="athena-btn-primary h-9 w-full gap-1.5 text-[10px]"
          >
            <Sparkles strokeWidth={1.5} className="h-3.5 w-3.5" />
            Explore Synthesis in Librarian AI Drawer
          </button>
        </div>
      )}

      <p className="border-t border-stone-300/70 pt-2 font-mono text-[10px] text-ink-muted dark:border-obsidian-border dark:text-[#9A958C]">
        {quietPacingCue.keyForged
          ? 'Commonplace Keychain · Primary Text Key forged for this volume.'
          : `Commonplace Keychain · ${quietPacingCue.qualifyingNotes}/3 substantive (40+ char) citations across ${quietPacingCue.sessionCount}/2 days.`}
        {quietPacingCue.maturedCount > 0
          ? ` · ${quietPacingCue.maturedCount} note${quietPacingCue.maturedCount === 1 ? '' : 's'} matured 72h+.`
          : ''}
      </p>
    </div>
  );
};
