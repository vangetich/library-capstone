import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { assistantService } from '../services/assistant.service';

const chatSchema = z.object({
  query: z.string().trim().min(1, 'Please enter a prompt or search topic').max(400),
});

export class AssistantController {
  async chat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { query } = chatSchema.parse(req.body);
      const response = await assistantService.ask(query, req.user?.userId);
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }
}

export const assistantController = new AssistantController();
