import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import {
  evaluateBrassAstrolabe,
  evaluateCommonplaceKeychain,
  evaluateQuietLantern,
  evaluateVellumKiln,
  PacingNoteInput,
  PacingService,
} from '../../src/services/pacing.service';

const makeNote = (overrides: Partial<PacingNoteInput>): PacingNoteInput => ({
  id: 'n1',
  bookId: 'b1',
  bookTitle: 'Kora Traditions of Mali',
  bookAuthor: 'Eric Charry',
  bookCategory: 'African Instruments',
  bookCallNumber: 'AFR-INS-05002',
  citation: 'Ch. 1, p. 12',
  note: 'Detailed reflection on how the 21-string kora bridge preserves oral tuning lineages across generations.',
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
  ...overrides,
});

describe('Silent Slow-Pacing Evaluator (4 Calm 1+1=3 Mechanics)', () => {
  const now = new Date('2026-12-05T12:00:00.000Z');

  describe('1. The Brass Astrolabe (72-hour maturation + Orbital Compounding)', () => {
    it('enforces the 72-hour guardrail so same-day note bursts count as 1 orbiting session', () => {
      const recentNotes = [
        makeNote({ id: 'n1', citation: 'p. 10', createdAt: new Date('2026-12-05T08:00:00.000Z') }),
        makeNote({ id: 'n2', citation: 'p. 14', createdAt: new Date('2026-12-05T09:00:00.000Z') }),
        makeNote({ id: 'n3', citation: 'p. 18', createdAt: new Date('2026-12-05T10:00:00.000Z') }),
      ];

      const report = evaluateBrassAstrolabe(recentNotes, [], [], now);

      expect(report.seededSessions).toBe(1);
      expect(report.orbitingCount).toBe(1);
      expect(report.compoundedOrbits).toBe(0);
      expect(report.readyForReviewCount).toBe(0);
      expect(report.nextMaturationHours).toBeGreaterThan(60);
    });

    it('marks insights matured >=72h as ready for orbital review and triggers 2x compounding when revisited after 72h', () => {
      const notes = [
        // Book 1: seeded 4 days ago, not yet revisited -> Ready for review
        makeNote({
          id: 'n1',
          bookId: 'b1',
          bookTitle: 'Kora Traditions of Mali',
          createdAt: new Date('2026-12-01T10:00:00.000Z'),
        }),
        // Book 2: seeded 6 days ago, revisited 4 days later -> Compounded Orbit!
        makeNote({
          id: 'n2',
          bookId: 'b2',
          bookTitle: 'Nicomachean Ethics',
          bookCategory: 'Philosophy',
          bookCallNumber: 'PHI-CLS-1001',
          citation: 'Book II, §4',
          createdAt: new Date('2026-11-29T10:00:00.000Z'),
        }),
        makeNote({
          id: 'n3',
          bookId: 'b2',
          bookTitle: 'Nicomachean Ethics',
          bookCategory: 'Philosophy',
          bookCallNumber: 'PHI-CLS-1001',
          citation: 'Book VI, §2',
          createdAt: new Date('2026-12-04T10:00:00.000Z'),
        }),
      ];

      const report = evaluateBrassAstrolabe(notes, [], [], now);

      expect(report.compoundedOrbits).toBe(1);
      expect(report.compoundingBonusXp).toBe(30);
      expect(report.orbitalRank).toBe('Celestial Cartographer');
      expect(report.readyForReviewCount).toBe(1);
      expect(report.readyItems[0]).toMatchObject({
        bookId: 'b1',
        maturedDays: 4,
        inIdealWindow: true,
      });
    });
  });

  describe('2. The Vellum Kiln (1 stage/day guardrail + max 2 active quests)', () => {
    it('caps same-day rushing to Stage 1 with curing lock until tomorrow', () => {
      const sameDay = new Date('2026-12-05T09:00:00.000Z');
      const report = evaluateVellumKiln(
        {
          scholarlyStates: [
            {
              bookId: 'b1',
              bookTitle: 'Kora Traditions of Mali',
              bookAuthor: 'Eric Charry',
              bookCategory: 'African Instruments',
              bookCallNumber: 'AFR-INS-05002',
              status: 'On Desk',
              percentComplete: 40,
              updatedAt: sameDay,
              completedAt: null,
            },
          ],
          readingList: [],
          borrows: [],
          notes: [
            makeNote({ id: 'n1', citation: 'p. 10', createdAt: sameDay }),
            makeNote({ id: 'n2', citation: 'p. 25', createdAt: sameDay }),
          ],
          folios: [
            {
              id: 'f1',
              name: 'African Organology',
              createdAt: sameDay,
              books: [
                { bookId: 'b1', addedAt: sameDay },
                { bookId: 'b2', addedAt: sameDay },
              ],
            },
          ],
          reviews: [],
        },
        now
      );

      expect(report.firedCount).toBe(0);
      expect(report.activeQuests).toHaveLength(1);
      expect(report.activeQuests[0]).toMatchObject({
        bookId: 'b1',
        rawStageReached: 3,
        effectiveStage: 1,
        curingLockedUntilTomorrow: true,
      });
    });

    it('fires a Kiln Seal after 3 stages mature across 2+ elapsed days and limits active quests to 2', () => {
      const day0 = new Date('2026-12-01T09:00:00.000Z');
      const day2 = new Date('2026-12-03T09:00:00.000Z');
      const day4 = new Date('2026-12-05T09:00:00.000Z');

      const report = evaluateVellumKiln(
        {
          scholarlyStates: [
            {
              bookId: 'b-fired',
              bookTitle: 'Benin Bronzes & Royal Guilds',
              bookAuthor: 'A. Historian',
              bookCategory: 'African Art',
              bookCallNumber: 'AFR-ART-0102',
              status: 'On Desk',
              percentComplete: 60,
              updatedAt: day0,
              completedAt: null,
            },
            {
              bookId: 'b-q1',
              bookTitle: 'Swahili Coastal Poetry',
              bookAuthor: 'B. Poet',
              bookCategory: 'African Literature',
              bookCallNumber: 'AFR-LIT-0201',
              status: 'On Desk',
              percentComplete: 20,
              updatedAt: day2,
              completedAt: null,
            },
            {
              bookId: 'b-q2',
              bookTitle: 'Great Zimbabwe Stone Architecture',
              bookAuthor: 'C. Architect',
              bookCategory: 'African History',
              bookCallNumber: 'AFR-HIS-0301',
              status: 'On Desk',
              percentComplete: 15,
              updatedAt: day4,
              completedAt: null,
            },
            {
              bookId: 'b-q3',
              bookTitle: 'Systems Design Notes',
              bookAuthor: 'D. Engineer',
              bookCategory: 'Technology',
              bookCallNumber: 'TEC-001',
              status: 'On Desk',
              percentComplete: 10,
              updatedAt: day4,
              completedAt: null,
            },
          ],
          readingList: [],
          borrows: [],
          notes: [
            makeNote({ id: 'n1', bookId: 'b-fired', citation: 'Ch. 1', createdAt: day0 }),
            makeNote({ id: 'n2', bookId: 'b-fired', citation: 'Ch. 3', createdAt: day2 }),
          ],
          folios: [
            {
              id: 'f1',
              name: 'Material Heritage',
              createdAt: day2,
              books: [
                { bookId: 'b-fired', addedAt: day2 },
                { bookId: 'b-q1', addedAt: day2 },
              ],
            },
          ],
          reviews: [],
        },
        now
      );

      expect(report.firedCount).toBe(1);
      expect(report.firedSeals[0].bookId).toBe('b-fired');
      expect(report.activeQuests).toHaveLength(2);
      expect(report.queuedCount).toBe(1);
    });
  });

  describe('3. The Quiet Lantern (Graceful Wicks + 100 XP/day soft cap)', () => {
    it('protects continuity with a Lantern Wick after a 3-day rest and enforces the 100 XP/day cap', () => {
      const report = evaluateQuietLantern(
        {
          activityTimestamps: [
            new Date('2026-11-10T10:00:00.000Z'),
            new Date('2026-11-18T10:00:00.000Z'),
            new Date('2026-11-25T10:00:00.000Z'),
            new Date('2026-12-02T10:00:00.000Z'), // 3 days before Dec 5
          ],
          todayPassiveActionCount: 12, // 12 * 15 = 180 -> capped at 100
          confirmedBookingsCount: 2,
          completedFoliosCount: 1,
        },
        now
      );

      expect(report.state).toBe('PROTECTED');
      expect(report.wicksEarned).toBe(3);
      expect(report.wicksUsed).toBe(1);
      expect(report.wicksHeld).toBe(2);
      expect(report.standingTitle).toBe('Seasonal Scholar');
      expect(report.todayPassiveXp).toBe(100);
      expect(report.dailyCeilingReached).toBe(true);
    });
  });

  describe('4. The Commonplace Keychain (Substance + Distinct Anchors + 2 Sessions + 2 Pillars)', () => {
    it('rejects short, duplicate, or single-session notes from forging a key', () => {
      const sameDay = new Date('2026-12-05T10:00:00.000Z');
      const notes = [
        // Too short (< 40 chars)
        makeNote({ id: 'n1', citation: 'p. 1', note: 'Nice quote here.', createdAt: sameDay }),
        // Valid length, same session day
        makeNote({ id: 'n2', citation: 'p. 2', createdAt: sameDay }),
        makeNote({ id: 'n3', citation: 'p. 3', note: 'Another deep note about rhythmic cycles and historical lineage in West Africa.', createdAt: sameDay }),
        makeNote({ id: 'n4', citation: 'p. 4', note: 'A third distinct note exploring tuning intervals and royal patronage in Mali.', createdAt: sameDay }),
      ];

      const report = evaluateCommonplaceKeychain(notes);
      expect(report.forgedKeys).toHaveLength(0);
      expect(report.inProgressKeys[0]).toMatchObject({
        bookId: 'b1',
        qualifyingNotes: 3,
        distinctSessions: 1,
      });
    });

    it('forges Primary Text Keys across 2+ sessions and unlocks Curator Comparative Seminar across 2 distinct pillars', () => {
      const d1 = new Date('2026-12-01T10:00:00.000Z');
      const d2 = new Date('2026-12-03T10:00:00.000Z');

      const notes = [
        // Pillar 1: Sonic & Performing Arts (3 distinct notes >=40 chars across 2 days)
        makeNote({
          id: 'm1',
          bookId: 'b-music',
          bookTitle: 'Kora Traditions of Mali',
          bookCategory: 'African Instruments',
          bookCallNumber: 'AFR-INS-05002',
          citation: 'Ch. 1, p. 14',
          note: 'Traces the bridge notch geometry of the 21-string kora across Mandinka griot houses.',
          createdAt: d1,
        }),
        makeNote({
          id: 'm2',
          bookId: 'b-music',
          bookTitle: 'Kora Traditions of Mali',
          bookCategory: 'African Instruments',
          bookCallNumber: 'AFR-INS-05002',
          citation: 'Ch. 2, p. 44',
          note: 'Explains how kumbengo ostinatos anchor improvisation while preserving historical praise poetry.',
          createdAt: d1,
        }),
        makeNote({
          id: 'm3',
          bookId: 'b-music',
          bookTitle: 'Kora Traditions of Mali',
          bookCategory: 'African Instruments',
          bookCallNumber: 'AFR-INS-05002',
          citation: 'Ch. 4, p. 91',
          note: 'Connects regional tuning modes (Sauta, Tomora) to ceremonial memory and intergenerational learning.',
          createdAt: d2,
        }),
        // Pillar 2: Philosophy & Classics (3 distinct notes >=40 chars across 2 days)
        makeNote({
          id: 'p1',
          bookId: 'b-phil',
          bookTitle: 'Nicomachean Ethics',
          bookAuthor: 'Aristotle',
          bookCategory: 'Philosophy',
          bookCallNumber: 'PHI-CLS-1001',
          citation: 'Book I, §7',
          note: 'Defines eudaimonia not as a static state or feeling, but as sustained activity of the soul in excellence.',
          createdAt: d1,
        }),
        makeNote({
          id: 'p2',
          bookId: 'b-phil',
          bookTitle: 'Nicomachean Ethics',
          bookAuthor: 'Aristotle',
          bookCategory: 'Philosophy',
          bookCallNumber: 'PHI-CLS-1001',
          citation: 'Book II, §6',
          note: 'Frames virtue as a calibrated mean shaped by deliberate practice rather than impulsive extremes.',
          createdAt: d2,
        }),
        makeNote({
          id: 'p3',
          bookId: 'b-phil',
          bookTitle: 'Nicomachean Ethics',
          bookAuthor: 'Aristotle',
          bookCategory: 'Philosophy',
          bookCallNumber: 'PHI-CLS-1001',
          citation: 'Book VIII, §3',
          note: 'Distinguishes friendships of character from utility, showing how shared inquiry deepens civic trust.',
          createdAt: d2,
        }),
      ];

      const report = evaluateCommonplaceKeychain(notes);
      expect(report.forgedKeys).toHaveLength(2);
      expect(report.distinctPillars).toEqual(
        expect.arrayContaining(['Sonic & Performing Arts', 'Philosophy & Classics'])
      );
      expect(report.comparativeSeminarUnlocked).toBe(true);
      expect(report.comparativePrompt).toContain('Kora Traditions of Mali');
      expect(report.comparativePrompt).toContain('Nicomachean Ethics');
    });
  });

  describe('PacingService.evaluateForUser (Prisma integration)', () => {
    let prismaMock: DeepMockProxy<PrismaClient>;
    let pacingService: PacingService;

    beforeEach(() => {
      prismaMock = mockDeep<PrismaClient>();
      mockReset(prismaMock);
      pacingService = new PacingService(prismaMock);
    });

    it('evaluates all four mechanics silently from existing tables without side effects', async () => {
      prismaMock.marginaliaNote.findMany.mockResolvedValue([]);
      prismaMock.scholarlyState.findMany.mockResolvedValue([]);
      prismaMock.folio.findMany.mockResolvedValue([]);
      prismaMock.readingList.findMany.mockResolvedValue([]);
      prismaMock.borrowRequest.findMany.mockResolvedValue([]);
      prismaMock.review.findMany.mockResolvedValue([]);
      prismaMock.booking.findMany.mockResolvedValue([]);
      prismaMock.userGamification.findUnique.mockResolvedValue(null);

      const summary = await pacingService.evaluateForUser('u1', now);

      expect(summary.silentMode).toBe(true);
      expect(summary.brassAstrolabe.orbitalRank).toBe('Apprentice Observer');
      expect(summary.vellumKiln.activeQuests).toHaveLength(0);
      expect(summary.quietLantern.state).toBe('RESTING');
      expect(summary.commonplaceKeychain.comparativeSeminarUnlocked).toBe(false);
    });
  });
});
