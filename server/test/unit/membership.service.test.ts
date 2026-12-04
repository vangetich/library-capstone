import { describe, it, expect, beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { MembershipStatus, PaymentStatus, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  computeMembershipSummary,
  computeTrialEndsAt,
  generateMemberId,
  generatePermanentPin,
  MAX_PIN_ATTEMPTS,
  MembershipService,
  ONE_TIME_MEMBERSHIP_FEE_CENTS,
  TRIAL_DURATION_DAYS,
  validatePermanentPin,
} from '../../src/services/membership.service';
import { AuthService } from '../../src/services/auth.service';

describe('MembershipService & Fraud-Prevention PIN (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let membershipService: MembershipService;
  let authService: AuthService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    membershipService = new MembershipService(prismaMock);
    authService = new AuthService(prismaMock);
  });

  describe('Pure Helpers & PIN Validation', () => {
    it('generates formatted Library Member IDs (ATH-YYYY-XXXXXX)', () => {
      const id = generateMemberId(new Date('2026-06-15T00:00:00Z'));
      expect(id).toMatch(/^ATH-2026-\d{6}$/);
    });

    it('rejects non-6-digit, repeated, and sequential PINs', () => {
      expect(() => validatePermanentPin('12345')).toThrow(/6 numeric digits/);
      expect(() => validatePermanentPin('12ab56')).toThrow(/6 numeric digits/);
      expect(() => validatePermanentPin('111111')).toThrow(/too predictable/);
      expect(() => validatePermanentPin('000000')).toThrow(/too predictable/);
      expect(() => validatePermanentPin('123456')).toThrow(/too predictable/);
      expect(() => validatePermanentPin('654321')).toThrow(/too predictable/);
      expect(() => validatePermanentPin('482917')).not.toThrow();
    });

    it('auto-generates valid non-trivial 6-digit permanent PINs', () => {
      for (let i = 0; i < 10; i += 1) {
        const pin = generatePermanentPin();
        expect(pin).toMatch(/^\d{6}$/);
        expect(() => validatePermanentPin(pin)).not.toThrow();
      }
    });

    it('computes 14-day trial remaining days and auto-expires past trialEndsAt', () => {
      const now = new Date('2026-12-01T12:00:00Z');
      const activeTrialEnd = computeTrialEndsAt(now, TRIAL_DURATION_DAYS);
      const activeSummary = computeMembershipSummary(
        {
          role: Role.USER,
          memberId: 'ATH-2026-482917',
          pinHash: 'hashed',
          membershipStatus: MembershipStatus.TRIAL,
          trialStartedAt: now,
          trialEndsAt: activeTrialEnd,
        },
        now
      );

      expect(activeSummary.membershipStatus).toBe(MembershipStatus.TRIAL);
      expect(activeSummary.trialDaysRemaining).toBe(14);
      expect(activeSummary.canBorrowOrBook).toBe(true);

      const expiredNow = new Date(activeTrialEnd.getTime() + 1000);
      const expiredSummary = computeMembershipSummary(
        {
          role: Role.USER,
          memberId: 'ATH-2026-482917',
          pinHash: 'hashed',
          membershipStatus: MembershipStatus.TRIAL,
          trialStartedAt: now,
          trialEndsAt: activeTrialEnd,
        },
        expiredNow
      );

      expect(expiredSummary.membershipStatus).toBe(MembershipStatus.EXPIRED);
      expect(expiredSummary.trialDaysRemaining).toBe(0);
      expect(expiredSummary.canBorrowOrBook).toBe(false);
    });
  });

  describe('PIN Verification & Anti-Fraud Lockout', () => {
    it('locks PIN verification for 15 minutes after MAX_PIN_ATTEMPTS failures', async () => {
      const pinHash = await bcrypt.hash('482917', 10);
      const user = {
        id: 'user_1',
        pinHash,
        failedPinAttempts: MAX_PIN_ATTEMPTS - 1,
        pinLockedUntil: null,
      };

      prismaMock.user.update.mockResolvedValue({} as any);

      await expect(membershipService.verifyPinOrThrow(user, '999999')).rejects.toMatchObject({
        statusCode: 429,
      });

      const updateCall = prismaMock.user.update.mock.calls[0][0];
      expect(updateCall.data.failedPinAttempts).toBe(MAX_PIN_ATTEMPTS);
      expect(updateCall.data.pinLockedUntil).toBeInstanceOf(Date);
    });

    it('rejects verification while pinLockedUntil is in the future', async () => {
      const pinHash = await bcrypt.hash('482917', 10);
      const user = {
        id: 'user_1',
        pinHash,
        failedPinAttempts: MAX_PIN_ATTEMPTS,
        pinLockedUntil: new Date(Date.now() + 10 * 60 * 1000),
      };

      await expect(membershipService.verifyPinOrThrow(user, '482917')).rejects.toMatchObject({
        statusCode: 429,
      });
    });

    it('logs in via Member ID and permanent PIN and resets failed attempts', async () => {
      const pinHash = await bcrypt.hash('482917', 10);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user_99',
        name: 'Clara Oswald',
        email: 'clara@library.com',
        password: 'hashed_password',
        role: Role.USER,
        memberId: 'ATH-2026-482917',
        pinHash,
        pinSetAt: new Date(),
        failedPinAttempts: 2,
        pinLockedUntil: null,
        membershipStatus: MembershipStatus.TRIAL,
        trialStartedAt: new Date(),
        trialEndsAt: new Date(Date.now() + 10 * 86400000),
        membershipPaidAt: null,
        membershipFeeCents: ONE_TIME_MEMBERSHIP_FEE_CENTS,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);
      prismaMock.user.update.mockResolvedValue({} as any);

      const res = await authService.loginWithPin({
        memberId: 'ath-2026-482917',
        pin: '482917',
      });

      expect(res.token).toBeTruthy();
      expect(res.user.memberId).toBe('ATH-2026-482917');
      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: 'user_99' },
        data: { failedPinAttempts: 0, pinLockedUntil: null },
      });
    });
  });

  describe('One-Time Membership Activation & Enforcement', () => {
    it('settles one-time $15.00 fee with valid PIN and records receipt in transaction', async () => {
      const pinHash = await bcrypt.hash('482917', 10);
      const baseUser = {
        id: 'user_1',
        role: Role.USER,
        memberId: 'ATH-2026-482917',
        pinHash,
        pinSetAt: new Date(),
        failedPinAttempts: 0,
        pinLockedUntil: null,
        membershipStatus: MembershipStatus.TRIAL,
        trialStartedAt: new Date(),
        trialEndsAt: new Date(Date.now() + 7 * 86400000),
        membershipPaidAt: null,
        membershipFeeCents: ONE_TIME_MEMBERSHIP_FEE_CENTS,
      };

      prismaMock.$transaction.mockImplementation(async (cb: any) => cb(prismaMock));
      prismaMock.membershipPayment.findUnique.mockResolvedValue(null);
      prismaMock.user.findUnique.mockResolvedValue(baseUser as any);
      prismaMock.membershipPayment.create.mockImplementation(async ({ data }: any) => ({
        id: 'pay_1',
        ...data,
        createdAt: new Date(),
      }));
      prismaMock.user.update.mockImplementation(async ({ data }: any) => ({
        ...baseUser,
        ...data,
      }));

      const result = await membershipService.activateOneTimeMembership('user_1', {
        pin: '482917',
        paymentMethod: 'CARD_SIMULATED',
        cardLast4: '4242',
        idempotencyKey: 'idem-key-123456',
      });

      expect(result.idempotentReplay).toBe(false);
      expect(result.payment.amountCents).toBe(1500);
      expect(result.payment.status).toBe(PaymentStatus.COMPLETED);
      expect(result.payment.receiptNumber).toMatch(/^RCP-\d{4}-[A-F0-9]{8}$/);
      expect(result.membership.membershipStatus).toBe(MembershipStatus.ACTIVE);
      expect(result.membership.canBorrowOrBook).toBe(true);
    });

    it('returns idempotent replay if idempotencyKey already exists', async () => {
      const existingPayment = {
        id: 'pay_existing',
        userId: 'user_1',
        amountCents: 1500,
        currency: 'USD',
        status: PaymentStatus.COMPLETED,
        paymentMethod: 'CARD_SIMULATED',
        cardLast4: '4242',
        receiptNumber: 'RCP-2026-ABCD1234',
        idempotencyKey: 'idem-key-123456',
        paidAt: new Date(),
        createdAt: new Date(),
      };

      prismaMock.$transaction.mockImplementation(async (cb: any) => cb(prismaMock));
      prismaMock.membershipPayment.findUnique.mockResolvedValue(existingPayment as any);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user_1',
        role: Role.USER,
        membershipStatus: MembershipStatus.ACTIVE,
        membershipPaidAt: new Date(),
      } as any);

      const result = await membershipService.activateOneTimeMembership('user_1', {
        pin: '482917',
        paymentMethod: 'CARD_SIMULATED',
        idempotencyKey: 'idem-key-123456',
      });

      expect(result.idempotentReplay).toBe(true);
      expect(result.payment.receiptNumber).toBe('RCP-2026-ABCD1234');
      expect(prismaMock.membershipPayment.create).not.toHaveBeenCalled();
    });

    it('blocks borrowing/booking when trial has expired and fee is unpaid', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user_expired',
        role: Role.USER,
        membershipStatus: MembershipStatus.TRIAL,
        trialEndsAt: new Date(Date.now() - 3600 * 1000),
      } as any);

      await expect(membershipService.ensureActiveMembership('user_expired')).rejects.toMatchObject({
        statusCode: 403,
      });
    });
  });
});
