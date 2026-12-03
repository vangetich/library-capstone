import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { BorrowStatus, FineStatus, PrismaClient } from '@prisma/client';
import {
  FineService,
  calculateOverdueFine,
  DAILY_FINE_RATE_KES,
} from '../../src/services/fine.service';
import { AnalyticsService } from '../../src/services/analytics.service';

describe('FineService & AnalyticsService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let fineService: FineService;
  let analyticsService: AnalyticsService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    fineService = new FineService(prismaMock);
    analyticsService = new AnalyticsService(prismaMock);
  });

  describe('FineService', () => {
    it('calculates KES 50/day overdue fine accurately (3 days late = KES 150)', () => {
      const due = new Date('2026-12-01T10:00:00.000Z');
      const returnedOnTime = new Date('2026-12-01T09:00:00.000Z');
      const threeDaysLate = new Date('2026-12-04T10:00:00.000Z');

      expect(calculateOverdueFine(due, returnedOnTime)).toEqual({ daysLate: 0, amountKes: 0 });
      expect(calculateOverdueFine(due, threeDaysLate)).toEqual({
        daysLate: 3,
        amountKes: 3 * DAILY_FINE_RATE_KES,
      });
    });

    it('settles an unpaid fine as PAID or WAIVED and blocks double-settlement (400)', async () => {
      prismaMock.fine.findUnique.mockResolvedValueOnce({
        id: 'fine_1',
        status: FineStatus.UNPAID,
        amountKes: 150,
      } as any);
      prismaMock.fine.update.mockResolvedValueOnce({
        id: 'fine_1',
        status: FineStatus.PAID,
        amountKes: 150,
        settledAt: new Date(),
      } as any);

      const paid = await fineService.settleFine('fine_1', 'PAID', 'Paid via M-Pesa');
      expect(paid.status).toBe(FineStatus.PAID);

      prismaMock.fine.findUnique.mockResolvedValueOnce({
        id: 'fine_1',
        status: FineStatus.PAID,
      } as any);
      await expect(fineService.settleFine('fine_1', 'WAIVED')).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('throws 404 when settling a non-existent fine', async () => {
      prismaMock.fine.findUnique.mockResolvedValue(null);
      await expect(fineService.settleFine('missing', 'PAID')).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('AnalyticsService', () => {
    it('aggregates KPIs, most/least borrowed, highest rated, room utilization, and fines', async () => {
      const pastDue = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      const now = new Date();
      prismaMock.book.count.mockResolvedValue(120);
      prismaMock.user.count.mockResolvedValue(24);
      prismaMock.review.count.mockResolvedValue(18);
      prismaMock.borrowRequest.findMany.mockResolvedValue([
        {
          id: 'br1',
          status: BorrowStatus.APPROVED,
          dueDate: pastDue,
          returnDate: null,
          createdAt: now,
          bookId: 'b1',
        },
        {
          id: 'br2',
          status: BorrowStatus.PENDING,
          dueDate: null,
          returnDate: null,
          createdAt: now,
          bookId: 'b2',
        },
      ] as any);
      prismaMock.booking.findMany.mockResolvedValue([
        {
          id: 'bk1',
          roomName: 'Study Room A',
          startTime: new Date('2026-12-03T10:00:00.000Z'),
          endTime: new Date('2026-12-03T14:00:00.000Z'),
        },
      ] as any);
      prismaMock.fine.findMany.mockResolvedValue([
        { amountKes: 150, status: FineStatus.UNPAID },
        { amountKes: 100, status: FineStatus.PAID },
      ] as any);
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'b1',
          title: 'Clean Code',
          author: 'Robert C. Martin',
          category: 'Programming',
          availableCopies: 1,
          totalCopies: 3,
          reviews: [{ rating: 5 }, { rating: 4 }],
          _count: { borrowRequests: 12 },
        },
        {
          id: 'b2',
          title: 'Rare Manuscript',
          author: 'Unknown',
          category: 'History',
          availableCopies: 2,
          totalCopies: 2,
          reviews: [],
          _count: { borrowRequests: 0 },
        },
      ] as any);
      prismaMock.user.findMany.mockResolvedValue([
        {
          id: 'u1',
          name: 'Bobby',
          email: 'bobby@library.com',
          gamification: { xp: 720, level: 4 },
          _count: { borrowRequests: 5, reviews: 3, bookings: 2 },
        },
      ] as any);
      prismaMock.book.groupBy.mockResolvedValue([
        { category: 'Programming', _count: { id: 45 } },
      ] as any);

      const analytics = await analyticsService.getLibraryAnalytics();

      expect(analytics.kpis.overdueBorrows).toBe(1);
      expect(analytics.kpis.pendingBorrows).toBe(1);
      expect(analytics.kpis.outstandingFinesKes).toBe(150);
      expect(analytics.kpis.collectedFinesKes).toBe(100);
      expect(analytics.mostBorrowed[0].title).toBe('Clean Code');
      expect(analytics.leastBorrowed[0].title).toBe('Rare Manuscript');
      expect(analytics.highestRated[0]).toMatchObject({ title: 'Clean Code', averageRating: 4.5 });
      expect(analytics.roomUtilization[0]).toMatchObject({
        roomName: 'Study Room A',
        totalHours: 4,
      });
    });
  });
});
