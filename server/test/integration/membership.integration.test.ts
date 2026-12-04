import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

describe('Membership, 14-Day Trial, Permanent PIN & One-Time Fee API (Integration)', () => {
  const email = `membership_int_${Date.now()}@test.com`;
  const password = 'Password123!';
  const permanentPin = '482917';
  let createdUserId: string | null = null;

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.delete({ where: { id: createdUserId } }).catch(() => {});
    }
  });

  it('registers with 14-day trial & Member ID, signs in with Member ID + PIN, and settles one-time fee', async () => {
    // 1. Register with chosen permanent PIN
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email,
      password,
      pin: permanentPin,
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.user.memberId).toMatch(/^ATH-\d{4}-\d{6}$/);
    expect(registerRes.body.user.membershipStatus).toBe('TRIAL');
    expect(registerRes.body.user.trialDaysRemaining).toBe(14);
    expect(registerRes.body.user.hasPermanentPin).toBe(true);
    expect(registerRes.body.user.pinHash).toBeUndefined();

    createdUserId = registerRes.body.user.id;
    const memberId = registerRes.body.user.memberId as string;

    // 2. Sign in using Library Member ID + Permanent PIN
    const pinLoginRes = await request(app).post('/api/auth/login-pin').send({
      memberId,
      pin: permanentPin,
    });

    expect(pinLoginRes.status).toBe(200);
    expect(pinLoginRes.body.token).toBeTruthy();
    const token = pinLoginRes.body.token as string;

    // 3. Verify GET /api/membership/status
    const statusRes = await request(app)
      .get('/api/membership/status')
      .set('Authorization', `Bearer ${token}`);

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.membership.membershipStatus).toBe('TRIAL');
    expect(statusRes.body.payments).toEqual([]);

    // 4. Rejects one-time activation when PIN is wrong
    const badPinRes = await request(app)
      .post('/api/membership/activate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        pin: '999999',
        paymentMethod: 'CARD_SIMULATED',
        cardLast4: '4242',
      });

    expect(badPinRes.status).toBe(401);

    // 5. Activates one-time $15.00 membership fee with valid permanent PIN
    const idempotencyKey = `test-idem-${Date.now()}`;
    const activateRes = await request(app)
      .post('/api/membership/activate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        pin: permanentPin,
        paymentMethod: 'CARD_SIMULATED',
        cardLast4: '4242',
        idempotencyKey,
      });

    expect(activateRes.status).toBe(201);
    expect(activateRes.body.membership.membershipStatus).toBe('ACTIVE');
    expect(activateRes.body.payment.amountCents).toBe(1500);
    expect(activateRes.body.payment.receiptNumber).toMatch(/^RCP-\d{4}-/);

    // 6. Idempotent replay returns 200 without duplicate charge
    const replayRes = await request(app)
      .post('/api/membership/activate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        pin: permanentPin,
        paymentMethod: 'CARD_SIMULATED',
        cardLast4: '4242',
        idempotencyKey,
      });

    expect(replayRes.status).toBe(200);
    expect(replayRes.body.idempotentReplay).toBe(true);
    expect(replayRes.body.payment.receiptNumber).toBe(activateRes.body.payment.receiptNumber);
  });

  it('signs in Demo Member and Demo Admin via ID & Permanent PIN as ACTIVE accounts', async () => {
    const memberRes = await request(app).post('/api/auth/login-pin').send({
      memberId: 'ATH-2026-100201',
      pin: '246810',
    });
    expect(memberRes.status).toBe(200);
    expect(memberRes.body.token).toBeTruthy();
    expect(memberRes.body.user.email).toBe('user@library.com');
    expect(memberRes.body.user.role).toBe('USER');
    expect(memberRes.body.user.membershipStatus).toBe('ACTIVE');

    const adminRes = await request(app).post('/api/auth/login-pin').send({
      memberId: 'ATH-2026-000001',
      pin: '135790',
    });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.token).toBeTruthy();
    expect(adminRes.body.user.email).toBe('admin@library.com');
    expect(adminRes.body.user.role).toBe('ADMIN');
    expect(adminRes.body.user.membershipStatus).toBe('ACTIVE');
  });
});
