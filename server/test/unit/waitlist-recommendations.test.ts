import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient, WaitlistStatus } from '@prisma/client';
import { WaitlistService } from '../../src/services/waitlist.service';
import { RecommendationService } from '../../src/services/recommendation.service';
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
  });
});
