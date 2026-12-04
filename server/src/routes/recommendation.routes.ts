import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { recommendationController } from '../controllers/recommendation.controller';

const router = Router();

router.get('/bridges', authenticate, (req, res, next) =>
  recommendationController.getBridges(req, res, next)
);
router.get('/book/:bookId', (req, res, next) =>
  recommendationController.getRelated(req, res, next)
);
router.get('/', authenticate, (req, res, next) =>
  recommendationController.getForMe(req, res, next)
);

export default router;
