import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient, Role } from '@prisma/client';
import { ReviewService } from '../../src/services/review.service';
import { AdminService } from '../../src/services/admin.service';

describe('ReviewService & AdminService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let reviewService: ReviewService;
  let adminService: AdminService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    reviewService = new ReviewService(prismaMock);
    adminService = new AdminService(prismaMock);
  });

  describe('ReviewService', () => {
    it('should create a review when book exists and user has not reviewed yet', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'b1' } as any);
      prismaMock.review.findUnique.mockResolvedValue(null);
      prismaMock.review.create.mockResolvedValue({
        id: 'rev_1',
        userId: 'u1',
        bookId: 'b1',
        rating: 5,
        comment: 'Excellent introduction to web development.',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await reviewService.createReview({
        userId: 'u1',
        bookId: 'b1',
        rating: 5,
        comment: 'Excellent introduction to web development.',
      });

      expect(res.rating).toBe(5);
      expect(prismaMock.review.create).toHaveBeenCalledOnce();
    });

    it('should reject duplicate reviews by the same user on the same book with 409', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'b1' } as any);
      prismaMock.review.findUnique.mockResolvedValue({ id: 'rev_existing' } as any);

      await expect(
        reviewService.createReview({
          userId: 'u1',
          bookId: 'b1',
          rating: 4,
          comment: 'Second review',
        })
      ).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it('should accurately calculate average rating rounded to 1 decimal place', async () => {
      prismaMock.review.findMany.mockResolvedValue([
        { rating: 5 },
        { rating: 4 },
        { rating: 5 },
      ] as any);

      const summary = await reviewService.getBookRatingSummary('b1');
      expect(summary).toEqual({ averageRating: 4.7, reviewCount: 3 });
    });

    it('should return 0 average rating when a book has no reviews', async () => {
      prismaMock.review.findMany.mockResolvedValue([]);
      const summary = await reviewService.getBookRatingSummary('b1');
      expect(summary).toEqual({ averageRating: 0, reviewCount: 0 });
    });

    it('should forbid a non-admin user from deleting another user’s review (403)', async () => {
      prismaMock.review.findUnique.mockResolvedValue({
        id: 'rev_1',
        userId: 'u1',
      } as any);

      await expect(
        reviewService.deleteReview('rev_1', 'u2', Role.USER)
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it('should allow an ADMIN to delete any review', async () => {
      prismaMock.review.findUnique.mockResolvedValue({
        id: 'rev_1',
        userId: 'u1',
      } as any);
      prismaMock.review.delete.mockResolvedValue({ id: 'rev_1' } as any);

      const res = await reviewService.deleteReview('rev_1', 'admin_1', Role.ADMIN);
      expect(res.message).toBe('Review deleted');
    });
  });

  describe('AdminService', () => {
    it('should prevent an admin from modifying their own role', async () => {
      await expect(
        adminService.updateUserRole('admin_1', Role.USER, 'admin_1')
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  });
});