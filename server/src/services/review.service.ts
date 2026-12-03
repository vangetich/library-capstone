import { PrismaClient, Role } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { GamificationService, gamificationService } from './gamification.service';

export interface CreateReviewInput {
  userId: string;
  bookId: string;
  rating: number;
  comment: string;
}

export interface UpdateReviewInput {
  rating?: number;
  comment?: string;
}

export class ReviewService {
  private gamification?: GamificationService;

  constructor(private prisma: PrismaClient = defaultPrisma, gamification?: GamificationService) {
    this.gamification = gamification ?? (prisma === defaultPrisma ? gamificationService : undefined);
  }

  private validateRating(rating: number) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError('Rating must be an integer between 1 and 5', 400);
    }
  }

  async createReview(input: CreateReviewInput) {
    this.validateRating(input.rating);

    const book = await this.prisma.book.findUnique({ where: { id: input.bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const existing = await this.prisma.review.findUnique({
      where: {
        userId_bookId: { userId: input.userId, bookId: input.bookId },
      },
    });

    if (existing) {
      throw new AppError('You have already reviewed this book', 409);
    }

    const created = await this.prisma.review.create({
      data: {
        userId: input.userId,
        bookId: input.bookId,
        rating: input.rating,
        comment: input.comment.trim(),
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    if (this.gamification) {
      try {
        await this.gamification.recordActivity(input.userId, 'WRITE_REVIEW');
      } catch {
        // Non-blocking XP award
      }
    }

    return created;
  }

  async updateReview(
    reviewId: string,
    actorUserId: string,
    actorRole: Role,
    input: UpdateReviewInput
  ) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new AppError('Review not found', 404);
    }

    if (review.userId !== actorUserId && actorRole !== Role.ADMIN) {
      throw new AppError('Forbidden: You can only edit your own review', 403);
    }

    if (input.rating !== undefined) {
      this.validateRating(input.rating);
    }

    return this.prisma.review.update({
      where: { id: reviewId },
      data: {
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.comment !== undefined ? { comment: input.comment.trim() } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });
  }

  async deleteReview(reviewId: string, actorUserId: string, actorRole: Role) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new AppError('Review not found', 404);
    }

    if (review.userId !== actorUserId && actorRole !== Role.ADMIN) {
      throw new AppError('Forbidden: You can only delete your own review', 403);
    }

    await this.prisma.review.delete({ where: { id: reviewId } });
    return { message: 'Review deleted' };
  }

  async getBookRatingSummary(bookId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { bookId },
      select: { rating: true },
    });

    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
        : 0;

    return { averageRating, reviewCount };
  }
}

export const reviewService = new ReviewService();