import { PrismaClient, Role } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export interface CreateBookInput {
  title: string;
  author: string;
  isbn: string;
  category: string;
  era?: string;
  region?: string;
  literaryTradition?: string;
  callNumber?: string;
  originalTitle?: string;
  century?: string;
  translator?: string;
  publisher?: string;
  publicationYear?: number | null;
  format?: string;
  bilingualFacingText?: boolean;
  provenanceNote?: string;
  folios?: string[];
  description?: string;
  imageUrl?: string;
  totalCopies: number;
}

export class AdminService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async createBook(input: CreateBookInput) {
    const existingIsbn = await this.prisma.book.findUnique({
      where: { isbn: input.isbn.trim() },
    });
    if (existingIsbn) {
      throw new AppError('A book with this ISBN already exists', 409);
    }

    return this.prisma.book.create({
      data: {
        title: input.title.trim(),
        author: input.author.trim(),
        isbn: input.isbn.trim(),
        category: input.category.trim(),
        era: input.era?.trim() || null,
        region: input.region?.trim() || null,
        literaryTradition: input.literaryTradition?.trim() || null,
        callNumber: input.callNumber?.trim() || null,
        originalTitle: input.originalTitle?.trim() || null,
        century: input.century?.trim() || null,
        translator: input.translator?.trim() || null,
        publisher: input.publisher?.trim() || null,
        publicationYear: input.publicationYear ?? null,
        format: input.format?.trim() || null,
        bilingualFacingText: Boolean(input.bilingualFacingText),
        provenanceNote: input.provenanceNote?.trim() || null,
        folios: input.folios ? input.folios.map((f) => f.trim()).filter(Boolean) : [],
        description: input.description?.trim(),
        imageUrl: input.imageUrl?.trim() || null,
        totalCopies: input.totalCopies,
        availableCopies: input.totalCopies,
      },
    });
  }

  async updateBook(bookId: string, input: Partial<CreateBookInput> & { availableCopies?: number }) {
    const existing = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!existing) {
      throw new AppError('Book not found', 404);
    }

    return this.prisma.book.update({
      where: { id: bookId },
      data: input,
    });
  }

  async deleteBook(bookId: string) {
    const existing = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!existing) {
      throw new AppError('Book not found', 404);
    }

    await this.prisma.book.delete({ where: { id: bookId } });
    return { message: 'Book deleted' };
  }

  async getAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        memberId: true,
        membershipStatus: true,
        trialStartedAt: true,
        trialEndsAt: true,
        membershipPaidAt: true,
        membershipFeeCents: true,
        failedPinAttempts: true,
        pinLockedUntil: true,
        createdAt: true,
        _count: {
          select: {
            borrowRequests: true,
            bookings: true,
            membershipPayments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateUserRole(targetUserId: string, role: Role, actorUserId: string) {
    if (targetUserId === actorUserId) {
      throw new AppError('You cannot change your own admin role', 400);
    }

    const user = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    return this.prisma.user.update({
      where: { id: targetUserId },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });
  }
}

export const adminService = new AdminService();
