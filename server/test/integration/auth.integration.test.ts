import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

describe('Auth API (Integration)', () => {
  const email = `auth_int_${Date.now()}@test.com`;
  const password = 'Password123!';
  let createdUserId: string | null = null;

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.delete({ where: { id: createdUserId } }).catch(() => {});
    }
  });

  it('registers a new user, logs in, and resolves /api/auth/me', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Integration Tester', email, password });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.user.email).toBe(email);
    expect(registerRes.body.token).toBeTruthy();
    createdUserId = registerRes.body.user.id;

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(email);
  });

  it('rejects unauthenticated /api/auth/me requests with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
