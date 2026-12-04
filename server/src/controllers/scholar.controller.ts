import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { gamificationService } from '../services/gamification.service';
import { pacingService } from '../services/pacing.service';
import { studyService } from '../services/study.service';

const progressSchema = z
  .object({
    currentPage: z.number().int().min(0).max(50000).optional(),
    totalPages: z.number().int().min(0).max(50000).optional(),
    percentComplete: z.number().int().min(0).max(100).optional(),
    readingProgress: z.string().max(160).optional(),
  })
  .refine(
    (d) =>
      d.currentPage !== undefined ||
      d.totalPages !== undefined ||
      d.percentComplete !== undefined ||
      d.readingProgress !== undefined,
    { message: 'Provide currentPage, totalPages, percentComplete, or readingProgress' }
  );

export class ScholarController {
  async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [dashboard, slowPacing] = await Promise.all([
        gamificationService.getScholarDashboard(req.user!.userId),
        pacingService.evaluateForUser(req.user!.userId).catch(() => null),
      ]);
      res.status(200).json({ ...dashboard, ...(slowPacing ? { slowPacing } : {}) });
    } catch (error) {
      next(error);
    }
  }

  async updateReadingProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = progressSchema.parse(req.body);
      const result = await studyService.updateReadingProgress(
        req.user!.userId,
        req.params.bookId,
        data
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getLeaderboard(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const leaderboard = await gamificationService.getLeaderboard(10);
      res.status(200).json({ leaderboard });
    } catch (error) {
      next(error);
    }
  }

  async getDossier(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dossier = await gamificationService.getPersonalDossier(req.user!.userId);
      res.status(200).json({ dossier });
    } catch (error) {
      next(error);
    }
  }

  async getPacing(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const pacing = await pacingService.evaluateForUser(req.user!.userId);
      res.status(200).json({ pacing });
    } catch (error) {
      next(error);
    }
  }
}

export const scholarController = new ScholarController();
