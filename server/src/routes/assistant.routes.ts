import { Router } from 'express';
import { optionalAuthenticate } from '../middleware/auth.middleware';
import { assistantController } from '../controllers/assistant.controller';

const router = Router();

router.post('/chat', optionalAuthenticate, (req, res, next) =>
  assistantController.chat(req, res, next)
);

export default router;
