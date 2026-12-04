import { BookingStatus, BorrowStatus, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';

/**
 * Silent Slow-Pacing Evaluator (1+1=3 Mechanics)
 *
 * Evaluates four calm, anti-rush progression mechanics passively from existing
 * AthenaLib study records (MarginaliaNote, ScholarlyState, Folio, Booking,
 * ReadingList, Review, BorrowRequest) with zero notification spam or extra user forms:
 *
 * 1. The Brass Astrolabe  — 72-hour maturation window + Orbital Compounding (2x credit)
 * 2. The Vellum Kiln      — 3-stage curing quests (max 1 stage/day, max 2 active quests)
 * 3. The Quiet Lantern    — Graceful weekly continuity, Lantern Wicks, 100 XP/day soft cap
 * 4. Commonplace Keychain — Depth-gated Primary Text Keys (3+ distinct >=40-char notes
 *                           across 2+ sessions) unlocking Curator's Comparative Seminar
 */

export const PACING_CONSTANTS = {
  ASTROLABE_MATURATION_HOURS: 72,
  ASTROLABE_IDEAL_WINDOW_DAYS: 7,
  ASTROLABE_COMPOUND_XP: 30,

  KILN_MAX_ACTIVE_QUESTS: 2,
  KILN_MAX_STAGES_PER_DAY: 1,

  LANTERN_DAILY_PASSIVE_XP_CAP: 100,
  LANTERN_MAX_WICKS: 3,

  KEYCHAIN_MIN_NOTE_CHARS: 40,
  KEYCHAIN_REQUIRED_NOTES: 3,
  KEYCHAIN_REQUIRED_SESSIONS: 2,
  KEYCHAIN_REQUIRED_PILLARS: 2,
} as const;

export interface PacingNoteInput {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCategory: string;
  bookCallNumber: string | null;
  citation: string;
  note: string;
  createdAt: Date;
}

export interface PacingScholarlyStateInput {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCategory: string;
  bookCallNumber: string | null;
  status: string;
  percentComplete: number;
  updatedAt: Date;
  completedAt: Date | null;
}

export interface PacingFolioInput {
  id: string;
  name: string;
  createdAt: Date;
  books: Array<{
    bookId: string;
    addedAt: Date;
  }>;
}

export interface PacingReadingListInput {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCategory: string;
  bookCallNumber: string | null;
  createdAt: Date;
}

export interface PacingBorrowInput {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCategory: string;
  bookCallNumber: string | null;
  requestDate: Date;
}

export interface PacingReviewInput {
  bookId: string;
  createdAt: Date;
}

export interface PacingBookingInput {
  id: string;
  createdAt: Date;
  bookingDate: Date;
}

export interface AstrolabeReadyItem {
  bookId: string;
  bookTitle: string;
  callNumber: string | null;
  citation: string;
  maturedDays: number;
  inIdealWindow: boolean;
}

export interface BrassAstrolabeReport {
  orbitalRank: string;
  seededSessions: number;
  orbitingCount: number;
  readyForReviewCount: number;
  compoundedOrbits: number;
  compoundingBonusXp: number;
  nextMaturationHours: number | null;
  readyItems: AstrolabeReadyItem[];
  guardrailNote: string;
}

export interface KilnQuestItem {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  category: string;
  callNumber: string | null;
  rawStageReached: number;
  effectiveStage: number;
  stageLabel: string;
  curingLockedUntilTomorrow: boolean;
  statusNote: string;
}

export interface KilnFiredSeal {
  bookId: string;
  bookTitle: string;
  category: string;
  callNumber: string | null;
  firedAt: string;
}

export interface VellumKilnReport {
  activeQuests: KilnQuestItem[];
  queuedCount: number;
  firedSeals: KilnFiredSeal[];
  firedCount: number;
  maxActiveQuests: number;
  guardrailNote: string;
}

export type LanternState = 'BRIGHT' | 'WARM' | 'PROTECTED' | 'DIMMING' | 'RESTING';

export interface QuietLanternReport {
  state: LanternState;
  stateLabel: string;
  standingTitle: string;
  distinctActiveWeeks: number;
  wicksEarned: number;
  wicksUsed: number;
  wicksHeld: number;
  maxWicks: number;
  todayPassiveXp: number;
  dailyPassiveXpCap: number;
  dailyCeilingReached: boolean;
  daysSinceLastActivity: number | null;
  guardrailNote: string;
}

export interface ForgedPrimaryKey {
  keyCode: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  category: string;
  pillar: string;
  callNumber: string | null;
  qualifyingNotes: number;
  distinctSessions: number;
  forgedAt: string;
}

export interface InProgressKeyItem {
  bookId: string;
  bookTitle: string;
  pillar: string;
  qualifyingNotes: number;
  requiredNotes: number;
  distinctSessions: number;
  requiredSessions: number;
}

export interface CommonplaceKeychainReport {
  forgedKeys: ForgedPrimaryKey[];
  inProgressKeys: InProgressKeyItem[];
  distinctPillars: string[];
  comparativeSeminarUnlocked: boolean;
  comparativePrompt: string | null;
  guardrailNote: string;
}

export interface SlowPacingSummary {
  evaluatedAt: string;
  silentMode: true;
  brassAstrolabe: BrassAstrolabeReport;
  vellumKiln: VellumKilnReport;
  quietLantern: QuietLanternReport;
  commonplaceKeychain: CommonplaceKeychainReport;
}

function toUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toUtcWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function daysBetweenUtc(earlier: Date, later: Date): number {
  const start = Date.UTC(earlier.getUTCFullYear(), earlier.getUTCMonth(), earlier.getUTCDate());
  const end = Date.UTC(later.getUTCFullYear(), later.getUTCMonth(), later.getUTCDate());
  return Math.max(0, Math.floor((end - start) / 86400000));
}

function hoursBetween(earlier: Date, later: Date): number {
  return Math.max(0, (later.getTime() - earlier.getTime()) / 3600000);
}

export function normalizeArchivePillar(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('music') || lower.includes('instrument') || lower.includes('dance')) {
    return 'Sonic & Performing Arts';
  }
  if (lower.includes('art') || lower.includes('textile') || lower.includes('architecture')) {
    return 'Visual & Material Culture';
  }
  if (lower.includes('african') || lower.includes('africa')) {
    return 'African Heritage & Letters';
  }
  if (lower.includes('philosophy') || lower.includes('classic') || lower.includes('ethics')) {
    return 'Philosophy & Classics';
  }
  if (lower.includes('history') || lower.includes('ancient') || lower.includes('biography')) {
    return 'History & Provenance';
  }
  if (lower.includes('science') || lower.includes('tech') || lower.includes('math')) {
    return 'Sciences & Systems';
  }
  return category.trim() || 'General Archive';
}

