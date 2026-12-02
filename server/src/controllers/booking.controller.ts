import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { bookingService } from '../services/booking.service';

const createBookingSchema = z.object({
  roomName: z.string().min(1, 'Room selection is required'),
  bookingDate: z.string().min(1, 'Booking date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
});

export class BookingController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = createBookingSchema.parse(req.body);
      const booking = await bookingService.createBooking({
        userId: req.user!.userId,
        ...validated,
      });
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  }

  async getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getUserBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  }

  async getSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const roomName = typeof req.query.roomName === 'string' ? req.query.roomName : undefined;
      const date = typeof req.query.date === 'string' ? req.query.date : undefined;
      const schedule = await bookingService.getRoomSchedule(roomName, date);
      res.status(200).json({ schedule });
    } catch (error) {
      next(error);
    }
  }

  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getAllBookings();
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.cancelBooking(
        req.params.id,
        req.user!.userId,
        req.user!.role
      );
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  }
}

export const bookingController = new BookingController();