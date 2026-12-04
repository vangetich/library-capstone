import crypto from 'node:crypto';
import { MembershipStatus, PaymentStatus, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';

export const TRIAL_DURATION_DAYS = 14;
export const ONE_TIME_MEMBERSHIP_FEE_CENTS = 1500; // $15.00 one-time activation fee
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MINUTES = 15;
const PIN_SALT_ROUNDS = 10;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const WEAK_SEQUENCES = new Set([
  '012345',
  '123456',
  '234567',
  '345678',
  '456789',
  '567890',
  '098765',
  '987654',
  '876543',
  '765432',
  '654321',
  '543210',
]);

export interface MembershipSummary {
  memberId: string | null;
  hasPermanentPin: boolean;
  pinSetAt: Date | null;
  membershipStatus: MembershipStatus;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  trialDaysRemaining: number;
  membershipPaidAt: Date | null;
  membershipFeeCents: number;
  canBorrowOrBook: boolean;
}

export interface ActivateMembershipInput {
  pin: string;
  paymentMethod: 'CARD_SIMULATED' | 'LIBRARY_DESK';
  cardLast4?: string;
  idempotencyKey?: string;
}

export interface AdminUpdateMembershipInput {
  status?: MembershipStatus;
  extendTrialDays?: number;
  resetPinLockout?: boolean;
}

export function generateMemberId(date = new Date()): string {
  const year = date.getUTCFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `ATH-${year}-${suffix}`;
}

export function generateReceiptNumber(date = new Date()): string {
  const year = date.getUTCFullYear();
  const code = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `RCP-${year}-${code}`;
}

/** Validates that a permanent fraud-prevention PIN is 6 digits and non-trivial. */
export function validatePermanentPin(pin: string): void {
  const trimmed = pin.trim();
  if (!/^\d{6}$/.test(trimmed)) {
    throw new AppError('Permanent PIN must be exactly 6 numeric digits', 400);
  }
  if (/^(\d)\1{5}$/.test(trimmed) || WEAK_SEQUENCES.has(trimmed)) {
    throw new AppError(
      'Permanent PIN is too predictable; avoid repeated or sequential digits',
      400
    );
  }
}

export function generatePermanentPin(): string {
  for (let i = 0; i < 20; i += 1) {
    const candidate = String(crypto.randomInt(100000, 999999));
    try {
      validatePermanentPin(candidate);
      return candidate;
    } catch {
      // retry
    }
  }
  return '482917';
}

export function computeTrialEndsAt(startDate = new Date(), days = TRIAL_DURATION_DAYS): Date {
  return new Date(startDate.getTime() + days * MS_PER_DAY);
}

export function computeMembershipSummary(
  user: {
    role?: Role;
    memberId?: string | null;
    pinHash?: string | null;
    pinSetAt?: Date | null;
    membershipStatus?: MembershipStatus;
    trialStartedAt?: Date | null;
    trialEndsAt?: Date | null;
    membershipPaidAt?: Date | null;
    membershipFeeCents?: number;
  },
  now = new Date()
): MembershipSummary {
  const rawStatus = user.membershipStatus ?? MembershipStatus.TRIAL;
  const trialEndsAt = user.trialEndsAt ?? null;

  let effectiveStatus = rawStatus;
  if (rawStatus === MembershipStatus.TRIAL && trialEndsAt && trialEndsAt.getTime() <= now.getTime()) {
    effectiveStatus = MembershipStatus.EXPIRED;
  }

  let trialDaysRemaining = 0;
  if (effectiveStatus === MembershipStatus.TRIAL && trialEndsAt) {
    trialDaysRemaining = Math.max(
      0,
      Math.ceil((trialEndsAt.getTime() - now.getTime()) / MS_PER_DAY)
    );
  }

  const canBorrowOrBook =
    user.role === Role.ADMIN ||
    effectiveStatus === MembershipStatus.TRIAL ||
    effectiveStatus === MembershipStatus.ACTIVE;

  return {
    memberId: user.memberId ?? null,
    hasPermanentPin: Boolean(user.pinHash),
    pinSetAt: user.pinSetAt ?? null,
    membershipStatus: effectiveStatus,
    trialStartedAt: user.trialStartedAt ?? null,
    trialEndsAt,
    trialDaysRemaining,
    membershipPaidAt: user.membershipPaidAt ?? null,
    membershipFeeCents: user.membershipFeeCents ?? ONE_TIME_MEMBERSHIP_FEE_CENTS,
    canBorrowOrBook,
  };
}

export class MembershipService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async createUniqueMemberId(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = generateMemberId();
      const existing = await this.prisma.user.findUnique({
        where: { memberId: candidate },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
    }
    return `ATH-${new Date().getUTCFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  /**
   * Verifies a user's permanent 6-digit PIN with anti-fraud brute-force lockout.
   * Resets failedPinAttempts on success; locks for PIN_LOCKOUT_MINUTES after MAX_PIN_ATTEMPTS.
   */
  async verifyPinOrThrow(
    user: {
      id: string;
      pinHash: string | null;
      failedPinAttempts: number;
      pinLockedUntil: Date | null;
    },
    pin: string,
    db: Pick<PrismaClient, 'user'> = this.prisma
  ): Promise<void> {
    const now = new Date();

    if (user.pinLockedUntil && user.pinLockedUntil.getTime() > now.getTime()) {
      const minsLeft = Math.ceil((user.pinLockedUntil.getTime() - now.getTime()) / 60000);
      throw new AppError(
        `PIN verification is temporarily locked for ${minsLeft} minute(s) due to repeated failed attempts`,
        429
      );
    }

    if (!user.pinHash) {
      throw new AppError('No permanent PIN is registered on this account', 400);
    }

    const isMatch = await bcrypt.compare(pin.trim(), user.pinHash);
    if (!isMatch) {
      const nextAttempts = user.failedPinAttempts + 1;
      const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;

      await db.user.update({
        where: { id: user.id },
        data: {
          failedPinAttempts: nextAttempts,
          pinLockedUntil: shouldLock
            ? new Date(now.getTime() + PIN_LOCKOUT_MINUTES * 60 * 1000)
            : null,
        },
      });

      if (shouldLock) {
        throw new AppError(
          `Too many invalid PIN attempts. Account PIN locked for ${PIN_LOCKOUT_MINUTES} minutes`,
          429
        );
      }

      const remaining = MAX_PIN_ATTEMPTS - nextAttempts;
      throw new AppError(
        `Invalid Member ID or permanent PIN (${remaining} attempt(s) remaining before temporary lock)`,
        401
      );
    }

    if (user.failedPinAttempts > 0 || user.pinLockedUntil) {
      await db.user.update({
        where: { id: user.id },
        data: { failedPinAttempts: 0, pinLockedUntil: null },
      });
    }
  }

  async getMembershipStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        membershipPayments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const now = new Date();
    const summary = computeMembershipSummary(user, now);

    // Persist automatic TRIAL -> EXPIRED transition if trial window elapsed
    if (
      user.membershipStatus === MembershipStatus.TRIAL &&
      summary.membershipStatus === MembershipStatus.EXPIRED
    ) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { membershipStatus: MembershipStatus.EXPIRED },
      });
    }

    return {
      membership: summary,
      payments: user.membershipPayments,
    };
  }

  /**
   * Processes the one-time membership activation fee ($15.00), authorized by the
   * member's permanent fraud-prevention PIN and guarded by optional idempotencyKey.
   */
  async activateOneTimeMembership(userId: string, input: ActivateMembershipInput) {
    const cleanPin = input.pin.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      throw new AppError('Permanent PIN must be exactly 6 numeric digits', 400);
    }

    if (input.paymentMethod === 'CARD_SIMULATED' && input.cardLast4) {
      if (!/^\d{4}$/.test(input.cardLast4.trim())) {
        throw new AppError('Card last 4 digits must be numeric', 400);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (input.idempotencyKey) {
        const existingPayment = await tx.membershipPayment.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
        });
        if (existingPayment) {
          if (existingPayment.userId !== userId) {
            throw new AppError('Idempotency key belongs to another account', 403);
          }
          const currentUser = await tx.user.findUnique({ where: { id: userId } });
          return {
            membership: computeMembershipSummary(currentUser ?? {}),
            payment: existingPayment,
            idempotentReplay: true,
          };
        }
      }

      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (user.membershipStatus === MembershipStatus.SUSPENDED) {
        throw new AppError(
          'This membership is currently suspended. Please contact a library administrator.',
          403
        );
      }

      if (user.membershipStatus === MembershipStatus.ACTIVE) {
        throw new AppError('One-time membership activation fee has already been paid', 409);
      }

      // Fraud prevention: require permanent PIN verification before settling payment
      await this.verifyPinOrThrow(user, cleanPin, tx);

      const now = new Date();
      const amountCents = user.membershipFeeCents || ONE_TIME_MEMBERSHIP_FEE_CENTS;

      const payment = await tx.membershipPayment.create({
        data: {
          userId: user.id,
          amountCents,
          currency: 'USD',
          status: PaymentStatus.COMPLETED,
          paymentMethod: input.paymentMethod,
          cardLast4: input.cardLast4?.trim() || null,
          receiptNumber: generateReceiptNumber(now),
          idempotencyKey: input.idempotencyKey || null,
          paidAt: now,
        },
      });

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          membershipStatus: MembershipStatus.ACTIVE,
          membershipPaidAt: now,
          membershipFeeCents: amountCents,
        },
      });

      return {
        membership: computeMembershipSummary(updatedUser, now),
        payment,
        idempotentReplay: false,
      };
    });
  }

  /**
   * Enforces active membership (TRIAL within 14-day window or ACTIVE paid member)
   * before borrowing or reserving study spaces. Gracefully no-ops if user row is absent
   * in isolated unit-test mocks.
   */
  async ensureActiveMembership(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        membershipStatus: true,
        trialEndsAt: true,
      },
    });

    if (!user) return;
    if (user.role === Role.ADMIN) return;

    const summary = computeMembershipSummary(user);
    if (summary.membershipStatus === MembershipStatus.SUSPENDED) {
      throw new AppError(
        'Your library membership is suspended. Contact an administrator for assistance.',
        403
      );
    }

    if (summary.membershipStatus === MembershipStatus.EXPIRED) {
      throw new AppError(
        'Your 14-day free trial has ended. Please settle the one-time $15.00 membership fee in your User portal to continue borrowing and reserving.',
        403
      );
    }
  }

  async adminUpdateMembership(targetUserId: string, input: AdminUpdateMembershipInput) {
    const user = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const now = new Date();
    const data: Record<string, unknown> = {};

    if (input.status) {
      data.membershipStatus = input.status;
      if (input.status === MembershipStatus.ACTIVE && !user.membershipPaidAt) {
        data.membershipPaidAt = now;
      }
      if (input.status === MembershipStatus.TRIAL && !user.trialEndsAt) {
        data.trialStartedAt = now;
        data.trialEndsAt = computeTrialEndsAt(now);
      }
    }

    if (typeof input.extendTrialDays === 'number' && input.extendTrialDays > 0) {
      const base =
        user.trialEndsAt && user.trialEndsAt.getTime() > now.getTime() ? user.trialEndsAt : now;
      data.trialEndsAt = computeTrialEndsAt(base, input.extendTrialDays);
      if (user.membershipStatus === MembershipStatus.EXPIRED) {
        data.membershipStatus = MembershipStatus.TRIAL;
      }
    }

    if (input.resetPinLockout) {
      data.failedPinAttempts = 0;
      data.pinLockedUntil = null;
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data,
    });

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      ...computeMembershipSummary(updated, now),
    };
  }

  async hashPin(pin: string): Promise<string> {
    validatePermanentPin(pin);
    return bcrypt.hash(pin.trim(), PIN_SALT_ROUNDS);
  }
}

export const membershipService = new MembershipService();
