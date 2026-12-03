import { Router } from 'express';
import { Role } from '@prisma/client';
import { bookingController } from '../controllers/booking.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', (req, res, next) => bookingController.create(req, res, next));
router.get('/me', (req, res, next) => bookingController.getMine(req, res, next));
router.get('/schedule', (req, res, next) => bookingController.getSchedule(req, res, next));
router.get('/weekly', (req, res, next) => bookingController.getWeeklySchedule(req, res, next));
router.patch('/:id/cancel', (req, res, next) => bookingController.cancel(req, res, next));

// Admin route
router.get('/', requireRole(Role.ADMIN), (req, res, next) =>
  bookingController.getAll(req, res, next)
);

export default router;