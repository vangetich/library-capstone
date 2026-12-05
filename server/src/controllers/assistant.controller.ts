import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { assistantService } from '../services/assistant.service';

const chatSchema = z.object({
  query: z.string().trim().min(1, 'Please enter a prompt or search topic').max(400),
  folioId: z.string().trim().min(1).optional(),
  bookId: z.string().trim().min(1).optional(),
});

const syllabusSchema = z.object({
  topic: z.string().trim().min(2, 'Please provide a course topic').max(200),
  courseCode: z.string().trim().max(30).optional(),
  weeks: z.number().int().min(3).max(12).optional(),
  availableOnly: z.boolean().optional(),
});

const saveSyllabusSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional(),
  bookIds: z.array(z.string().min(1)).min(1).max(24),
});

export class AssistantController {
  async chat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { query, folioId, bookId } = chatSchema.parse(req.body);
      const response = await assistantService.ask(query, req.user?.userId, { folioId, bookId });
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async listFolios(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const folios = await assistantService.listUserFolios(req.user!.userId);
      res.status(200).json({ folios });
    } catch (error) {
      next(error);
    }
  }

  async buildSyllabus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = syllabusSchema.parse(req.body);
      const syllabus = await assistantService.buildSyllabus(validated);
      res.status(200).json({ syllabus });
    } catch (error) {
      next(error);
    }
  }

  async saveSyllabus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = saveSyllabusSchema.parse(req.body);
      const folio = await assistantService.saveSyllabusAsFolio(req.user!.userId, validated);
      res.status(201).json({ folio });
    } catch (error) {
      next(error);
    }
  }
}

export const assistantController = new AssistantController();
