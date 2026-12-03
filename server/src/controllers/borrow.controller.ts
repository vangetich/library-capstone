import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { borrowService } from '../services/borrow.service';
import { fineService } from '../services/fine.service';

const createBorrowSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
});

export class BorrowController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookId } = createBorrowSchema.parse(req.body);
      const borrowRequest = await borrowService.createRequest(req.user!.userId, bookId);
      res.status(201).json({ borrowRequest });
    } catch (error) {
      next(error);
    }
  }

  async getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const requests = await borrowService.getUserRequests(req.user!.userId);
      res.status(200).json({ requests });
    } catch (error) {
      next(error);
    }
  }

  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const requests = await borrowService.getAllRequests();
      res.status(200).json({ requests });
    } catch (error) {
      next(error);
    }
  }

  async approve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const borrowRequest = await borrowService.approveRequest(req.params.id);
      res.status(200).json({ borrowRequest });
    } catch (error) {
      next(error);
    }
  }

  async reject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const borrowRequest = await borrowService.rejectRequest(req.params.id);
      res.status(200).json({ borrowRequest });
    } catch (error) {
      next(error);
    }
  }

  async returnBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const borrowRequest = await borrowService.returnBook(
        req.params.id,
        req.user!.userId,
        req.user!.role
      );
      res.status(200).json({ borrowRequest });
    } catch (error) {
      next(error);
    }
  }

  async renewBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const borrowRequest = await borrowService.renewBorrow(
        req.params.id,
        req.user!.userId,
        req.user!.role
      );
      res.status(200).json({ borrowRequest });
    } catch (error) {
      next(error);
    }
  }

  async cancelRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await borrowService.cancelRequest(
        req.params.id,
        req.user!.userId,
        req.user!.role
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const notifications = await borrowService.getDueNotifications(req.user!.userId);
      res.status(200).json(notifications);
    } catch (error) {
      next(error);
    }
  }

  async getMyFines(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await fineService.getUserFines(req.user!.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const borrowController = new BorrowController();