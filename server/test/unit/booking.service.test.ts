import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient, BookingStatus, Role } from '@prisma/client';
import { BookingService } from '../../src/services/booking.service';

describe('BookingService (Unit Tests with Mocked Prisma)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let bookingService: BookingService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    bookingService = new BookingService(prismaMock);
  });

  describe('createBooking', () => {
    it('should create a CONFIRMED booking when the time slot is free', async () => {
      prismaMock.booking.findFirst.mockResolvedValue(null);
      prismaMock.booking.create.mockResolvedValue({
        id: 'bk_1',
        userId: 'user_1',
        roomName: 'Study Room A',
        bookingDate: new Date('2026-12-10T00:00:00.000Z'),
        startTime: new Date('2026-12-10T10:00:00.000Z'),
        endTime: new Date('2026-12-10T12:00:00.000Z'),
        status: BookingStatus.CONFIRMED,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await bookingService.createBooking({
        userId: 'user_1',
        roomName: 'Study Room A',
        bookingDate: '2026-12-10',
        startTime: '2026-12-10T10:00:00.000Z',
        endTime: '2026-12-10T12:00:00.000Z',
      });

      expect(result.status).toBe(BookingStatus.CONFIRMED);
      expect(prismaMock.booking.findFirst).toHaveBeenCalledWith({
        where: {
          roomName: 'Study Room A',
          status: BookingStatus.CONFIRMED,
          startTime: { lt: new Date('2026-12-10T12:00:00.000Z') },
          endTime: { gt: new Date('2026-12-10T10:00:00.000Z') },
        },
      });
      expect(prismaMock.booking.create).toHaveBeenCalledOnce();
    });

    it('should reject overlapping bookings in the same room with 409 Conflict', async () => {
      prismaMock.booking.findFirst.mockResolvedValue({
        id: 'bk_existing',
        roomName: 'Study Room A',
        status: BookingStatus.CONFIRMED,
        startTime: new Date('2026-12-10T10:00:00.000Z'),
        endTime: new Date('2026-12-10T12:00:00.000Z'),
      } as any);

      await expect(
        bookingService.createBooking({
          userId: 'user_2',
          roomName: 'Study Room A',
          bookingDate: '2026-12-10',
          startTime: '2026-12-10T11:00:00.000Z', // Overlaps 10:00–12:00
          endTime: '2026-12-10T13:00:00.000Z',
        })
      ).rejects.toMatchObject({
        message: 'Study Room A is already booked during this time slot',
        statusCode: 409,
      });

      expect(prismaMock.booking.create).not.toHaveBeenCalled();
    });

    it('should throw 400 when endTime is earlier than or equal to startTime', async () => {
      await expect(
        bookingService.createBooking({
          userId: 'user_1',
          roomName: 'Study Room B',
          bookingDate: '2026-12-10',
          startTime: '2026-12-10T14:00:00.000Z',
          endTime: '2026-12-10T13:00:00.000Z',
        })
      ).rejects.toMatchObject({
        message: 'End time must be after start time',
        statusCode: 400,
      });
    });
  });

  describe('cancelBooking', () => {
    it('should allow booking owner to cancel their confirmed booking', async () => {
      prismaMock.booking.findUnique.mockResolvedValue({
        id: 'bk_1',
        userId: 'user_1',
        status: BookingStatus.CONFIRMED,
      } as any);

      prismaMock.booking.update.mockResolvedValue({
        id: 'bk_1',
        status: BookingStatus.CANCELLED,
      } as any);

      const res = await bookingService.cancelBooking('bk_1', 'user_1', Role.USER);
      expect(res.status).toBe(BookingStatus.CANCELLED);
    });

    it('should forbid a non-admin user from cancelling another user’s booking', async () => {
      prismaMock.booking.findUnique.mockResolvedValue({
        id: 'bk_1',
        userId: 'user_1',
        status: BookingStatus.CONFIRMED,
      } as any);

      await expect(
        bookingService.cancelBooking('bk_1', 'user_2', Role.USER)
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });
  });
});