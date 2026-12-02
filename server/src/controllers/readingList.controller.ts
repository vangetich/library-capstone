import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { readingListService } from '../services/readingList.service';

const addSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
});

export class ReadingListController {
  async getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await readingListService.getUserReadingList(req.user!.userId);
      res.status(200).json({ items });
    } catch (error) {
      next(error);
    }
  }

  async add(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookId } = addSchema.parse(req.body);
      const item = await readingListService.addToReadingList(req.user!.userId, bookId);
      res.status(201).json({ item });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await readingListService.removeFromReadingList(
        req.user!.userId,
        req.params.bookId
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const readingListController = new ReadingListController();