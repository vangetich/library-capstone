import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { normalizeArchivePillar } from './pacing.service';

export interface ScoredRecommendation {
  bookId: string;
  score: number; // 0..100
  reason: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    category: string;
    era: string | null;
    imageUrl: string | null;
    availableCopies: number;
    totalCopies: number;
    averageRating: number;
    reviewCount: number;
  };
}

export const BRIDGE_CONSTANTS = {
  PAUSED_MIN_PERCENT: 15,
  PAUSED_MAX_PERCENT: 55,
  PAUSED_MIN_DAYS: 5,
  CLUSTER_MIN_NOTES: 3,
  CLUSTER_MIN_BOOKS: 2,
  AFTERWORD_MIN_HOURS: 24,
  AFTERWORD_IDEAL_MAX_HOURS: 72,
  AFTERWORD_MAX_DAYS: 14,
} as const;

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

export interface UnwrittenSyllabusWeek {
  week: 1 | 2 | 3;
  role: 'ANCHOR_1' | 'ANCHOR_2' | 'KEYSTONE_BRIDGE';
  roleLabel: string;
  book: BridgeBookRef;
  weeklyPrompt: string;
  sampleCitation: string | null;
}

export interface UnwrittenSyllabusBridge {
  bridgeType: 'UNWRITTEN_SYLLABUS';
  motifLabel: string;
  clusterNoteCount: number;
  distinctBooksAnnotated: number;
  proposedFolioName: string;
  proposedDescription: string;
  weeks: UnwrittenSyllabusWeek[];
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

export interface RecommendationBridgesPayload {
  evaluatedAt: string;
  maxSlotsPerSurface: 1;
  unstickingCompanion: UnstickingCompanionBridge | null;
  unwrittenSyllabus: UnwrittenSyllabusBridge | null;
  afterwordLab: AfterwordLabBridge | null;
}

export interface PausedStateCandidate {
  bookId: string;
  status: string;
  percentComplete: number;
  currentPage: number;
  totalPages: number;
  readingProgress: string;
  updatedAt: Date;
  completedAt?: Date | null;
  book: {
    id: string;
    title: string;
    author: string;
    category: string;
    callNumber: string | null;
    era: string | null;
    region: string | null;
  };
}

export interface ClusterNoteCandidate {
  id: string;
  bookId: string;
  citation: string;
  note: string;
  createdAt: Date;
  book: BridgeBookRef;
}

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'between', 'chapter', 'could', 'during',
  'every', 'first', 'found', 'great', 'house', 'intro', 'notes', 'other', 'pages',
  'quote', 'reading', 'section', 'should', 'since', 'still', 'study', 'their',
  'there', 'these', 'thing', 'think', 'those', 'through', 'under', 'using', 'where',
  'which', 'while', 'within', 'without', 'world', 'would', 'wrote', 'books', 'author',
]);

function extractMotifKeywords(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 5 && !STOP_WORDS.has(w))
    )
  );
}

/**
 * Pure detector for Bridge #1 (The Paused-Chapter Signal).
 * Finds the single highest-priority volume paused at 15–55% for >= 5 days.
 */
