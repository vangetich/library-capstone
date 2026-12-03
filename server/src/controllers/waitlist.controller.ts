import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { waitlistService } from '../services/waitlist.service';

const joinSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
});

export class WaitlistController {
  async getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await waitlistService.getUserWaitlist(req.user!.userId);
      res.status(200).json({ items });
    } catch (error) {
      next(error);
    }
  }

  async getBookStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = await waitlistService.getBookWaitlistStatus(
        req.params.bookId,
        req.user?.userId
      );
      res.status(200).json(status);
    } catch (error) {
      next(error);
    }
  }

  async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookId } = joinSchema.parse(req.body);
      const result = await waitlistService.joinWaitlist(req.user!.userId, bookId);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  async leave(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await waitlistService.leaveWaitlist(req.user!.userId, req.params.bookId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const waitlistController = new WaitlistController();
