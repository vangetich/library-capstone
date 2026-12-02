import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/services/auth.service';
import { authenticate, requireRole } from '../../src/middleware/auth.middleware';
import { Request, Response, NextFunction } from 'express';

describe('AuthService (Unit Tests with Mocked Prisma)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let authService: AuthService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    authService = new AuthService(prismaMock);
  });

  describe('register', () => {
    it('should hash password, create a USER, and return a valid JWT token', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      prismaMock.user.create.mockImplementation(async ({ data }: any) => ({
        id: 'user_123',
        name: data.name,
        email: data.email,
        password: data.password,
        role: Role.USER,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const result = await authService.register({
        name: 'Jane Doe',
        email: 'JANE@Library.com',
        password: 'Password123!',
      });

      // Verifies email normalization
      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'jane@library.com' },
      });

      // Verifies password was hashed (not stored in plaintext)
      const createCallArg = prismaMock.user.create.mock.calls[0][0];
      expect(createCallArg.data.password).not.toBe('Password123!');
      const isMatch = await bcrypt.compare('Password123!', createCallArg.data.password);
      expect(isMatch).toBe(true);

      // Verifies safe response payload & valid JWT
      expect(result.user).toEqual({
        id: 'user_123',
        name: 'Jane Doe',
        email: 'jane@library.com',
        role: Role.USER,
      });
      expect((result.user as any).password).toBeUndefined();
      expect(typeof result.token).toBe('string');

      const decoded = jwt.decode(result.token) as any;
      expect(decoded.userId).toBe('user_123');
      expect(decoded.role).toBe(Role.USER);
    });

    it('should throw a 409 error if the email is already registered', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'existing_1',
        name: 'Existing User',
        email: 'jane@library.com',
        password: 'hashed_password',
        role: Role.USER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(
        authService.register({
          name: 'Jane Doe',
          email: 'jane@library.com',
          password: 'Password123!',
        })
      ).rejects.toMatchObject({
        message: 'An account with this email already exists',
        statusCode: 409,
      });

      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should return user profile and JWT when credentials are valid', async () => {
      const hashedPassword = await bcrypt.hash('SecretPass1!', 10);

      prismaMock.user.findUnique.mockResolvedValue({
        id: 'admin_1',
        name: 'Library Admin',
        email: 'admin@library.com',
        password: hashedPassword,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await authService.login({
        email: 'admin@library.com',
        password: 'SecretPass1!',
      });

      expect(result.user).toEqual({
        id: 'admin_1',
        name: 'Library Admin',
        email: 'admin@library.com',
        role: Role.ADMIN,
      });
      expect(result.token).toBeTruthy();
    });

    it('should throw 401 when user does not exist', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'nobody@library.com',
          password: 'Password123!',
        })
      ).rejects.toMatchObject({
        message: 'Invalid email or password',
        statusCode: 401,
      });
    });

    it('should throw 401 when password is incorrect', async () => {
      const hashedPassword = await bcrypt.hash('CorrectPassword!', 10);

      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user_1',
        name: 'Alex Morgan',
        email: 'user@library.com',
        password: hashedPassword,
        role: Role.USER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(
        authService.login({
          email: 'user@library.com',
          password: 'WrongPassword!',
        })
      ).rejects.toMatchObject({
        message: 'Invalid email or password',
        statusCode: 401,
      });
    });
  });
});

describe('Auth & Role Middleware', () => {
  it('should reject non-ADMIN users with 403 on admin-only routes', () => {
    const req = {
      user: { userId: 'u1', email: 'user@library.com', role: Role.USER },
    } as Request;

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    requireRole(Role.ADMIN)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('should allow ADMIN users to proceed', () => {
    const req = {
      user: { userId: 'a1', email: 'admin@library.com', role: Role.ADMIN },
    } as Request;

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    requireRole(Role.ADMIN)(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it('should reject requests missing a Bearer token with 401', () => {
    const req = { headers: {} } as Request;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});