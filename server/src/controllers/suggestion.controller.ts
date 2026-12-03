import { Request, Response, NextFunction } from 'express';
import { SuggestionStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

const createSuggestionSchema = z.object({
  title: z.string().trim().min(1, 'Canonical title is required').max(200),
  author: z.string().trim().min(1, 'Author is required').max(160),
  isbn: z.string().trim().max(40).optional().or(z.literal('')),
  category: z.string().trim().max(80).optional(),
  era: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  literaryTradition: z.string().trim().max(80).optional(),
  description: z.string().trim().max(2000).optional(),
  justification: z.string().trim().max(1000).optional(),
  requestedCopies: z.coerce.number().int().min(1).max(20).default(1),
});

const updateSuggestionStatusSchema = z.object({
  status: z.nativeEnum(SuggestionStatus),
  librarianNote: z.string().trim().max(1000).optional(),
  publishToCatalog: z.boolean().optional(),
});

function buildStageMessage(
  status: SuggestionStatus,
  title: string,
  librarianNote?: string
): string {
  const baseByStage: Record<SuggestionStatus, string> = {
    PENDING: `Pending Review: Your suggestion "${title}" is queued for Librarian evaluation.`,
    UNDER_CONSIDERATION: `Under Consideration: Your suggestion "${title}" is currently being reviewed by the Librarian for archival merit.`,
    UPDATING_SOON: `Shall Be Updated Soon: Your suggestion "${title}" has been accepted for upcoming acquisition and cataloging.`,
    APPROVED: `Approved for Archive: Your suggestion "${title}" has been approved and added to the curated AthenaLib archive.`,
    DECLINED: `Declined: Your suggestion "${title}" was not selected for the curated archive at this time.`,
  };

  const base = baseByStage[status];
  const note = librarianNote?.trim();
  return note ? `${base} Librarian note: "${note}"` : base;
}

export class SuggestionController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const data = createSuggestionSchema.parse(req.body);
      const initialMessage = buildStageMessage(SuggestionStatus.PENDING, data.title);

      const suggestion = await prisma.bookSuggestion.create({
        data: {
          userId,
          title: data.title,
          author: data.author,
          isbn: data.isbn || null,
          category: data.category || 'Classics',
          era: data.era || null,
          region: data.region || null,
          literaryTradition: data.literaryTradition || null,
          description: data.description || null,
          justification: data.justification || null,
          requestedCopies: data.requestedCopies,
          status: SuggestionStatus.PENDING,
          messages: {
            create: {
              senderId: userId,
              senderRole: 'SYSTEM',
              stage: SuggestionStatus.PENDING,
              message: initialMessage,
              isRead: false,
            },
          },
        },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      res.status(201).json({
        suggestion,
        message: initialMessage,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const suggestions = await prisma.bookSuggestion.findMany({
        where: { userId },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
          },
          reviewedBy: {
            select: { id: true, name: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
      });

      const unreadCount = suggestions.reduce(
        (acc, item) => acc + item.messages.filter((m) => !m.isRead).length,
        0
      );

      res.status(200).json({ suggestions, unreadCount });
    } catch (error) {
      next(error);
    }
  }

  async markMineRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      await prisma.suggestionMessage.updateMany({
        where: {
          suggestion: { userId },
          isRead: false,
        },
        data: { isRead: true },
      });

      res.status(200).json({ ok: true });
    } catch (error) {
      next(error);
    }
  }

  async listAllAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const statusParam = req.query.status as string | undefined;
      const validStatus =
        statusParam && statusParam in SuggestionStatus
          ? (statusParam as SuggestionStatus)
          : undefined;

      const suggestions = await prisma.bookSuggestion.findMany({
        where: validStatus ? { status: validStatus } : undefined,
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
          reviewedBy: {
            select: { id: true, name: true },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
      });

      res.status(200).json({ suggestions });
    } catch (error) {
      next(error);
    }
  }

  async updateStatusAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const adminUserId = req.user!.userId;
      const { status, librarianNote, publishToCatalog } = updateSuggestionStatusSchema.parse(
        req.body
      );

      const existing = await prisma.bookSuggestion.findUnique({
        where: { id },
      });

      if (!existing) {
        res.status(404).json({ message: 'Book suggestion not found' });
        return;
      }

      let catalogedBookId = existing.catalogedBookId;
      let catalogedBook = null;

      if (status === SuggestionStatus.APPROVED && publishToCatalog && !catalogedBookId) {
        const candidateIsbn =
          existing.isbn?.trim() || `SUG-${existing.id.slice(-8).toUpperCase()}`;

        const existingBookByIsbn = await prisma.book.findUnique({
          where: { isbn: candidateIsbn },
        });

        if (existingBookByIsbn) {
          catalogedBook = existingBookByIsbn;
          catalogedBookId = existingBookByIsbn.id;
        } else {
          catalogedBook = await prisma.book.create({
            data: {
              title: existing.title,
              author: existing.author,
              isbn: candidateIsbn,
              category: existing.category || 'Classics',
              era: existing.era || '20th Century',
              region: existing.region || null,
              literaryTradition: existing.literaryTradition || null,
              description: existing.description || null,
              totalCopies: existing.requestedCopies,
              availableCopies: existing.requestedCopies,
            },
          });
          catalogedBookId = catalogedBook.id;
        }
      }

      const stageMessage = buildStageMessage(status, existing.title, librarianNote);

      const suggestion = await prisma.bookSuggestion.update({
        where: { id },
        data: {
          status,
          librarianNote: librarianNote?.trim() || existing.librarianNote,
          reviewedById: adminUserId,
          reviewedAt: new Date(),
          catalogedBookId,
          messages: {
            create: {
              senderId: adminUserId,
              senderRole: 'ADMIN',
              stage: status,
              message: stageMessage,
              isRead: false,
            },
          },
        },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
          reviewedBy: {
            select: { id: true, name: true },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      res.status(200).json({
        suggestion,
        stageMessage,
        catalogedBook,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const suggestionController = new SuggestionController();
