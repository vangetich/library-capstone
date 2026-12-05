import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient, WaitlistStatus } from '@prisma/client';
import { WaitlistService } from '../../src/services/waitlist.service';
import {
  detectAfterwordCandidate,
  detectMarginaliaCluster,
  detectPausedChapterCandidate,
  RecommendationService,
} from '../../src/services/recommendation.service';
import { GamificationService } from '../../src/services/gamification.service';

describe('WaitlistService & RecommendationService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let gamificationMock: { recordActivity: ReturnType<typeof vi.fn> };
  let waitlistService: WaitlistService;
  let recommendationService: RecommendationService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    gamificationMock = {
      recordActivity: vi.fn().mockResolvedValue({ xpAwarded: 10, newlyUnlockedBadges: [] }),
    };
    waitlistService = new WaitlistService(
      prismaMock,
      gamificationMock as unknown as GamificationService
    );
    recommendationService = new RecommendationService(prismaMock);
  });

  describe('WaitlistService', () => {
    it('queues a reader at Position #2 when book has 0 available copies and awards +10 XP', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'b1',
        title: 'Clean Code',
        availableCopies: 0,
      } as any);
      prismaMock.borrowRequest.findFirst.mockResolvedValue(null);
      prismaMock.waitlist.findFirst.mockResolvedValue(null);
      prismaMock.waitlist.findMany.mockResolvedValue([{ position: 1 }] as any);
      prismaMock.waitlist.create.mockResolvedValue({
        id: 'w2',
        userId: 'u2',
        bookId: 'b1',
        position: 2,
        status: WaitlistStatus.WAITING,
      } as any);

      const res = await waitlistService.joinWaitlist('u2', 'b1');

      expect(res.position).toBe(2);
      expect(res.queueLength).toBe(2);
      expect(gamificationMock.recordActivity).toHaveBeenCalledWith('u2', 'JOIN_WAITLIST');
    });

    it('rejects joining waitlist when copies are available on shelf (400)', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'b1',
        availableCopies: 2,
      } as any);

      await expect(waitlistService.joinWaitlist('u1', 'b1')).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('promotes Position #1 to NOTIFIED on return and awards Patience Badge XP event', async () => {
      prismaMock.waitlist.findFirst.mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        bookId: 'b1',
        position: 1,
        status: WaitlistStatus.WAITING,
      } as any);
      prismaMock.waitlist.update.mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        bookId: 'b1',
        position: 1,
        status: WaitlistStatus.NOTIFIED,
        notifiedAt: new Date(),
      } as any);

      const promoted = await waitlistService.notifyNextInQueue('b1');

      expect(promoted?.status).toBe(WaitlistStatus.NOTIFIED);
      expect(gamificationMock.recordActivity).toHaveBeenCalledWith('u1', 'WAITLIST_FULFILLED');
    });

    it('re-packs queue positions after a reader leaves the waitlist', async () => {
      prismaMock.waitlist.findFirst.mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        bookId: 'b1',
        position: 1,
        status: WaitlistStatus.WAITING,
      } as any);
      prismaMock.waitlist.update.mockResolvedValue({} as any);
      prismaMock.waitlist.findMany.mockResolvedValue([
        { id: 'w2', position: 2 },
        { id: 'w3', position: 3 },
      ] as any);

      await waitlistService.leaveWaitlist('u1', 'b1');

      expect(prismaMock.waitlist.update).toHaveBeenCalledWith({
        where: { id: 'w2' },
        data: { position: 1 },
      });
      expect(prismaMock.waitlist.update).toHaveBeenCalledWith({
        where: { id: 'w3' },
        data: { position: 2 },
      });
    });
  });

  describe('RecommendationService', () => {
    it('ranks same-category + peer-loved + high-rated volumes highest using 40/30/20/10 weighting', async () => {
      prismaMock.readingList.findMany
        .mockResolvedValueOnce([
          { book: { id: 'b_seed', title: 'Clean Code', category: 'Programming', era: null } },
        ] as any)
        // peerReads
        .mockResolvedValueOnce([{ userId: 'peer_1' }] as any)
        // peerOtherSaves
        .mockResolvedValueOnce([{ bookId: 'b_refactoring' }] as any);

      prismaMock.borrowRequest.findMany
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any);

      prismaMock.review.findMany
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([{ bookId: 'b_refactoring' }] as any);

      prismaMock.book.findMany
        .mockResolvedValueOnce([
          {
            id: 'b_refactoring',
            title: 'Refactoring',
            author: 'Martin Fowler',
            isbn: '978-0134757599',
            category: 'Programming',
            era: null,
            imageUrl: null,
            availableCopies: 3,
            totalCopies: 3,
            reviews: [{ rating: 5 }, { rating: 5 }],
            _count: { borrowRequests: 5, readingLists: 4 },
          },
          {
            id: 'b_other',
            title: 'Intro to Gardening',
            author: 'Jane Doe',
            isbn: '978-0000000001',
            category: 'Lifestyle',
            era: null,
            imageUrl: null,
            availableCopies: 2,
            totalCopies: 2,
            reviews: [{ rating: 3 }],
            _count: { borrowRequests: 0, readingLists: 1 },
          },
        ] as any)
        .mockResolvedValueOnce([] as any);

      prismaMock.recommendation.upsert.mockResolvedValue({} as any);

      const recs = await recommendationService.getRecommendationsForUser('u1', 5);

      expect(recs[0].bookId).toBe('b_refactoring');
      expect(recs[0].score).toBeGreaterThan(recs[1].score);
      expect(recs[0].reason).toContain('similar taste');
    });

    it('Bridge #1 (Unsticking Companion): ignores recently active or completed books and detects paused chapters >=5 days at 15–55%', () => {
      const now = new Date('2026-12-10T12:00:00.000Z');
      const result = detectPausedChapterCandidate(
        [
          {
            bookId: 'b_recent',
            status: 'On Desk',
            percentComplete: 30,
            currentPage: 90,
            totalPages: 300,
            readingProgress: 'Ch. 3',
            updatedAt: new Date('2026-12-08T10:00:00.000Z'), // only 2 days ago
            book: {
              id: 'b_recent',
              title: 'Recent Book',
              author: 'Author A',
              category: 'Philosophy',
              callNumber: 'PHI-01',
              era: 'Classical',
              region: null,
            },
          },
          {
            bookId: 'b_paused',
            status: 'On Desk',
            percentComplete: 35,
            currentPage: 105,
            totalPages: 300,
            readingProgress: 'Book IV, §2',
            updatedAt: new Date('2026-12-02T10:00:00.000Z'), // 8 days ago
            book: {
              id: 'b_paused',
              title: 'Nicomachean Ethics',
              author: 'Aristotle',
              category: 'Philosophy',
              callNumber: 'PHI-CLS-1001',
              era: 'Classical',
              region: 'Mediterranean',
            },
          },
        ],
        new Map([['b_paused', 2]]),
        now
      );

      expect(result).not.toBeNull();
      expect(result!.state.bookId).toBe('b_paused');
      expect(result!.daysPaused).toBe(8);
    });

    it('Bridge #2 (Unwritten Syllabus): detects a 3+ note marginalia cluster across 2+ distinct books', () => {
      const bookA = {
        id: 'b_kora',
        title: 'Kora Traditions of Mali',
        author: 'Eric Charry',
        category: 'African Instruments',
        callNumber: 'AFR-INS-05002',
        era: '20th Century',
        region: 'West Africa',
        availableCopies: 2,
        totalCopies: 3,
      };
      const bookB = {
        id: 'b_mbira',
        title: 'Soul of Mbira',
        author: 'Paul Berliner',
        category: 'African Music',
        callNumber: 'AFR-MUS-04010',
        era: '20th Century',
        region: 'Southern Africa',
        availableCopies: 1,
        totalCopies: 2,
      };

      const cluster = detectMarginaliaCluster([
        {
          id: 'n1',
          bookId: bookA.id,
          citation: 'Ch. 2, p. 42',
          note: 'Traces oral rhythm cycles and tuning memory in kora performance.',
          createdAt: new Date('2026-12-01T10:00:00Z'),
          book: bookA,
        },
        {
          id: 'n2',
          bookId: bookA.id,
          citation: 'Ch. 3, p. 68',
          note: 'Connects rhythm accompaniment with praise lineages.',
          createdAt: new Date('2026-12-02T10:00:00Z'),
          book: bookA,
        },
        {
          id: 'n3',
          bookId: bookB.id,
          citation: 'Ch. 1, p. 19',
          note: 'Explores interlocking rhythm patterns and ceremonial memory on the mbira.',
          createdAt: new Date('2026-12-03T10:00:00Z'),
          book: bookB,
        },
      ]);

      expect(cluster).not.toBeNull();
      expect(cluster!.clusterNoteCount).toBe(3);
      expect(cluster!.distinctBooksAnnotated).toBe(2);
      expect(cluster!.motifLabel).toContain('Sonic & Performing Arts');
      expect(cluster!.anchorBooks).toHaveLength(2);
    });

    it('getRecommendationBridges assembles both Bridge #1 (primer + 3 warm-up prompts) and Bridge #2 (3-week mini-course with keystone book)', async () => {
      const now = new Date('2026-12-10T12:00:00.000Z');
      prismaMock.scholarlyState.findMany.mockResolvedValue([
        {
          bookId: 'b_paused',
          status: 'On Desk',
          percentComplete: 28,
          currentPage: 84,
          totalPages: 300,
          readingProgress: 'Chapter 3',
          updatedAt: new Date('2026-12-03T10:00:00.000Z'),
          book: {
            id: 'b_paused',
            title: 'Nicomachean Ethics',
            author: 'Aristotle',
            category: 'Philosophy',
            callNumber: 'PHI-CLS-1001',
            era: 'Classical',
            region: 'Mediterranean',
          },
        },
      ] as any);

      const bookA = {
        id: 'b_kora',
        title: 'Kora Traditions of Mali',
        author: 'Eric Charry',
        category: 'African Instruments',
        callNumber: 'AFR-INS-05002',
        era: '20th Century',
        region: 'West Africa',
        availableCopies: 2,
        totalCopies: 3,
      };
      const bookB = {
        id: 'b_mbira',
        title: 'Soul of Mbira',
        author: 'Paul Berliner',
        category: 'African Music',
        callNumber: 'AFR-MUS-04010',
        era: '20th Century',
        region: 'Southern Africa',
        availableCopies: 1,
        totalCopies: 2,
      };

      prismaMock.marginaliaNote.findMany.mockResolvedValue([
        {
          id: 'n1',
          bookId: bookA.id,
          citation: 'Ch. 2, p. 42',
          note: 'Oral rhythm cycles and historical lineage across griot kora masters.',
          createdAt: new Date('2026-12-01T10:00:00Z'),
          book: bookA,
        },
        {
          id: 'n2',
          bookId: bookA.id,
          citation: 'Ch. 3, p. 68',
          note: 'Kumbengo ostinato rhythm anchors improvisation in Mali.',
          createdAt: new Date('2026-12-02T10:00:00Z'),
          book: bookA,
        },
        {
          id: 'n3',
          bookId: bookB.id,
          citation: 'Ch. 1, p. 19',
          note: 'Interlocking mbira rhythm structures in Shona musical memory.',
          createdAt: new Date('2026-12-03T10:00:00Z'),
          book: bookB,
        },
      ] as any);

      prismaMock.folio.findMany.mockResolvedValue([] as any);

      // 1st book.findMany: Bridge #1 companion primer candidates
      prismaMock.book.findMany
        .mockResolvedValueOnce([
          {
            id: 'b_primer',
            title: 'A Concise Introduction to Aristotle’s Ethics',
            author: 'M. Scholar',
            category: 'Philosophy',
            callNumber: 'PHI-INT-0042',
            era: 'Modern',
            region: 'Mediterranean',
            availableCopies: 3,
            totalCopies: 3,
          },
        ] as any)
        // 2nd book.findMany: Bridge #2 keystone bridging volume candidates
        .mockResolvedValueOnce([
          {
            id: 'b_keystone',
            title: 'African Rhythm and African Sensibility',
            author: 'John Miller Chernoff',
            category: 'African Music',
            callNumber: 'AFR-MUS-09001',
            era: '20th Century',
            region: 'West Africa',
            availableCopies: 2,
            totalCopies: 2,
          },
        ] as any);

      const bridges = await recommendationService.getRecommendationBridges('u1', now);

      expect(bridges.maxSlotsPerSurface).toBe(1);
      expect(bridges.unstickingCompanion).not.toBeNull();
      expect(bridges.unstickingCompanion!.daysPaused).toBe(7);
      expect(bridges.unstickingCompanion!.companionBook?.id).toBe('b_primer');
      expect(bridges.unstickingCompanion!.warmupPrompts).toHaveLength(3);

      expect(bridges.unwrittenSyllabus).not.toBeNull();
      expect(bridges.unwrittenSyllabus!.weeks).toHaveLength(3);
      expect(bridges.unwrittenSyllabus!.weeks[2].role).toBe('KEYSTONE_BRIDGE');
      expect(bridges.unwrittenSyllabus!.weeks[2].book.id).toBe('b_keystone');
      expect(bridges.unwrittenSyllabus!.alreadySavedAsFolio).toBe(false);
    });

    it('Bridge #4 (Afterword Lab): enforces 24-hour settling window and surfaces settled 24–72h completions with contrasting companion', async () => {
      const now = new Date('2026-12-10T12:00:00.000Z');

      // Completed only 6 hours ago -> MUST NOT interrupt yet!
      const tooFresh = detectAfterwordCandidate(
        [
          {
            bookId: 'b_fresh',
            status: 'Completed',
            percentComplete: 100,
            currentPage: 200,
            totalPages: 200,
            readingProgress: '100%',
            updatedAt: new Date('2026-12-10T06:00:00.000Z'),
            completedAt: new Date('2026-12-10T06:00:00.000Z'),
            book: {
              id: 'b_fresh',
              title: 'Fresh Finish',
              author: 'Author A',
              category: 'Philosophy',
              callNumber: 'PHI-01',
              era: 'Classical',
              region: 'Mediterranean',
            },
          },
        ],
        now
      );
      expect(tooFresh).toBeNull();

      // Completed 48 hours ago -> ideal 24–72h settling window!
      prismaMock.scholarlyState.findMany.mockResolvedValue([
        {
          bookId: 'b_done',
          status: 'Completed',
          percentComplete: 100,
          currentPage: 300,
          totalPages: 300,
          readingProgress: 'Completed',
          updatedAt: new Date('2026-12-08T12:00:00.000Z'),
          completedAt: new Date('2026-12-08T12:00:00.000Z'),
          book: {
            id: 'b_done',
            title: 'Kora Traditions of Mali',
            author: 'Eric Charry',
            category: 'African Instruments',
            callNumber: 'AFR-INS-05002',
            era: '20th Century',
            region: 'West Africa',
          },
        },
      ] as any);
      prismaMock.marginaliaNote.findMany.mockResolvedValue([
        {
          id: 'm1',
          bookId: 'b_done',
          citation: 'Ch. 2',
          note: 'Oral tuning lineages.',
          createdAt: new Date('2026-12-06T12:00:00.000Z'),
          book: {
            id: 'b_done',
            title: 'Kora Traditions of Mali',
            author: 'Eric Charry',
            category: 'African Instruments',
            callNumber: 'AFR-INS-05002',
            era: '20th Century',
            region: 'West Africa',
            availableCopies: 2,
            totalCopies: 2,
          },
        },
      ] as any);
      prismaMock.folio.findMany.mockResolvedValue([] as any);
      prismaMock.book.findMany.mockResolvedValueOnce([
        {
          id: 'b_contrast',
          title: 'Southern African Mbira Aesthetics',
          author: 'P. Scholar',
          category: 'African Music',
          callNumber: 'AFR-MUS-04001',
          era: 'Contemporary',
          region: 'Southern Africa',
          availableCopies: 3,
          totalCopies: 3,
        },
      ] as any);

      const bridges = await recommendationService.getRecommendationBridges('u1', now);
      expect(bridges.afterwordLab).not.toBeNull();
      expect(bridges.afterwordLab!.completedBook.id).toBe('b_done');
      expect(bridges.afterwordLab!.hoursSinceCompletion).toBe(48);
      expect(bridges.afterwordLab!.inIdealSettlingWindow).toBe(true);
      expect(bridges.afterwordLab!.contrastingBook?.id).toBe('b_contrast');
      expect(bridges.afterwordLab!.synthesisExercise.debateSeedPrompt).toContain(
        'Southern African Mbira Aesthetics'
      );
    });
  });
});
