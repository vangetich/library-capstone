// server/src/controllers/review.controller.ts
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { reviewService } from '../services/review.service';

const createReviewSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(2, 'Comment must be at least 2 characters'),
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().min(2).optional(),
});

export class ReviewController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = createReviewSchema.parse(req.body);
      const review = await reviewService.createReview({
        userId: req.user!.userId,
        ...validated,
      });
      res.status(201).json({ review });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = updateReviewSchema.parse(req.body);
      const review = await reviewService.updateReview(
        req.params.id,
        req.user!.userId,
        req.user!.role,
        validated
      );
      res.status(200).json({ review });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await reviewService.deleteReview(
        req.params.id,
        req.user!.userId,
        req.user!.role
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const reviewController = new ReviewController();