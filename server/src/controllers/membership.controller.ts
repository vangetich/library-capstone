import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { membershipService } from '../services/membership.service';

const activateMembershipSchema = z.object({
  pin: z.string().regex(/^\d{6}$/, 'Permanent PIN must be exactly 6 numeric digits'),
  paymentMethod: z.enum(['CARD_SIMULATED', 'LIBRARY_DESK']),
  cardLast4: z
    .string()
    .regex(/^\d{4}$/, 'Card last 4 digits must be 4 numeric digits')
    .optional(),
  idempotencyKey: z.string().min(6).max(128).optional(),
});

export class MembershipController {
  async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await membershipService.getMembershipStatus(req.user!.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async activate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = activateMembershipSchema.parse(req.body);
      const result = await membershipService.activateOneTimeMembership(
        req.user!.userId,
        validated
      );
      res.status(result.idempotentReplay ? 200 : 201).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const membershipController = new MembershipController();
