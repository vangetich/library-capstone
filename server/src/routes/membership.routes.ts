import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { membershipController } from '../controllers/membership.controller';

const router = Router();

router.use(authenticate);

router.get('/status', (req, res, next) => membershipController.getStatus(req, res, next));
router.post('/activate', (req, res, next) => membershipController.activate(req, res, next));

export default router;
