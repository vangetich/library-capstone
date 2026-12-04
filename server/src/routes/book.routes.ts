// server/src/routes/book.routes.ts
import { Router } from 'express';
import { bookController } from '../controllers/book.controller';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware';

const router = Router();

router.get('/', (req, res, next) => bookController.getAll(req, res, next));
router.get('/categories', (req, res, next) => bookController.getCategories(req, res, next));
router.get('/filters', (req, res, next) => bookController.getFilters(req, res, next));
router.post('/lookup', authenticate, (req, res, next) =>
  bookController.lookupMetadata(req, res, next)
);
router.get('/:id/availability', optionalAuthenticate, (req, res, next) =>
  bookController.getAvailability(req, res, next)
);
router.get('/:id', (req, res, next) => bookController.getOne(req, res, next));

export default router;