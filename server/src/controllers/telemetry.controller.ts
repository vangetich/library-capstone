import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { telemetryService } from '../services/telemetry.service';

const searchSchema = z.object({
  query: z.string().min(2).max(200),
  resultCount: z.number().int().min(0).max(100000),
  filterFacet: z.string().max(80).optional(),
  clickedBook: z.boolean().optional(),
  surface: z.enum(['CATALOG', 'STUDY', 'ASSISTANT']).optional(),
});

const eventSchema = z.object({
  eventType: z.enum(['PAGE_VIEW', 'FUNNEL_STEP', 'FILTER_USE', 'SEARCH_CLICK']),
  eventName: z.string().min(2).max(80),
  deviceBucket: z.enum(['mobile', 'tablet', 'desktop']).optional(),
  themeMode: z.enum(['vellum', 'nocturne']).optional(),
  reducedMotion: z.boolean().optional(),
});

export class TelemetryController {
  async recordSearch(req: Request, res: Response, _next: NextFunction): Promise<void> {
    try {
      const parsed = searchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(204).end();
        return;
      }
      await telemetryService.recordSearch(parsed.data);
      res.status(202).json({ accepted: true });
    } catch {
      // Telemetry must never degrade patron UX
      res.status(204).end();
    }
  }

  async recordEvent(req: Request, res: Response, _next: NextFunction): Promise<void> {
    try {
      const parsed = eventSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(204).end();
        return;
      }
      await telemetryService.recordEvent(parsed.data);
      res.status(202).json({ accepted: true });
    } catch {
      res.status(204).end();
    }
  }
}

export const telemetryController = new TelemetryController();
