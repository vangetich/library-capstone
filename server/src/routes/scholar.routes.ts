import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { scholarController } from '../controllers/scholar.controller';

const router = Router();

router.use(authenticate);

router.get('/dashboard', (req, res, next) => scholarController.getDashboard(req, res, next));
router.put('/progress/:bookId', (req, res, next) =>
  scholarController.updateReadingProgress(req, res, next)
);
router.get('/leaderboard', (req, res, next) => scholarController.getLeaderboard(req, res, next));
router.get('/dossier', (req, res, next) => scholarController.getDossier(req, res, next));
router.get('/pacing', (req, res, next) => scholarController.getPacing(req, res, next));

export default router;
