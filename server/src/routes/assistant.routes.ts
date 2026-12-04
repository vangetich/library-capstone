import { Router } from 'express';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware';
import { assistantController } from '../controllers/assistant.controller';

const router = Router();

router.post('/chat', optionalAuthenticate, (req, res, next) =>
  assistantController.chat(req, res, next)
);
router.get('/folios', authenticate, (req, res, next) =>
  assistantController.listFolios(req, res, next)
);
router.post('/syllabus', optionalAuthenticate, (req, res, next) =>
  assistantController.buildSyllabus(req, res, next)
);
router.post('/syllabus/save', authenticate, (req, res, next) =>
  assistantController.saveSyllabus(req, res, next)
);

export default router;
