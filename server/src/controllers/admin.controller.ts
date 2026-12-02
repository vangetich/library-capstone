// server/src/controllers/admin.controller.ts
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { adminService } from '../services/admin.service';

const bookSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  isbn: z.string().min(4),
  category: z.string().min(1),
  era: z.string().optional(),
  region: z.string().optional(),
  literaryTradition: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
  totalCopies: z.number().int().min(1),
});

const roleSchema = z.object({
  role: z.nativeEnum(Role),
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
      const validated = bookSchema.partial().extend({
        availableCopies: z.number().int().min(0).optional(),
      }).parse(req.body);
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
}

export const adminController = new AdminController();