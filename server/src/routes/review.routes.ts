// server/src/routes/review.routes.ts
import { Router } from 'express';
import { reviewController } from '../controllers/review.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.post('/', (req, res, next) => reviewController.create(req, res, next));
router.patch('/:id', (req, res, next) => reviewController.update(req, res, next));
router.delete('/:id', (req, res, next) => reviewController.remove(req, res, next));

export default router;