import { PrismaClient, BookingStatus, Role } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { GamificationService, gamificationService } from './gamification.service';

export interface CreateBookingInput {
  userId: string;
  roomName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
}

export class BookingService {
  private gamification?: GamificationService;

  constructor(private prisma: PrismaClient = defaultPrisma, gamification?: GamificationService) {
    this.gamification = gamification ?? (prisma === defaultPrisma ? gamificationService : undefined);
  }

  async createBooking(input: CreateBookingInput) {
    const bookingDate = new Date(input.bookingDate);
    const startTime = new Date(input.startTime);
    const endTime = new Date(input.endTime);

    if (
      Number.isNaN(bookingDate.getTime()) ||
      Number.isNaN(startTime.getTime()) ||
      Number.isNaN(endTime.getTime())
    ) {
      throw new AppError('Invalid booking date or time', 400);
    }

    if (endTime <= startTime) {
      throw new AppError('End time must be after start time', 400);
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        roomName: input.roomName,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (conflict) {
      throw new AppError(`${input.roomName} is already booked during this time slot`, 409);
    }

    const created = await this.prisma.booking.create({
      data: {
        userId: input.userId,
        roomName: input.roomName,
        bookingDate,
        startTime,
        endTime,
        status: BookingStatus.CONFIRMED,
      },
    });

    if (this.gamification) {
      try {
        await this.gamification.recordActivity(input.userId, 'BOOK_SPACE');
      } catch {
        // Non-blocking XP award
      }
    }

    return created;
  }

  async getUserBookings(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { startTime: 'desc' },
    });
  }

  async getRoomSchedule(roomName?: string, date?: string) {
    const where: Record<string, unknown> = {
      status: BookingStatus.CONFIRMED,
    };

    if (roomName) {
      where.roomName = roomName;
    }

    if (date) {
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      const dayEnd = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(dayStart.getTime())) {
        where.OR = [
          { bookingDate: { gte: dayStart, lte: dayEnd } },
          { startTime: { gte: dayStart, lte: dayEnd } },
        ];
      }
    }

    return this.prisma.booking.findMany({
      where,
      orderBy: { startTime: 'asc' },
    });
  }

  async getAllBookings() {
    return this.prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async cancelBooking(bookingId: string, actorUserId: string, actorRole: Role) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.userId !== actorUserId && actorRole !== Role.ADMIN) {
      throw new AppError('Forbidden: You can only cancel your own booking', 403);
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new AppError('Booking is already cancelled', 400);
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED },
    });
  }
}

export const bookingService = new BookingService();
