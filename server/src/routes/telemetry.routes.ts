import { Router } from 'express';
import { telemetryController } from '../controllers/telemetry.controller';

const router = Router();

router.post('/search', (req, res, next) => telemetryController.recordSearch(req, res, next));
router.post('/event', (req, res, next) => telemetryController.recordEvent(req, res, next));

export default router;
