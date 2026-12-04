import { MembershipStatus, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import {
  computeMembershipSummary,
  computeTrialEndsAt,
  generatePermanentPin,
  MembershipService,
  ONE_TIME_MEMBERSHIP_FEE_CENTS,
  validatePermanentPin,
} from './membership.service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  pin?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginWithPinInput {
  memberId: string;
  pin: string;
}

export interface AuthUserPayload {
  id: string;
  name: string;
  email: string;
  role: Role;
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

export interface AuthResponse {
  token: string;
  user: AuthUserPayload;
  issuedPin?: string;
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = 10;

function generateToken(payload: { userId: string; email: string; role: Role }): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function toAuthUserPayload(user: {
  id: string;
  name: string;
  email: string;
  role: Role;
  memberId?: string | null;
  pinHash?: string | null;
  pinSetAt?: Date | null;
  membershipStatus?: MembershipStatus;
  trialStartedAt?: Date | null;
  trialEndsAt?: Date | null;
  membershipPaidAt?: Date | null;
  membershipFeeCents?: number;
}): AuthUserPayload {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...computeMembershipSummary(user),
  };
}

export class AuthService {
  private membership: MembershipService;

  constructor(private prisma: PrismaClient = defaultPrisma) {
    this.membership = new MembershipService(prisma);
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new AppError('An account with this email already exists', 409);
    }

    const rawPin = input.pin?.trim() || generatePermanentPin();
    validatePermanentPin(rawPin);

    const [hashedPassword, hashedPin, memberId] = await Promise.all([
      bcrypt.hash(input.password, SALT_ROUNDS),
      bcrypt.hash(rawPin, SALT_ROUNDS),
      this.membership.createUniqueMemberId(),
    ]);

    const now = new Date();
    const trialEndsAt = computeTrialEndsAt(now);

    const user = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: Role.USER,
        memberId,
        pinHash: hashedPin,
        pinSetAt: now,
        membershipStatus: MembershipStatus.TRIAL,
        trialStartedAt: now,
        trialEndsAt,
        membershipFeeCents: ONE_TIME_MEMBERSHIP_FEE_CENTS,
      },
    });

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: toAuthUserPayload(user),
      issuedPin: input.pin ? undefined : rawPin,
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.password);

    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: toAuthUserPayload(user),
    };
  }

  async loginWithPin(input: LoginWithPinInput): Promise<AuthResponse> {
    const normalizedMemberId = input.memberId.trim().toUpperCase();
    const cleanPin = input.pin.trim();

    if (!normalizedMemberId || !/^\d{6}$/.test(cleanPin)) {
      throw new AppError('Valid Library Member ID and 6-digit permanent PIN are required', 400);
    }

    const user = await this.prisma.user.findUnique({
      where: { memberId: normalizedMemberId },
    });

    if (!user) {
      throw new AppError('Invalid Member ID or permanent PIN', 401);
    }

    await this.membership.verifyPinOrThrow(user, cleanPin);

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: toAuthUserPayload(user),
    };
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        memberId: true,
        pinHash: true,
        pinSetAt: true,
        membershipStatus: true,
        trialStartedAt: true,
        trialEndsAt: true,
        membershipPaidAt: true,
        membershipFeeCents: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    return {
      ...toAuthUserPayload(user),
      createdAt: user.createdAt,
    };
  }
}

export const authService = new AuthService();
