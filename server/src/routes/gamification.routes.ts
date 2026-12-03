import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { gamificationController } from '../controllers/gamification.controller';

const router = Router();

router.use(authenticate);

router.get('/profile', (req, res, next) => gamificationController.getProfile(req, res, next));
router.get('/leaderboard', (req, res, next) =>
  gamificationController.getLeaderboard(req, res, next)
);
router.get('/badges', (req, res, next) => gamificationController.getBadges(req, res, next));
router.get('/streak', (req, res, next) => gamificationController.getStreak(req, res, next));
router.get('/progress', (req, res, next) => gamificationController.getProgress(req, res, next));
router.post('/recalculate', (req, res, next) =>
  gamificationController.recalculate(req, res, next)
);

export default router;
