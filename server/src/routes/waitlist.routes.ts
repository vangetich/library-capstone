import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { waitlistController } from '../controllers/waitlist.controller';

const router = Router();

router.use(authenticate);

router.get('/me', (req, res, next) => waitlistController.getMine(req, res, next));
router.get('/book/:bookId', (req, res, next) => waitlistController.getBookStatus(req, res, next));
router.post('/', (req, res, next) => waitlistController.join(req, res, next));
router.delete('/:bookId', (req, res, next) => waitlistController.leave(req, res, next));

export default router;
