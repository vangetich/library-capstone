import { Request, Response, NextFunction } from 'express';
import { gamificationService } from '../services/gamification.service';

export class GamificationController {
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dashboard = await gamificationService.getScholarDashboard(req.user!.userId);
      res.status(200).json({ profile: dashboard.gamification, stats: dashboard.stats });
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

  async getBadges(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dashboard = await gamificationService.getScholarDashboard(req.user!.userId);
      res.status(200).json({ badges: dashboard.badges });
    } catch (error) {
      next(error);
    }
  }

  async getStreak(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dashboard = await gamificationService.getScholarDashboard(req.user!.userId);
      res.status(200).json({
        streakDays: dashboard.gamification.streakDays,
        level: dashboard.gamification.level,
        levelTitle: dashboard.gamification.levelTitle,
        xp: dashboard.gamification.xp,
      });
    } catch (error) {
      next(error);
    }
  }

  async getProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dashboard = await gamificationService.getScholarDashboard(req.user!.userId);
      res.status(200).json({
        currentReading: dashboard.currentReading,
        completedBooks: dashboard.completedBooks,
        stats: dashboard.stats,
      });
    } catch (error) {
      next(error);
    }
  }

  async recalculate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await gamificationService.recalculateProfile(req.user!.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const gamificationController = new GamificationController();