function isFeaturedArchiveCategory(category: string): boolean {
  const lower = category.toLowerCase();
  return (
    lower.includes('african') ||
    lower.includes('africa') ||
    lower.includes('classic') ||
    lower.includes('philosophy') ||
    lower.includes('history') ||
    lower.includes('music') ||
    lower.includes('art')
  );
}

function resolveOrbitalRank(compoundedOrbits: number): string {
  if (compoundedOrbits >= 8) return 'Master of the Astrolabe';
  if (compoundedOrbits >= 4) return 'Keeper of Orbits';
  if (compoundedOrbits >= 1) return 'Celestial Cartographer';
  return 'Apprentice Observer';
}

function resolveLanternStanding(distinctActiveWeeks: number): string {
  if (distinctActiveWeeks >= 8) return 'Perennial Archivist';
  if (distinctActiveWeeks >= 4) return 'Seasonal Scholar';
  if (distinctActiveWeeks >= 2) return 'Steady Reader';
  return 'Kindled Reader';
}

/**
 * 1. The Brass Astrolabe — Slow-Orbit Knowledge Compounding
 */
export function evaluateBrassAstrolabe(
  notes: PacingNoteInput[],
  folios: PacingFolioInput[],
  reviews: PacingReviewInput[],
  now: Date = new Date()
): BrassAstrolabeReport {
  const sessionDays = new Set(notes.map((n) => toUtcDayKey(n.createdAt)));
  const notesByBook = new Map<string, PacingNoteInput[]>();
  for (const n of notes) {
    const arr = notesByBook.get(n.bookId) || [];
    arr.push(n);
    notesByBook.set(n.bookId, arr);
  }

  const folioAddedByBook = new Map<string, Date[]>();
  for (const f of folios) {
    for (const fb of f.books) {
      const arr = folioAddedByBook.get(fb.bookId) || [];
      arr.push(fb.addedAt);
      folioAddedByBook.set(fb.bookId, arr);
    }
  }

  const reviewByBook = new Map<string, Date>();
  for (const r of reviews) {
    const existing = reviewByBook.get(r.bookId);
    if (!existing || r.createdAt > existing) {
      reviewByBook.set(r.bookId, r.createdAt);
    }
  }

  let orbitingCount = 0;
  let compoundedOrbits = 0;
  let nextMaturationHours: number | null = null;
  const readyItems: AstrolabeReadyItem[] = [];

  for (const [bookId, bookNotes] of notesByBook.entries()) {
    const sorted = [...bookNotes].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const earliest = sorted[0];
    const latest = sorted[sorted.length - 1];
    const ageHours = hoursBetween(earliest.createdAt, now);

    // Check if the member returned to this work >= 72h after seeding an insight
    const returnNoteCompounded =
      sorted.length >= 2 &&
      hoursBetween(earliest.createdAt, latest.createdAt) >=
        PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS;

    const folioDates = folioAddedByBook.get(bookId) || [];
    const folioCompounded =
      ageHours >= PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS &&
      folioDates.some(
        (d) =>
          hoursBetween(earliest.createdAt, d) >= PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS ||
          (d <= earliest.createdAt &&
            ageHours >= PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS &&
            reviewByBook.has(bookId))
      );

    const reviewDate = reviewByBook.get(bookId);
    const reviewCompounded =
      !!reviewDate &&
      hoursBetween(earliest.createdAt, reviewDate) >=
        PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS;

    if (returnNoteCompounded || folioCompounded || reviewCompounded) {
      compoundedOrbits += 1;
    } else if (ageHours < PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS) {
      orbitingCount += 1;
      const remaining = Math.ceil(PACING_CONSTANTS.ASTROLABE_MATURATION_HOURS - ageHours);
      if (nextMaturationHours === null || remaining < nextMaturationHours) {
        nextMaturationHours = remaining;
      }
    } else {
      const maturedDays = Math.floor(ageHours / 24);
      readyItems.push({
        bookId,
        bookTitle: earliest.bookTitle,
        callNumber: earliest.bookCallNumber,
        citation: earliest.citation,
        maturedDays,
        inIdealWindow: maturedDays <= PACING_CONSTANTS.ASTROLABE_IDEAL_WINDOW_DAYS,
      });
    }
  }

  readyItems.sort((a, b) => {
    if (a.inIdealWindow !== b.inIdealWindow) return a.inIdealWindow ? -1 : 1;
    return a.maturedDays - b.maturedDays;
  });

  return {
    orbitalRank: resolveOrbitalRank(compoundedOrbits),
    seededSessions: sessionDays.size,
    orbitingCount,
    readyForReviewCount: readyItems.length,
    compoundedOrbits,
    compoundingBonusXp: compoundedOrbits * PACING_CONSTANTS.ASTROLABE_COMPOUND_XP,
    nextMaturationHours,
    readyItems: readyItems.slice(0, 3),
    guardrailNote:
      '72-hour maturation window active — insights compound (2x credit) only after returning across separate days.',
  };
}

