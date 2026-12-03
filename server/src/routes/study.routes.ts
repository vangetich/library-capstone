import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { studyController } from '../controllers/study.controller';

const router = Router();

router.use(authenticate);

router.get('/snapshot', (req, res, next) => studyController.getSnapshot(req, res, next));
router.post('/marginalia', (req, res, next) => studyController.addMarginalia(req, res, next));
router.delete('/marginalia/:id', (req, res, next) =>
  studyController.deleteMarginalia(req, res, next)
);
router.put('/state/:bookId', (req, res, next) => studyController.upsertState(req, res, next));
router.post('/folios', (req, res, next) => studyController.createFolio(req, res, next));
router.delete('/folios/:id', (req, res, next) => studyController.deleteFolio(req, res, next));
router.post('/folios/:id/books', (req, res, next) =>
  studyController.addBookToFolio(req, res, next)
);
router.delete('/folios/:id/books/:bookId', (req, res, next) =>
  studyController.removeBookFromFolio(req, res, next)
);

export default router;
