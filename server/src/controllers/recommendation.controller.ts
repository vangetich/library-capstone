import { Request, Response, NextFunction } from 'express';
import { recommendationService } from '../services/recommendation.service';

export class RecommendationController {
  async getForMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Math.min(16, Math.max(1, Number(req.query.limit))) : 8;
      const recommendations = await recommendationService.getRecommendationsForUser(
        req.user!.userId,
        Number.isNaN(limit) ? 8 : limit
      );
      res.status(200).json({ recommendations });
    } catch (error) {
      next(error);
    }
  }

  async getRelated(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Math.min(8, Math.max(1, Number(req.query.limit))) : 4;
      const recommendations = await recommendationService.getRelatedBooks(
        req.params.bookId,
        Number.isNaN(limit) ? 4 : limit
      );
      res.status(200).json({ recommendations });
    } catch (error) {
      next(error);
    }
  }

  async getBridges(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bridges = await recommendationService.getRecommendationBridges(req.user!.userId);
      res.status(200).json({ bridges });
    } catch (error) {
      next(error);
    }
  }
}

export const recommendationController = new RecommendationController();
