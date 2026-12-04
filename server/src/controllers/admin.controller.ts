// server/src/controllers/admin.controller.ts
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { MembershipStatus, Role } from '@prisma/client';
import { adminService } from '../services/admin.service';
import { enrichmentService } from '../services/enrichment.service';
import { analyticsService } from '../services/analytics.service';
import { fineService } from '../services/fine.service';

const bookSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  isbn: z.string().min(4),
  category: z.string().min(1),
  era: z.string().optional(),
  region: z.string().optional(),
  literaryTradition: z.string().optional(),
  callNumber: z.string().optional(),
  originalTitle: z.string().optional(),
  century: z.string().optional(),
  translator: z.string().optional(),
  publisher: z.string().optional(),
  publicationYear: z.number().int().min(1).max(2100).nullable().optional(),
  format: z.string().optional(),
  bilingualFacingText: z.boolean().optional(),
  provenanceNote: z.string().optional(),
  folios: z.array(z.string()).optional(),
  description: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
  totalCopies: z.number().int().min(1),
});

const roleSchema = z.object({
  role: z.nativeEnum(Role),
});

const lookupSchema = z.object({
  isbn: z.string().optional(),
  title: z.string().optional(),
  author: z.string().optional(),
});

const enrichSchema = z.object({
  overwrite: z.boolean().optional(),
});

const batchEnrichSchema = z.object({
  limit: z.number().int().min(1).max(10).optional(),
});

const settleFineSchema = z.object({
  status: z.enum(['PAID', 'WAIVED']),
  note: z.string().trim().max(240).optional(),
});

export class AdminController {
  async createBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = bookSchema.parse(req.body);
      const book = await adminService.createBook(validated);
      res.status(201).json({ book });
    } catch (error) {
      next(error);
    }
  }

  async updateBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = bookSchema
        .partial()
        .extend({
          availableCopies: z.number().int().min(0).optional(),
        })
        .parse(req.body);
      const book = await adminService.updateBook(req.params.id, validated);
      res.status(200).json({ book });
    } catch (error) {
      next(error);
    }
  }

  async deleteBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await adminService.deleteBook(req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getMetadataCoverage(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const coverage = await enrichmentService.getMetadataCoverage();
      res.status(200).json({ coverage });
    } catch (error) {
      next(error);
    }
  }

  async lookupBookMetadata(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = lookupSchema.parse(req.body);
      const metadata = await enrichmentService.lookupMetadata(query);
      res.status(200).json({ metadata });
    } catch (error) {
      next(error);
    }
  }

  async enrichBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { overwrite } = enrichSchema.parse(req.body || {});
      const result = await enrichmentService.enrichBookById(req.params.id, Boolean(overwrite));
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async enrichBooksBatch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { limit } = batchEnrichSchema.parse(req.body || {});
      const result = await enrichmentService.enrichMissingBatch(limit ?? 5);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await adminService.getAllUsers();
      res.status(200).json({ users });
    } catch (error) {
      next(error);
    }
  }

  async updateUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { role } = roleSchema.parse(req.body);
      const user = await adminService.updateUserRole(
        req.params.id,
        role,
        req.user!.userId
      );
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  }

  async getAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawRange = String(req.query.range || '6m');
      const range = rawRange === '30d' || rawRange === '12m' ? rawRange : '6m';
      const analytics = await analyticsService.getLibraryAnalytics(range);
      res.status(200).json(analytics);
    } catch (error) {
      next(error);
    }
  }

  async getFines(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await fineService.getAllFines();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async settleFine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, note } = settleFineSchema.parse(req.body);
      const fine = await fineService.settleFine(req.params.id, status, note);
      res.status(200).json({ fine });
    } catch (error) {
      next(error);
    }
  }

  async updateUserMembership(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const schema = z.object({
        status: z.nativeEnum(MembershipStatus).optional(),
        extendTrialDays: z.number().int().min(1).max(90).optional(),
        resetPinLockout: z.boolean().optional(),
      });
      const validated = schema.parse(req.body);
      const { membershipService } = await import('../services/membership.service');
      const user = await membershipService.adminUpdateMembership(req.params.id, validated);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
