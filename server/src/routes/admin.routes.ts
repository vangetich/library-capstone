// server/src/routes/admin.routes.ts
import { Router } from 'express';
import { Role } from '@prisma/client';
import { adminController } from '../controllers/admin.controller';
import { suggestionController } from '../controllers/suggestion.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate, requireRole(Role.ADMIN));

// Book management & metadata enrichment
router.get('/books/coverage', (req, res, next) =>
  adminController.getMetadataCoverage(req, res, next)
);
router.post('/books/lookup', (req, res, next) =>
  adminController.lookupBookMetadata(req, res, next)
);
router.post('/books/enrich-batch', (req, res, next) =>
  adminController.enrichBooksBatch(req, res, next)
);
router.post('/books', (req, res, next) => adminController.createBook(req, res, next));
router.post('/books/:id/enrich', (req, res, next) => adminController.enrichBook(req, res, next));
router.patch('/books/:id', (req, res, next) => adminController.updateBook(req, res, next));
router.delete('/books/:id', (req, res, next) => adminController.deleteBook(req, res, next));

// User management
router.get('/users', (req, res, next) => adminController.getUsers(req, res, next));
router.patch('/users/:id/role', (req, res, next) =>
  adminController.updateUserRole(req, res, next)
);
router.patch('/users/:id/membership', (req, res, next) =>
  adminController.updateUserMembership(req, res, next)
);

// Library Analytics & Overdue Fine Management
router.get('/analytics', (req, res, next) => adminController.getAnalytics(req, res, next));
router.get('/fines', (req, res, next) => adminController.getFines(req, res, next));
router.patch('/fines/:id/settle', (req, res, next) => adminController.settleFine(req, res, next));

// Curated Archive Book Suggestions (Librarian / Admin Review)
router.get('/suggestions', (req, res, next) => suggestionController.listAllAdmin(req, res, next));
router.patch('/suggestions/:id/status', (req, res, next) =>
  suggestionController.updateStatusAdmin(req, res, next)
);

export default router;