/**
 * 2. The Vellum Kiln — Curing Quest Slots (1 stage/day cap, max 2 active)
 */
export function evaluateVellumKiln(
  inputs: {
    scholarlyStates: PacingScholarlyStateInput[];
    readingList: PacingReadingListInput[];
    borrows: PacingBorrowInput[];
    notes: PacingNoteInput[];
    folios: PacingFolioInput[];
    reviews: PacingReviewInput[];
  },
  now: Date = new Date()
): VellumKilnReport {
  type BookCandidate = {
    bookId: string;
    bookTitle: string;
    bookAuthor: string;
    category: string;
    callNumber: string | null;
    stage1Date: Date;
    priorityScore: number;
  };

  const candidates = new Map<string, BookCandidate>();

  const registerCandidate = (
    bookId: string,
    bookTitle: string,
    bookAuthor: string,
    category: string,
    callNumber: string | null,
    date: Date,
    bonusPriority: number
  ) => {
    const featuredBonus = isFeaturedArchiveCategory(category) ? 10 : 0;
    const existing = candidates.get(bookId);
    if (!existing) {
      candidates.set(bookId, {
        bookId,
        bookTitle,
        bookAuthor,
        category,
        callNumber,
        stage1Date: date,
        priorityScore: featuredBonus + bonusPriority,
      });
    } else {
      if (date < existing.stage1Date) existing.stage1Date = date;
      existing.priorityScore = Math.max(existing.priorityScore, featuredBonus + bonusPriority);
    }
  };

  for (const s of inputs.scholarlyStates) {
    if (s.status !== 'Shelved' || s.percentComplete > 0) {
      registerCandidate(
        s.bookId,
        s.bookTitle,
        s.bookAuthor,
        s.bookCategory,
        s.bookCallNumber,
        s.updatedAt,
        5
      );
    }
  }
  for (const r of inputs.readingList) {
    registerCandidate(
      r.bookId,
      r.bookTitle,
      r.bookAuthor,
      r.bookCategory,
      r.bookCallNumber,
      r.createdAt,
      2
    );
  }
  for (const b of inputs.borrows) {
    registerCandidate(
      b.bookId,
      b.bookTitle,
      b.bookAuthor,
      b.bookCategory,
      b.bookCallNumber,
      b.requestDate,
      4
    );
  }

  const notesByBook = new Map<string, PacingNoteInput[]>();
  for (const n of inputs.notes) {
    const arr = notesByBook.get(n.bookId) || [];
    arr.push(n);
    notesByBook.set(n.bookId, arr);
  }

  // Books paired with at least 1 companion work inside a Folio
  const pairedFolioDateByBook = new Map<string, Date>();
  for (const f of inputs.folios) {
    if (f.books.length >= 2) {
      for (const fb of f.books) {
        const existing = pairedFolioDateByBook.get(fb.bookId);
        if (!existing || fb.addedAt < existing) {
          pairedFolioDateByBook.set(fb.bookId, fb.addedAt);
        }
      }
    }
  }

  const stateByBook = new Map(inputs.scholarlyStates.map((s) => [s.bookId, s]));
  const reviewByBook = new Map(inputs.reviews.map((r) => [r.bookId, r.createdAt]));

  const STAGE_LABELS = [
    'Unstarted',
    'Stage 1 · First Encounter',
    'Stage 2 · Mid-Work Marginalia',
    'Stage 3 · Cross-Shelf Pairing',
  ];

  const firedSeals: KilnFiredSeal[] = [];
  const activeCandidates: Array<{ quest: KilnQuestItem; priorityScore: number; recency: number }> =
    [];

  for (const cand of candidates.values()) {
    const bookNotes = (notesByBook.get(cand.bookId) || [])
      .slice()
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    // Distinct citations for Stage 2
    const seenCitations = new Set<string>();
    const distinctNotes: PacingNoteInput[] = [];
    for (const n of bookNotes) {
      const key = n.citation.trim().toLowerCase();
      if (key && !seenCitations.has(key)) {
        seenCitations.add(key);
        distinctNotes.push(n);
      }
    }

    const stage2Date = distinctNotes.length >= 2 ? distinctNotes[1].createdAt : null;

    // Stage 3: Cross-shelf pairing in a Folio (>=2 books) OR Completed + Reviewed
    let stage3Date: Date | null = pairedFolioDateByBook.get(cand.bookId) || null;
    const st = stateByBook.get(cand.bookId);
    const revDate = reviewByBook.get(cand.bookId);
    if (!stage3Date && st && (st.percentComplete === 100 || st.status === 'Completed') && revDate) {
      stage3Date = revDate;
    }

    const rawStageReached = stage3Date && stage2Date ? 3 : stage2Date ? 2 : 1;

    // Pacing guardrail: at most 1 stage advancement per elapsed calendar day since Stage 1
    // (Day 0 = max Stage 1, Day 1 = max Stage 2, Day 2+ = max Stage 3)
    const elapsedDaysSinceStart = daysBetweenUtc(cand.stage1Date, now);
    const maxAllowedStageToday = Math.min(3, 1 + elapsedDaysSinceStart);
    const effectiveStage = Math.min(rawStageReached, maxAllowedStageToday);
    const curingLockedUntilTomorrow = rawStageReached > effectiveStage;

    if (effectiveStage === 3) {
      const firedDate = stage3Date || now;
      firedSeals.push({
        bookId: cand.bookId,
        bookTitle: cand.bookTitle,
        category: cand.category,
        callNumber: cand.callNumber,
        firedAt: firedDate.toISOString(),
      });
    } else {
      let statusNote: string;
      if (curingLockedUntilTomorrow) {
        statusNote = `Stage ${rawStageReached} recorded — curing quietly until tomorrow (1 stage/day guardrail).`;
      } else if (effectiveStage === 1) {
        statusNote =
          distinctNotes.length === 1
            ? '1 of 2 distinct citations recorded for Stage 2.'
            : 'Add 2 distinct marginalia citations to enter Stage 2.';
      } else {
        statusNote = 'Pair this volume with a companion text in any Folio to fire its Archival Seal.';
      }

      activeCandidates.push({
        quest: {
          bookId: cand.bookId,
          bookTitle: cand.bookTitle,
          bookAuthor: cand.bookAuthor,
          category: cand.category,
          callNumber: cand.callNumber,
          rawStageReached,
          effectiveStage,
          stageLabel: STAGE_LABELS[effectiveStage],
          curingLockedUntilTomorrow,
          statusNote,
        },
        priorityScore: cand.priorityScore + effectiveStage * 6,
        recency: (stage2Date || cand.stage1Date).getTime(),
      });
    }
  }

  activeCandidates.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return b.recency - a.recency;
  });

  firedSeals.sort((a, b) => b.firedAt.localeCompare(a.firedAt));

  const activeQuests = activeCandidates
    .slice(0, PACING_CONSTANTS.KILN_MAX_ACTIVE_QUESTS)
    .map((c) => c.quest);
  const queuedCount = Math.max(0, activeCandidates.length - activeQuests.length);

  return {
    activeQuests,
    queuedCount,
    firedSeals,
    firedCount: firedSeals.length,
    maxActiveQuests: PACING_CONSTANTS.KILN_MAX_ACTIVE_QUESTS,
    guardrailNote:
      'Max 2 active curing quests & 1 stage per calendar day — prevents checklist rush.',
  };
}

