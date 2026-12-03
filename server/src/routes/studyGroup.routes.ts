import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { studyGroupController } from '../controllers/studyGroup.controller';

const router = Router();

router.use(authenticate);

router.get('/', (req, res, next) => studyGroupController.getOverview(req, res, next));
router.post('/', (req, res, next) => studyGroupController.create(req, res, next));
router.post('/join', (req, res, next) => studyGroupController.join(req, res, next));
router.get('/:id', (req, res, next) => studyGroupController.getDetail(req, res, next));
router.post('/:id/invite', (req, res, next) => studyGroupController.invite(req, res, next));
router.delete('/:id/leave', (req, res, next) => studyGroupController.leave(req, res, next));
router.post('/:id/books', (req, res, next) => studyGroupController.addBook(req, res, next));
router.delete('/:id/books/:bookId', (req, res, next) =>
  studyGroupController.removeBook(req, res, next)
);
router.post('/:id/bookings', (req, res, next) =>
  studyGroupController.createBooking(req, res, next)
);

export default router;
