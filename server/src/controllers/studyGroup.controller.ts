import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { studyGroupService } from '../services/studyGroup.service';

const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(80),
  description: z.string().trim().max(300).optional(),
  topic: z.string().trim().max(60).optional(),
});

const joinGroupSchema = z.object({
  identifier: z.string().trim().min(2, 'Invite code or group ID is required'),
});

const inviteSchema = z.object({
  email: z.string().email('Valid email address is required'),
});

const addBookSchema = z.object({
  bookId: z.string().min(1, 'Book ID is required'),
});

const groupBookingSchema = z.object({
  roomName: z.string().min(1),
  bookingDate: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  title: z.string().trim().max(120).optional(),
});

export class StudyGroupController {
  async getOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const overview = await studyGroupService.getGroupsOverview(req.user!.userId);
      res.status(200).json(overview);
    } catch (error) {
      next(error);
    }
  }

  async getDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const group = await studyGroupService.getGroupDetail(req.params.id, req.user!.userId);
      res.status(200).json({ group });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = createGroupSchema.parse(req.body);
      const group = await studyGroupService.createGroup(req.user!.userId, data);
      res.status(201).json({ group });
    } catch (error) {
      next(error);
    }
  }

  async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { identifier } = joinGroupSchema.parse(req.body);
      const result = await studyGroupService.joinGroup(req.user!.userId, identifier);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async invite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = inviteSchema.parse(req.body);
      const result = await studyGroupService.inviteMemberByEmail(
        req.user!.userId,
        req.params.id,
        email
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  async leave(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await studyGroupService.leaveGroup(req.user!.userId, req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async addBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookId } = addBookSchema.parse(req.body);
      const entry = await studyGroupService.addBookToGroup(
        req.user!.userId,
        req.params.id,
        bookId
      );
      res.status(201).json({ entry });
    } catch (error) {
      next(error);
    }
  }

  async removeBook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await studyGroupService.removeBookFromGroup(
        req.user!.userId,
        req.params.id,
        req.params.bookId
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async createBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = groupBookingSchema.parse(req.body);
      const groupBooking = await studyGroupService.createGroupBooking(
        req.user!.userId,
        req.params.id,
        data
      );
      res.status(201).json({ groupBooking });
    } catch (error) {
      next(error);
    }
  }
}

export const studyGroupController = new StudyGroupController();
