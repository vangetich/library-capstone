import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

describe('Booking Conflict API (Integration)', () => {
  const email = `booking_int_${Date.now()}@test.com`;
  const password = 'Password123!';
  let token = '';
  let userId = '';

  beforeAll(async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Booking Integration', email, password });
    token = reg.body.token;
    userId = reg.body.user.id;
  });

  afterAll(async () => {
    if (userId) {
      await prisma.booking.deleteMany({ where: { userId } }).catch(() => {});
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
  });

  it('creates a room reservation and prevents overlapping slots with 409', async () => {
    const future = new Date();
    future.setUTCDate(future.getUTCDate() + 25);
    const day = future.toISOString().split('T')[0];

    const first = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomName: 'Study Room A',
        bookingDate: `${day}T00:00:00.000Z`,
        startTime: `${day}T10:00:00.000Z`,
        endTime: `${day}T12:00:00.000Z`,
      });

    expect(first.status).toBe(201);
    expect(first.body.booking.status).toBe('CONFIRMED');

    const overlap = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roomName: 'Study Room A',
        bookingDate: `${day}T00:00:00.000Z`,
        startTime: `${day}T11:00:00.000Z`,
        endTime: `${day}T13:00:00.000Z`,
      });

    expect(overlap.status).toBe(409);
  });
});