export function detectPausedChapterCandidate(
  states: PausedStateCandidate[],
  noteCountByBook: Map<string, number>,
  now: Date = new Date()
): { state: PausedStateCandidate; daysPaused: number } | null {
  const candidates: Array<{ state: PausedStateCandidate; daysPaused: number; score: number }> = [];

  for (const s of states) {
    if (s.status === 'Completed' || s.percentComplete === 100) continue;
    if (
      s.percentComplete < BRIDGE_CONSTANTS.PAUSED_MIN_PERCENT ||
      s.percentComplete > BRIDGE_CONSTANTS.PAUSED_MAX_PERCENT
    ) {
      continue;
    }

    const daysPaused = Math.floor((now.getTime() - s.updatedAt.getTime()) / 86400000);
    if (daysPaused < BRIDGE_CONSTANTS.PAUSED_MIN_DAYS) continue;

    const noteBonus = (noteCountByBook.get(s.bookId) || 0) > 0 ? 10 : 0;
    const midBandBonus = s.percentComplete >= 20 && s.percentComplete <= 45 ? 5 : 0;
    candidates.push({
      state: s,
      daysPaused,
      score: Math.min(30, daysPaused) + noteBonus + midBandBonus,
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return { state: candidates[0].state, daysPaused: candidates[0].daysPaused };
}

/**
 * Builds the 3 calm, chapter-anchored warm-up prompts for Bridge #1.
 */
export function buildUnstickingWarmupPrompts(
  book: { title: string; author: string; category: string },
  sectionLabel: string,
  lastCitation: string | null
): string[] {
  const anchor = lastCitation || sectionLabel;
  return [
    `In 2 sentences, what central question or tension was ${book.author} developing around ${anchor} in "${book.title}"?`,
    `Which unfamiliar term, historical figure, or concept in ${anchor} would make returning to the next 5 pages effortless?`,
    `How does this section of "${book.title}" connect to another ${book.category} idea you already understand well?`,
  ];
}

/**
 * Pure detector for Bridge #2 (The Marginalia-Cluster Signal).
 * Detects >= 3 notes spanning >= 2 distinct books sharing an archive pillar or recurring motif.
 */
export function detectMarginaliaCluster(notes: ClusterNoteCandidate[]): {
  motifLabel: string;
  primaryCategory: string;
  primaryRegion: string | null;
  anchorBooks: Array<{ book: BridgeBookRef; noteCount: number; sampleCitation: string }>;
  clusterNoteCount: number;
  distinctBooksAnnotated: number;
  sharedKeywords: string[];
} | null {
  if (notes.length < BRIDGE_CONSTANTS.CLUSTER_MIN_NOTES) return null;

  // Group notes by normalized archive pillar first
  const byPillar = new Map<string, ClusterNoteCandidate[]>();
  for (const n of notes) {
    const pillar = normalizeArchivePillar(n.book.category);
    const arr = byPillar.get(pillar) || [];
    arr.push(n);
    byPillar.set(pillar, arr);
  }

  let bestCluster: {
    motifLabel: string;
    clusterNotes: ClusterNoteCandidate[];
    distinctBookIds: Set<string>;
    sharedKeywords: string[];
  } | null = null;

  for (const [pillar, pillarNotes] of byPillar.entries()) {
    const distinctBookIds = new Set(pillarNotes.map((n) => n.bookId));
    if (
      pillarNotes.length >= BRIDGE_CONSTANTS.CLUSTER_MIN_NOTES &&
      distinctBookIds.size >= BRIDGE_CONSTANTS.CLUSTER_MIN_BOOKS
    ) {
      // Find keywords appearing across >= 2 distinct books in this pillar
      const keywordBookMap = new Map<string, Set<string>>();
      for (const n of pillarNotes) {
        const words = extractMotifKeywords(`${n.book.title} ${n.note}`);
        for (const w of words) {
          const set = keywordBookMap.get(w) || new Set<string>();
          set.add(n.bookId);
          keywordBookMap.set(w, set);
        }
      }
      const sharedKeywords = Array.from(keywordBookMap.entries())
        .filter(([, bSet]) => bSet.size >= 2)
        .sort((a, b) => b[1].size - a[1].size)
        .map(([w]) => w)
        .slice(0, 3);

      const candidate = {
        motifLabel:
          sharedKeywords.length > 0
            ? `${pillar} (${sharedKeywords[0].charAt(0).toUpperCase() + sharedKeywords[0].slice(1)})`
            : pillar,
        clusterNotes: pillarNotes,
        distinctBookIds,
        sharedKeywords,
      };

      if (
        !bestCluster ||
        candidate.clusterNotes.length > bestCluster.clusterNotes.length ||
        (candidate.clusterNotes.length === bestCluster.clusterNotes.length &&
          candidate.distinctBookIds.size > bestCluster.distinctBookIds.size)
      ) {
        bestCluster = candidate;
      }
    }
  }

  // Fallback: cross-pillar shared keyword motif across >= 2 books & >= 3 notes
  if (!bestCluster) {
    const keywordNotes = new Map<string, ClusterNoteCandidate[]>();
    for (const n of notes) {
      const words = extractMotifKeywords(`${n.book.title} ${n.book.category} ${n.note}`);
      for (const w of words) {
        const arr = keywordNotes.get(w) || [];
        arr.push(n);
        keywordNotes.set(w, arr);
      }
    }

    for (const [word, kwNotes] of keywordNotes.entries()) {
      const distinctBookIds = new Set(kwNotes.map((n) => n.bookId));
      if (
        kwNotes.length >= BRIDGE_CONSTANTS.CLUSTER_MIN_NOTES &&
        distinctBookIds.size >= BRIDGE_CONSTANTS.CLUSTER_MIN_BOOKS
      ) {
        const label = `${word.charAt(0).toUpperCase() + word.slice(1)} Cross-Archive Inquiry`;
        if (!bestCluster || kwNotes.length > bestCluster.clusterNotes.length) {
          bestCluster = {
            motifLabel: label,
            clusterNotes: kwNotes,
            distinctBookIds,
            sharedKeywords: [word],
          };
        }
      }
    }
  }

  if (!bestCluster) return null;

  // Pick top 2 anchor books in the cluster
  const bookStats = new Map<
    string,
    { book: BridgeBookRef; noteCount: number; sampleCitation: string }
  >();
  for (const n of bestCluster.clusterNotes) {
    const existing = bookStats.get(n.bookId);
    if (!existing) {
      bookStats.set(n.bookId, {
        book: n.book,
        noteCount: 1,
        sampleCitation: n.citation,
      });
    } else {
      existing.noteCount += 1;
    }
  }

  const anchorBooks = Array.from(bookStats.values())
    .sort((a, b) => b.noteCount - a.noteCount)
    .slice(0, 2);

  if (anchorBooks.length < 2) return null;

  return {
    motifLabel: bestCluster.motifLabel,
    primaryCategory: anchorBooks[0].book.category,
    primaryRegion: anchorBooks[0].book.region || anchorBooks[1].book.region || null,
    anchorBooks,
    clusterNoteCount: bestCluster.clusterNotes.length,
    distinctBooksAnnotated: bestCluster.distinctBookIds.size,
    sharedKeywords: bestCluster.sharedKeywords,
  };
}

/**
 * Pure detector for Bridge #4 (The Completion-Echo Signal / Afterword Lab).
 * Respects a calm 24-hour settling buffer after 100% completion — never interrupts
 * the quiet moment of finishing a book, highlighting 24–72h ideal reflections (up to 14d).
 */
export function detectAfterwordCandidate(
  states: PausedStateCandidate[],
  now: Date = new Date()
): {
  state: PausedStateCandidate;
  completedAt: Date;
  hoursSinceCompletion: number;
  inIdealSettlingWindow: boolean;
} | null {
  const candidates: Array<{
    state: PausedStateCandidate;
    completedAt: Date;
    hoursSinceCompletion: number;
    inIdealSettlingWindow: boolean;
  }> = [];

  for (const s of states) {
    if (s.percentComplete !== 100 && s.status !== 'Completed') continue;
    const completedAt = s.completedAt || s.updatedAt;
    const hoursSinceCompletion = Math.floor((now.getTime() - completedAt.getTime()) / 3600000);

    // Pacing guardrail: must settle >= 24h before surfacing Afterword Lab
    if (hoursSinceCompletion < BRIDGE_CONSTANTS.AFTERWORD_MIN_HOURS) continue;
    if (hoursSinceCompletion > BRIDGE_CONSTANTS.AFTERWORD_MAX_DAYS * 24) continue;

    candidates.push({
      state: s,
      completedAt,
      hoursSinceCompletion,
      inIdealSettlingWindow: hoursSinceCompletion <= BRIDGE_CONSTANTS.AFTERWORD_IDEAL_MAX_HOURS,
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (a.inIdealSettlingWindow !== b.inIdealSettlingWindow) {
      return a.inIdealSettlingWindow ? -1 : 1;
    }
    return a.hoursSinceCompletion - b.hoursSinceCompletion;
  });

  return candidates[0];
}

export class RecommendationService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  /**
   * Weighted hybrid recommendation score:
   * - 40% Same Category (user's Reading List, Borrows, Reviews)
   * - 30% Similar Users (collaborative overlap on saved/borrowed/reviewed books)
   * - 20% Popularity (borrows + reading list saves)
   * - 10% Average Rating (0..5 normalized)
   */
  async getRecommendationsForUser(userId: string, limit = 8): Promise<ScoredRecommendation[]> {
    const [userReadingList, userBorrows, userReviews] = await Promise.all([
      this.prisma.readingList.findMany({
        where: { userId },
        include: { book: { select: { id: true, title: true, category: true, era: true } } },
      }),
      this.prisma.borrowRequest.findMany({
        where: { userId },
        include: { book: { select: { id: true, title: true, category: true, era: true } } },
      }),
      this.prisma.review.findMany({
        where: { userId },
        include: { book: { select: { id: true, title: true, category: true, era: true } } },
      }),
    ]);

    const seenBookIds = new Set<string>();
    const categoryAffinity = new Map<string, number>();
    const anchorTitleByCategory = new Map<string, string>();

    const recordInterest = (
      book: { id: string; title: string; category: string },
      weight: number
    ) => {
      seenBookIds.add(book.id);
      categoryAffinity.set(book.category, (categoryAffinity.get(book.category) || 0) + weight);
      if (!anchorTitleByCategory.has(book.category)) {
        anchorTitleByCategory.set(book.category, book.title);
      }
    };

    for (const item of userReadingList) recordInterest(item.book, 1.2);
    for (const item of userBorrows) recordInterest(item.book, 1.5);
    for (const item of userReviews) {
      recordInterest(item.book, item.rating >= 4 ? 2.0 : 0.5);
    }

    const topCategories = Array.from(categoryAffinity.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat]) => cat);

    // Collaborative filtering: find similar users who interacted with the same volumes
    const peerBookScores = new Map<string, number>();
    const seedIds = Array.from(seenBookIds);
    if (seedIds.length > 0) {
      const [peerReads, peerReviews] = await Promise.all([
        this.prisma.readingList.findMany({
          where: { bookId: { in: seedIds }, userId: { not: userId } },
          select: { userId: true },
          take: 40,
        }),
        this.prisma.review.findMany({
          where: { bookId: { in: seedIds }, userId: { not: userId }, rating: { gte: 4 } },
          select: { userId: true },
          take: 40,
        }),
      ]);

      const peerUserIds = Array.from(
        new Set([...peerReads.map((p) => p.userId), ...peerReviews.map((p) => p.userId)])
      ).slice(0, 25);

      if (peerUserIds.length > 0) {
        const [peerOtherSaves, peerOtherBorrows, peerOtherReviews] = await Promise.all([
          this.prisma.readingList.findMany({
            where: { userId: { in: peerUserIds }, bookId: { notIn: seedIds } },
            select: { bookId: true },
            take: 100,
          }),
          this.prisma.borrowRequest.findMany({
            where: { userId: { in: peerUserIds }, bookId: { notIn: seedIds } },
            select: { bookId: true },
            take: 100,
          }),
          this.prisma.review.findMany({
            where: { userId: { in: peerUserIds }, bookId: { notIn: seedIds }, rating: { gte: 4 } },
            select: { bookId: true },
            take: 100,
          }),
        ]);

        for (const r of peerOtherSaves) {
          peerBookScores.set(r.bookId, (peerBookScores.get(r.bookId) || 0) + 1);
        }
        for (const b of peerOtherBorrows) {
          peerBookScores.set(b.bookId, (peerBookScores.get(b.bookId) || 0) + 1.5);
        }
        for (const rv of peerOtherReviews) {
          peerBookScores.set(rv.bookId, (peerBookScores.get(rv.bookId) || 0) + 2);
        }
      }
    }

    const peerCandidateIds = Array.from(peerBookScores.keys()).slice(0, 40);

    // Fetch a focused pool of candidates (peer picks + same-category + popular/recent fallback)
    const candidateWhere =
      topCategories.length > 0 || peerCandidateIds.length > 0
        ? {
            id: { notIn: seedIds },
            OR: [
              ...(topCategories.length > 0 ? [{ category: { in: topCategories } }] : []),
              ...(peerCandidateIds.length > 0 ? [{ id: { in: peerCandidateIds } }] : []),
            ],
          }
        : { id: { notIn: seedIds } };

    let candidates = await this.prisma.book.findMany({
      where: candidateWhere,
      take: 80,
      orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
      include: {
        reviews: { select: { rating: true } },
        _count: { select: { borrowRequests: true, readingLists: true } },
      },
    });

    if (candidates.length < limit) {
      const existingIds = new Set([...seedIds, ...candidates.map((c) => c.id)]);
      const extra = await this.prisma.book.findMany({
        where: { id: { notIn: Array.from(existingIds) } },
        take: Math.max(20, limit * 3),
        orderBy: { createdAt: 'desc' },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { borrowRequests: true, readingLists: true } },
        },
      });
      candidates = [...candidates, ...extra];
    }

    const deduped = new Map<string, (typeof candidates)[number]>();
    for (const c of candidates) {
      if (!deduped.has(c.id)) deduped.set(c.id, c);
    }
    candidates = Array.from(deduped.values());

    const maxCategoryWeight = Math.max(1, ...Array.from(categoryAffinity.values()));
    const maxPeerScore = Math.max(1, ...Array.from(peerBookScores.values()));
    const maxPopularity = Math.max(
      1,
      ...candidates.map((c) => (c._count?.borrowRequests || 0) + (c._count?.readingLists || 0))
    );

    const scored: ScoredRecommendation[] = candidates.map((book) => {
      const catWeight = categoryAffinity.get(book.category) || 0;
      const categoryComponent = catWeight > 0 ? (catWeight / maxCategoryWeight) * 40 : 0;

      const rawPeer = peerBookScores.get(book.id) || 0;
      const peerComponent = rawPeer > 0 ? (rawPeer / maxPeerScore) * 30 : 0;

      const popularity = (book._count?.borrowRequests || 0) + (book._count?.readingLists || 0);
      const popularityComponent = popularity > 0 ? (popularity / maxPopularity) * 20 : 4;

      const reviewCount = book.reviews.length;
      const averageRating =
        reviewCount > 0
          ? Number(
              (book.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
            )
          : 0;
      const ratingComponent = reviewCount > 0 ? (averageRating / 5) * 10 : 5;

      const score = Number(
        Math.min(100, categoryComponent + peerComponent + popularityComponent + ratingComponent).toFixed(1)
      );

      let reason = `Highlighted in ${book.category}`;
      if (peerComponent >= 12) {
        reason = 'Readers with similar taste loved this volume';
      } else if (categoryComponent >= 15 && anchorTitleByCategory.has(book.category)) {
        reason = `Because you engaged with "${anchorTitleByCategory.get(book.category)}"`;
      } else if (reviewCount > 0 && averageRating >= 4) {
        reason = `Highly rated (${averageRating}★) in ${book.category}`;
      } else if (popularity > 0) {
        reason = `Frequently requested in ${book.category}`;
      }

      return {
        bookId: book.id,
        score,
        reason,
        book: {
          id: book.id,
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          category: book.category,
          era: book.era,
          imageUrl: book.imageUrl,
          availableCopies: book.availableCopies,
          totalCopies: book.totalCopies,
          averageRating,
          reviewCount,
        },
      };
    });

    const top = scored.sort((a, b) => b.score - a.score).slice(0, limit);

    // Best-effort persistence into Recommendation table for analytics/history
    if (top.length > 0 && this.prisma.recommendation?.upsert) {
      await Promise.all(
        top.map((rec) =>
          this.prisma.recommendation
            .upsert({
              where: { userId_bookId: { userId, bookId: rec.bookId } },
              update: { score: rec.score, reason: rec.reason },
              create: { userId, bookId: rec.bookId, score: rec.score, reason: rec.reason },
            })
            .catch(() => null)
        )
      );
    }

    return top;
  }

  async getRelatedBooks(bookId: string, limit = 4): Promise<ScoredRecommendation[]> {
    const source = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!source) return [];

    const related = await this.prisma.book.findMany({
      where: {
        id: { not: bookId },
        OR: [
          { category: source.category },
          ...(source.era ? [{ era: source.era }] : []),
          { author: source.author },
        ],
      },
      take: limit * 3,
      include: {
        reviews: { select: { rating: true } },
        _count: { select: { borrowRequests: true, readingLists: true } },
      },
    });

    return related
      .map((book) => {
        const sameAuthor = book.author === source.author ? 35 : 0;
        const sameCategory = book.category === source.category ? 40 : 0;
        const sameEra = source.era && book.era === source.era ? 15 : 0;
        const reviewCount = book.reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number(
                (book.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
              )
            : 0;
        const score = Number(Math.min(100, sameAuthor + sameCategory + sameEra + (averageRating / 5) * 10).toFixed(1));
        const reason =
          sameAuthor > 0
            ? `Also by ${book.author}`
            : sameCategory > 0
            ? `Same shelf · ${book.category}`
            : `Companion ${book.era || 'archival'} edition`;

        return {
          bookId: book.id,
          score,
          reason,
          book: {
            id: book.id,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            category: book.category,
            era: book.era,
            imageUrl: book.imageUrl,
            availableCopies: book.availableCopies,
            totalCopies: book.totalCopies,
            averageRating,
            reviewCount,
          },
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  /**
   * 1+1=3 Recommendation Bridges (Bridges #1 & #2):
   * - Bridge #1 (The Unsticking Companion): Paused chapter (15–55% for >= 5 days)
   *   collided with a contextual catalog primer + 3-question Librarian AI warm-up.
   * - Bridge #2 (Your Unwritten Syllabus): Cross-book Marginalia cluster (>= 3 notes
   *   across >= 2 books) collided with a 3-week mini-course Folio + 1 keystone book.
   */
  async getRecommendationBridges(
    userId: string,
    now: Date = new Date()
  ): Promise<RecommendationBridgesPayload> {
    const [scholarlyStates, marginalia, folios] = await Promise.all([
      this.prisma.scholarlyState.findMany({
        where: { userId },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              category: true,
              callNumber: true,
              era: true,
              region: true,
            },
          },
        },
      }),
      this.prisma.marginaliaNote.findMany({
        where: { userId },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              category: true,
              callNumber: true,
              era: true,
              region: true,
              availableCopies: true,
              totalCopies: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.folio.findMany({
        where: { userId },
        select: {
          id: true,
          name: true,
          books: { select: { bookId: true } },
        },
      }),
    ]);

    const noteCountByBook = new Map<string, number>();
    const latestCitationByBook = new Map<string, string>();
    for (const m of marginalia) {
      noteCountByBook.set(m.bookId, (noteCountByBook.get(m.bookId) || 0) + 1);
      if (!latestCitationByBook.has(m.bookId)) {
        latestCitationByBook.set(m.bookId, m.citation);
      }
    }

    // --- BRIDGE #1: THE UNSTICKING COMPANION ---
    let unstickingCompanion: UnstickingCompanionBridge | null = null;
    const pausedHit = detectPausedChapterCandidate(scholarlyStates, noteCountByBook, now);

    if (pausedHit) {
      const { state, daysPaused } = pausedHit;
      const lastCitation = latestCitationByBook.get(state.bookId) || null;
      const sectionLabel =
        state.readingProgress?.trim() ||
        (state.currentPage > 0
          ? `Page ${state.currentPage}${state.totalPages > 0 ? ` of ${state.totalPages}` : ''}`
          : `${state.percentComplete}% mark`);

      const completedIds = scholarlyStates
        .filter((s) => s.percentComplete === 100 || s.status === 'Completed')
        .map((s) => s.bookId);
      const excludeIds = Array.from(new Set([state.bookId, ...completedIds]));

      const companionCandidates = await this.prisma.book.findMany({
        where: {
          id: { notIn: excludeIds },
          OR: [
            { category: state.book.category },
            ...(state.book.region ? [{ region: state.book.region }] : []),
            ...(state.book.era ? [{ era: state.book.era }] : []),
          ],
        },
        take: 18,
        orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          callNumber: true,
          era: true,
          region: true,
          availableCopies: true,
          totalCopies: true,
        },
      });

      const primerRegex = /\b(intro|introduction|guide|companion|primer|history|overview|essays|handbook|reader)\b/i;
      const companionBook =
        companionCandidates
          .slice()
          .sort((a, b) => {
            const scoreBook = (item: BridgeBookRef) => {
              let sc = 0;
              if (item.category === state.book.category) sc += 10;
              if (state.book.region && item.region === state.book.region) sc += 5;
              if (primerRegex.test(item.title)) sc += 8;
              if (item.availableCopies > 0) sc += 3;
              return sc;
            };
            return scoreBook(b) - scoreBook(a);
          })[0] || null;

      const warmupPrompts = buildUnstickingWarmupPrompts(state.book, sectionLabel, lastCitation);
      const librarianAiSeedPrompt = `Unsticking Companion Warm-Up: I paused "${state.book.title}" by ${state.book.author} around ${sectionLabel} (${state.percentComplete}%). Give me a concise 3-point recap of the core ideas up to this section and ask me 1 calm question to help me resume.`;

      unstickingCompanion = {
        bridgeType: 'UNSTICKING_COMPANION',
        pausedBook: {
          id: state.book.id,
          title: state.book.title,
          author: state.book.author,
          category: state.book.category,
          callNumber: state.book.callNumber,
          percentComplete: state.percentComplete,
          currentPage: state.currentPage,
          totalPages: state.totalPages,
          readingProgress: state.readingProgress,
        },
        daysPaused,
        lastCitation,
        companionBook,
        warmupPrompts,
        librarianAiSeedPrompt,
        cadenceNote: 'Quiet Re-Entry Slot · Max 1 active at a time, dismissible with one click.',
      };
    }

    // --- BRIDGE #2: YOUR UNWRITTEN SYLLABUS ---
    let unwrittenSyllabus: UnwrittenSyllabusBridge | null = null;
    const cluster = detectMarginaliaCluster(marginalia);

    if (cluster) {
      const anchor1 = cluster.anchorBooks[0];
      const anchor2 = cluster.anchorBooks[1];
      const annotatedBookIds = Array.from(new Set(marginalia.map((m) => m.bookId)));

      // Find 1 "Keystone" bridging volume the user has not annotated yet
      const keystoneCandidates = await this.prisma.book.findMany({
        where: {
          id: { notIn: annotatedBookIds },
          OR: [
            { category: cluster.primaryCategory },
            ...(cluster.primaryRegion ? [{ region: cluster.primaryRegion }] : []),
            ...cluster.sharedKeywords.slice(0, 2).map((kw) => ({
              title: { contains: kw, mode: 'insensitive' as const },
            })),
          ],
        },
        take: 16,
        orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          callNumber: true,
          era: true,
          region: true,
          availableCopies: true,
          totalCopies: true,
        },
      });

      let keystoneBook: BridgeBookRef | null = keystoneCandidates[0] || null;
      if (!keystoneBook) {
        keystoneBook = await this.prisma.book.findFirst({
          where: { id: { notIn: annotatedBookIds } },
          orderBy: { availableCopies: 'desc' },
          select: {
            id: true,
            title: true,
            author: true,
            category: true,
            callNumber: true,
            era: true,
            region: true,
            availableCopies: true,
            totalCopies: true,
          },
        });
      }

      if (keystoneBook) {
        const proposedFolioName = `Mini-Course: ${cluster.motifLabel}`.slice(0, 72);
        const alreadySavedAsFolio = folios.some((f) => {
          const ids = new Set(f.books.map((b) => b.bookId));
          return (
            f.name.toLowerCase() === proposedFolioName.toLowerCase() ||
            (ids.has(anchor1.book.id) && ids.has(anchor2.book.id) && ids.has(keystoneBook!.id))
          );
        });

        const weeks: UnwrittenSyllabusWeek[] = [
          {
            week: 1,
            role: 'ANCHOR_1',
            roleLabel: 'Week 1 · Primary Anchor (Already Annotated)',
            book: anchor1.book,
            sampleCitation: anchor1.sampleCitation,
            weeklyPrompt: `Revisit your marginalia at "${anchor1.sampleCitation}" and distill its central claim in 2 sentences.`,
          },
          {
            week: 2,
            role: 'ANCHOR_2',
            roleLabel: 'Week 2 · Counterpoint Anchor (Already Annotated)',
            book: anchor2.book,
            sampleCitation: anchor2.sampleCitation,
            weeklyPrompt: `Compare "${anchor2.sampleCitation}" in "${anchor2.book.title}" against Week 1 — where do the two authors agree or diverge?`,
          },
          {
            week: 3,
            role: 'KEYSTONE_BRIDGE',
            roleLabel: 'Week 3 · Keystone Bridging Volume (Catalog Discovery)',
            book: keystoneBook,
            sampleCitation: null,
            weeklyPrompt: `Read one focal chapter of "${keystoneBook.title}" to bridge both earlier works and capture a closing synthesis note in your Personal Dossier.`,
          },
        ];

        unwrittenSyllabus = {
          bridgeType: 'UNWRITTEN_SYLLABUS',
          motifLabel: cluster.motifLabel,
          clusterNoteCount: cluster.clusterNoteCount,
          distinctBooksAnnotated: cluster.distinctBooksAnnotated,
          proposedFolioName,
          proposedDescription: `Auto-assembled 3-week mini-course bridging your ${cluster.clusterNoteCount} marginalia notes across ${cluster.distinctBooksAnnotated} volumes with 1 catalog keystone work.`,
          weeks,
          alreadySavedAsFolio,
          cadenceNote:
            'Weekly Calm Digest Slot · Surfaces at most once per week with 1-click Folio creation.',
        };
      }
    }

    // --- BRIDGE #4: THE AFTERWORD LAB (24–72h+ Post-Completion Settling Window) ---
    let afterwordLab: AfterwordLabBridge | null = null;
    const afterwordHit = detectAfterwordCandidate(scholarlyStates, now);

    if (afterwordHit) {
      const { state, completedAt, hoursSinceCompletion, inIdealSettlingWindow } = afterwordHit;
      const savedNotesCount = noteCountByBook.get(state.bookId) || 0;
      const completedPillar = normalizeArchivePillar(state.book.category);

      const completedOrPausedIds = Array.from(
        new Set([
          state.bookId,
          ...scholarlyStates
            .filter((s) => s.percentComplete === 100 || s.status === 'Completed')
            .map((s) => s.bookId),
        ])
      );

      // Select 1 contrasting / broadening companion book (different era, region, or neighboring lens)
      const contrastCandidates = await this.prisma.book.findMany({
        where: {
          id: { notIn: completedOrPausedIds },
          OR: [
            ...(state.book.era ? [{ era: { not: state.book.era } }] : []),
            ...(state.book.region ? [{ region: { not: state.book.region } }] : []),
            { category: { not: state.book.category } },
          ],
        },
        take: 16,
        orderBy: [{ availableCopies: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          callNumber: true,
          era: true,
          region: true,
          availableCopies: true,
          totalCopies: true,
        },
      });

      const contrastingBook =
        contrastCandidates
          .slice()
          .sort((a, b) => {
            const scoreContrast = (item: BridgeBookRef) => {
              let sc = 0;
              // Same broad pillar OR different category gives meaningful dialogue without being random
              if (normalizeArchivePillar(item.category) === completedPillar && item.category !== state.book.category) {
                sc += 14;
              } else if (item.category !== state.book.category) {
                sc += 8;
              }
              if (state.book.era && item.era && item.era !== state.book.era) sc += 6;
              if (state.book.region && item.region && item.region !== state.book.region) sc += 6;
              if (item.availableCopies > 0) sc += 4;
              return sc;
            };
            return scoreContrast(b) - scoreContrast(a);
          })[0] || null;

      const thesisPrompt =
        savedNotesCount > 0
          ? `Distill your ${savedNotesCount} saved marginalia note${savedNotesCount === 1 ? '' : 's'} from "${state.book.title}" into one 2-sentence thesis for your Personal Study Dossier — and name one assumption ${state.book.author} leaves untested.`
          : `Now that "${state.book.title}" has settled for ${Math.floor(hoursSinceCompletion / 24)} day(s), write a 2-sentence synthesis of what stayed with you and one counter-perspective worth testing next.`;

      const debateSeedPrompt = contrastingBook
        ? `Afterword Lab Debate: I finished "${state.book.title}" by ${state.book.author} (${state.book.category}). Challenge its central premise using a contrasting lens inspired by "${contrastingBook.title}" by ${contrastingBook.author}, and give me 2 seminar questions for a 15-minute Study Pod discussion.`
        : `Afterword Lab Debate: I finished "${state.book.title}" by ${state.book.author} (${state.book.category}). Offer a respectful counter-argument to its core thesis and 2 seminar questions for a 15-minute synthesis session.`;

      afterwordLab = {
        bridgeType: 'AFTERWORD_LAB',
        completedBook: {
          id: state.book.id,
          title: state.book.title,
          author: state.book.author,
          category: state.book.category,
          callNumber: state.book.callNumber,
          era: state.book.era,
          region: state.book.region,
          completedAt: completedAt.toISOString(),
        },
        hoursSinceCompletion,
        inIdealSettlingWindow,
        savedNotesCount,
        contrastingBook,
        synthesisExercise: {
          durationLabel: '15-Minute Applied Synthesis',
          thesisPrompt,
          debateSeedPrompt,
        },
        cadenceNote:
          'Settling-Window Delivery (24–72h+ post-completion) · Never interrupts the moment you finish.',
      };
    }

    return {
      evaluatedAt: now.toISOString(),
      maxSlotsPerSurface: 1,
      unstickingCompanion,
      unwrittenSyllabus,
      afterwordLab,
    };
  }
}

export const recommendationService = new RecommendationService();