/**
 * 3. The Quiet Lantern — Graceful Continuity vs. Punitive Streaks
 */
export function evaluateQuietLantern(
  inputs: {
    activityTimestamps: Date[];
    todayPassiveActionCount: number;
    confirmedBookingsCount: number;
    completedFoliosCount: number;
  },
  now: Date = new Date()
): QuietLanternReport {
  const cutoff84Days = new Date(now.getTime() - 84 * 86400000);
  const recentTimestamps = inputs.activityTimestamps.filter((d) => d >= cutoff84Days && d <= now);

  const distinctWeeks = new Set(recentTimestamps.map((d) => toUtcWeekKey(d)));
  const distinctActiveWeeks = distinctWeeks.size;

  const latestActivity =
    inputs.activityTimestamps.length > 0
      ? inputs.activityTimestamps.reduce((max, cur) => (cur > max ? cur : max))
      : null;

  const daysSinceLastActivity = latestActivity ? daysBetweenUtc(latestActivity, now) : null;

  // Lantern Wicks earned from bookings + multi-book folios
  const totalWicksEarned = inputs.confirmedBookingsCount + inputs.completedFoliosCount;
  const wicksEarned = Math.min(PACING_CONSTANTS.LANTERN_MAX_WICKS, totalWicksEarned);

  // If member rested 2–4 days, 1 wick silently cushions continuity without resetting rhythm
  const restingGapNeedsWick =
    daysSinceLastActivity !== null && daysSinceLastActivity >= 2 && daysSinceLastActivity <= 4;
  const wicksUsed = restingGapNeedsWick && wicksEarned > 0 ? 1 : 0;
  const wicksHeld = Math.max(0, wicksEarned - wicksUsed);

  let state: LanternState;
  let stateLabel: string;
  if (daysSinceLastActivity === null) {
    state = 'RESTING';
    stateLabel = 'Unlit — log 2 pages or 1 note to kindle';
  } else if (daysSinceLastActivity <= 1) {
    state = 'BRIGHT';
    stateLabel = 'Lantern burning steadily';
  } else if (restingGapNeedsWick && wicksUsed > 0) {
    state = 'PROTECTED';
    stateLabel = 'Rhythm preserved by a Lantern Wick';
  } else if (daysSinceLastActivity <= 4) {
    state = 'WARM';
    stateLabel = 'Glowing gently — return when ready';
  } else if (daysSinceLastActivity <= 10) {
    state = 'DIMMING';
    stateLabel = 'Resting low — any 2-page check-in rekindles';
  } else {
    state = 'RESTING';
    stateLabel = 'Quietly resting — no penalty on return';
  }

  // Daily soft cap on passive actions (15 XP per passive action, capped at 100 XP/day)
  const rawTodayPassiveXp = Math.max(0, inputs.todayPassiveActionCount) * 15;
  const todayPassiveXp = Math.min(
    PACING_CONSTANTS.LANTERN_DAILY_PASSIVE_XP_CAP,
    rawTodayPassiveXp
  );
  const dailyCeilingReached = rawTodayPassiveXp >= PACING_CONSTANTS.LANTERN_DAILY_PASSIVE_XP_CAP;

  return {
    state,
    stateLabel,
    standingTitle: resolveLanternStanding(distinctActiveWeeks),
    distinctActiveWeeks,
    wicksEarned,
    wicksUsed,
    wicksHeld,
    maxWicks: PACING_CONSTANTS.LANTERN_MAX_WICKS,
    todayPassiveXp,
    dailyPassiveXpCap: PACING_CONSTANTS.LANTERN_DAILY_PASSIVE_XP_CAP,
    dailyCeilingReached,
    daysSinceLastActivity,
    guardrailNote: dailyCeilingReached
      ? 'Daily mastery ceiling reached (100/100 XP) — step away and let your reading settle.'
      : '100 XP/day soft cap on passive actions — standing grows across distinct weeks, never Day-1 clicks.',
  };
}

