import { Router } from 'express';
import { Role } from '@prisma/client';
import { borrowController } from '../controllers/borrow.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

// Member routes
router.post('/', (req, res, next) => borrowController.create(req, res, next));
router.get('/me', (req, res, next) => borrowController.getMine(req, res, next));
router.get('/me/notifications', (req, res, next) =>
  borrowController.getNotifications(req, res, next)
);
router.get('/me/fines', (req, res, next) => borrowController.getMyFines(req, res, next));
router.patch('/:id/return', (req, res, next) => borrowController.returnBook(req, res, next));
router.patch('/:id/renew', (req, res, next) => borrowController.renewBook(req, res, next));
router.delete('/:id', (req, res, next) => borrowController.cancelRequest(req, res, next));

// Admin routes
router.get('/', requireRole(Role.ADMIN), (req, res, next) =>
  borrowController.getAll(req, res, next)
);
router.patch('/:id/approve', requireRole(Role.ADMIN), (req, res, next) =>
  borrowController.approve(req, res, next)
);
router.patch('/:id/reject', requireRole(Role.ADMIN), (req, res, next) =>
  borrowController.reject(req, res, next)
);

export default router;