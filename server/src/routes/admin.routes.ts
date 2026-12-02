// server/src/routes/admin.routes.ts
import { Router } from 'express';
import { Role } from '@prisma/client';
import { adminController } from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate, requireRole(Role.ADMIN));

// Book management
router.post('/books', (req, res, next) => adminController.createBook(req, res, next));
router.patch('/books/:id', (req, res, next) => adminController.updateBook(req, res, next));
router.delete('/books/:id', (req, res, next) => adminController.deleteBook(req, res, next));

// User management
router.get('/users', (req, res, next) => adminController.getUsers(req, res, next));
router.patch('/users/:id/role', (req, res, next) =>
  adminController.updateUserRole(req, res, next)
);

export default router;