/**
 * 4. The Commonplace Keychain — Depth-Gated Unlocks & Comparative Seminar
 */
export function evaluateCommonplaceKeychain(
  notes: PacingNoteInput[]
): CommonplaceKeychainReport {
  const byBook = new Map<string, PacingNoteInput[]>();
  for (const n of notes) {
    const arr = byBook.get(n.bookId) || [];
    arr.push(n);
    byBook.set(n.bookId, arr);
  }

  const forgedKeys: ForgedPrimaryKey[] = [];
  const inProgressKeys: InProgressKeyItem[] = [];

  for (const [bookId, bookNotes] of byBook.entries()) {
    const sorted = [...bookNotes].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const sample = sorted[0];
    const pillar = normalizeArchivePillar(sample.bookCategory);

    // Guardrail: >= 40 chars, distinct citation anchors, non-duplicate normalized text
    const seenCitations = new Set<string>();
    const seenTexts = new Set<string>();
    const qualifying: PacingNoteInput[] = [];

    for (const n of sorted) {
      const cleanText = n.note.trim().replace(/\s+/g, ' ');
      const normalizedText = cleanText.toLowerCase();
      const normalizedCitation = n.citation.trim().toLowerCase();

      if (cleanText.length < PACING_CONSTANTS.KEYCHAIN_MIN_NOTE_CHARS) continue;
      if (!normalizedCitation || seenCitations.has(normalizedCitation)) continue;
      if (seenTexts.has(normalizedText)) continue;

      seenCitations.add(normalizedCitation);
      seenTexts.add(normalizedText);
      qualifying.push(n);
    }

    const distinctSessionDays = new Set(qualifying.map((n) => toUtcDayKey(n.createdAt)));

    if (
      qualifying.length >= PACING_CONSTANTS.KEYCHAIN_REQUIRED_NOTES &&
      distinctSessionDays.size >= PACING_CONSTANTS.KEYCHAIN_REQUIRED_SESSIONS
    ) {
      const codeSuffix = sample.bookCallNumber
        ? sample.bookCallNumber.replace(/\s+/g, '-')
        : bookId.slice(0, 6).toUpperCase();
      forgedKeys.push({
        keyCode: `KEY-${codeSuffix}`,
        bookId,
        bookTitle: sample.bookTitle,
        bookAuthor: sample.bookAuthor,
        category: sample.bookCategory,
        pillar,
        callNumber: sample.bookCallNumber,
        qualifyingNotes: qualifying.length,
        distinctSessions: distinctSessionDays.size,
        forgedAt: qualifying[qualifying.length - 1].createdAt.toISOString(),
      });
    } else if (qualifying.length > 0) {
      inProgressKeys.push({
        bookId,
        bookTitle: sample.bookTitle,
        pillar,
        qualifyingNotes: qualifying.length,
        requiredNotes: PACING_CONSTANTS.KEYCHAIN_REQUIRED_NOTES,
        distinctSessions: distinctSessionDays.size,
        requiredSessions: PACING_CONSTANTS.KEYCHAIN_REQUIRED_SESSIONS,
      });
    }
  }

  forgedKeys.sort((a, b) => b.forgedAt.localeCompare(a.forgedAt));
  inProgressKeys.sort((a, b) => {
    if (b.qualifyingNotes !== a.qualifyingNotes) return b.qualifyingNotes - a.qualifyingNotes;
    return b.distinctSessions - a.distinctSessions;
  });

  const distinctPillars = Array.from(new Set(forgedKeys.map((k) => k.pillar)));
  const comparativeSeminarUnlocked =
    distinctPillars.length >= PACING_CONSTANTS.KEYCHAIN_REQUIRED_PILLARS;

  let comparativePrompt: string | null = null;
  if (comparativeSeminarUnlocked) {
    const firstKey = forgedKeys[0];
    const secondKey = forgedKeys.find((k) => k.pillar !== firstKey.pillar) || forgedKeys[1];
    if (firstKey && secondKey) {
      comparativePrompt = `Curator's Comparative Seminar: Compare primary themes across "${firstKey.bookTitle}" (${firstKey.pillar}) and "${secondKey.bookTitle}" (${secondKey.pillar}), synthesizing my saved marginalia and recommending a bridging archive work.`;
    }
  }

  return {
    forgedKeys,
    inProgressKeys: inProgressKeys.slice(0, 3),
    distinctPillars,
    comparativeSeminarUnlocked,
    comparativePrompt,
    guardrailNote:
      'Keys require 3+ non-duplicate notes (>=40 chars) on distinct citations across at least 2 separate days.',
  };
}

