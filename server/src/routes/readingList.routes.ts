// server/src/routes/readingList.routes.ts
import { Router } from 'express';
import { readingListController } from '../controllers/readingList.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.get('/', (req, res, next) => readingListController.getMine(req, res, next));
router.post('/', (req, res, next) => readingListController.add(req, res, next));
router.delete('/:bookId', (req, res, next) => readingListController.remove(req, res, next));

export default router;