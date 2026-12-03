import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { suggestionController } from '../controllers/suggestion.controller';

const router = Router();

router.use(authenticate);

router.post('/', (req, res, next) => suggestionController.create(req, res, next));
router.get('/me', (req, res, next) => suggestionController.getMine(req, res, next));
router.patch('/me/read', (req, res, next) => suggestionController.markMineRead(req, res, next));

export default router;
