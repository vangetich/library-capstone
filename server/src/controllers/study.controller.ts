import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { studyService, VALID_READING_STATUSES } from '../services/study.service';

const addMarginaliaSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
  citation: z.string().trim().min(1, 'Citation anchor is required').max(160),
  note: z.string().trim().min(1, 'Marginalia reflection is required').max(2000),
});

const upsertStateSchema = z
  .object({
    status: z.enum(VALID_READING_STATUSES).optional(),
    readingProgress: z.string().max(160).optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.readingProgress !== undefined,
    { message: 'Provide status or readingProgress' }
  );

const createFolioSchema = z.object({
  name: z.string().trim().min(1, 'Folio name is required').max(80),
  description: z.string().trim().max(300).optional(),
});

const addFolioBookSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
});

export class StudyController {
  async getSnapshot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await studyService.getUserStudySnapshot(req.user!.userId);
      res.status(200).json(snapshot);
    } catch (error) {
      next(error);
    }
  }

  async addMarginalia(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookId, citation, note } = addMarginaliaSchema.parse(req.body);
      const entry = await studyService.addMarginalia(req.user!.userId, bookId, citation, note);
      res.status(201).json({ note: entry });
    } catch (error) {
      next(error);
    }
  }

  async deleteMarginalia(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await studyService.deleteMarginalia(req.user!.userId, req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async upsertState(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = upsertStateSchema.parse(req.body);
      const state = await studyService.upsertScholarlyState(
        req.user!.userId,
        req.params.bookId,
        data
      );
      res.status(200).json({ state });
    } catch (error) {
      next(error);
    }
  }

  async createFolio(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, description } = createFolioSchema.parse(req.body);
      const folio = await studyService.createFolio(req.user!.userId, name, description);
      res.status(201).json({ folio });
    } catch (error) {
      next(error);
    }
  }

  async deleteFolio(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await studyService.deleteFolio(req.user!.userId, req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async addBookToFolio(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookId } = addFolioBookSchema.parse(req.body);
      const result = await studyService.addBookToFolio(
        req.user!.userId,
        req.params.id,
        bookId
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  async removeBookFromFolio(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await studyService.removeBookFromFolio(
        req.user!.userId,
        req.params.id,
        req.params.bookId
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const studyController = new StudyController();