export class PacingService {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async evaluateForUser(userId: string, now: Date = new Date()): Promise<SlowPacingSummary> {
    const [notes, scholarlyStates, folios, readingList, borrows, reviews, bookings, gamification] =
      await Promise.all([
        this.prisma.marginaliaNote.findMany({
          where: { userId },
          include: {
            book: {
              select: {
                title: true,
                author: true,
                category: true,
                callNumber: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.scholarlyState.findMany({
          where: { userId },
          include: {
            book: {
              select: {
                title: true,
                author: true,
                category: true,
                callNumber: true,
              },
            },
          },
        }),
        this.prisma.folio.findMany({
          where: { userId },
          include: {
            books: {
              select: {
                bookId: true,
                addedAt: true,
              },
            },
          },
        }),
        this.prisma.readingList.findMany({
          where: { userId },
          include: {
            book: {
              select: {
                title: true,
                author: true,
                category: true,
                callNumber: true,
              },
            },
          },
        }),
        this.prisma.borrowRequest.findMany({
          where: {
            userId,
            status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED, BorrowStatus.RETURNED] },
          },
          include: {
            book: {
              select: {
                title: true,
                author: true,
                category: true,
                callNumber: true,
              },
            },
          },
        }),
        this.prisma.review.findMany({
          where: { userId },
          select: { bookId: true, createdAt: true },
        }),
        this.prisma.booking.findMany({
          where: { userId, status: BookingStatus.CONFIRMED },
          select: { id: true, createdAt: true, bookingDate: true },
        }),
        this.prisma.userGamification.findUnique({
          where: { userId },
          select: { lastActivityDate: true },
        }),
      ]);

    const noteInputs: PacingNoteInput[] = notes.map((n) => ({
      id: n.id,
      bookId: n.bookId,
      bookTitle: n.book.title,
      bookAuthor: n.book.author,
      bookCategory: n.book.category,
      bookCallNumber: n.book.callNumber,
      citation: n.citation,
      note: n.note,
      createdAt: n.createdAt,
    }));

    const stateInputs: PacingScholarlyStateInput[] = scholarlyStates.map((s) => ({
      bookId: s.bookId,
      bookTitle: s.book.title,
      bookAuthor: s.book.author,
      bookCategory: s.book.category,
      bookCallNumber: s.book.callNumber,
      status: s.status,
      percentComplete: s.percentComplete,
      updatedAt: s.updatedAt,
      completedAt: s.completedAt,
    }));

    const folioInputs: PacingFolioInput[] = folios.map((f) => ({
      id: f.id,
      name: f.name,
      createdAt: f.createdAt,
      books: f.books.map((fb) => ({ bookId: fb.bookId, addedAt: fb.addedAt })),
    }));

    const readingListInputs: PacingReadingListInput[] = readingList.map((r) => ({
      bookId: r.bookId,
      bookTitle: r.book.title,
      bookAuthor: r.book.author,
      bookCategory: r.book.category,
      bookCallNumber: r.book.callNumber,
      createdAt: r.createdAt,
    }));

    const borrowInputs: PacingBorrowInput[] = borrows.map((b) => ({
      bookId: b.bookId,
      bookTitle: b.book.title,
      bookAuthor: b.book.author,
      bookCategory: b.book.category,
      bookCallNumber: b.book.callNumber,
      requestDate: b.requestDate,
    }));

    const reviewInputs: PacingReviewInput[] = reviews.map((r) => ({
      bookId: r.bookId,
      createdAt: r.createdAt,
    }));

    const todayKey = toUtcDayKey(now);
    const todayPassiveActionCount =
      noteInputs.filter((n) => toUtcDayKey(n.createdAt) === todayKey).length +
      stateInputs.filter((s) => toUtcDayKey(s.updatedAt) === todayKey).length +
      readingListInputs.filter((r) => toUtcDayKey(r.createdAt) === todayKey).length;

    const activityTimestamps: Date[] = [
      ...noteInputs.map((n) => n.createdAt),
      ...stateInputs.map((s) => s.updatedAt),
      ...readingListInputs.map((r) => r.createdAt),
      ...borrowInputs.map((b) => b.requestDate),
      ...reviewInputs.map((r) => r.createdAt),
      ...bookings.map((b) => b.createdAt),
      ...(gamification?.lastActivityDate ? [gamification.lastActivityDate] : []),
    ];

    const completedFoliosCount = folioInputs.filter((f) => f.books.length >= 2).length;

    const brassAstrolabe = evaluateBrassAstrolabe(noteInputs, folioInputs, reviewInputs, now);
    const vellumKiln = evaluateVellumKiln(
      {
        scholarlyStates: stateInputs,
        readingList: readingListInputs,
        borrows: borrowInputs,
        notes: noteInputs,
        folios: folioInputs,
        reviews: reviewInputs,
      },
      now
    );
    const quietLantern = evaluateQuietLantern(
      {
        activityTimestamps,
        todayPassiveActionCount,
        confirmedBookingsCount: bookings.length,
        completedFoliosCount,
      },
      now
    );
    const commonplaceKeychain = evaluateCommonplaceKeychain(noteInputs);

    return {
      evaluatedAt: now.toISOString(),
      silentMode: true,
      brassAstrolabe,
      vellumKiln,
      quietLantern,
      commonplaceKeychain,
    };
  }
}

export const pacingService = new PacingService();
