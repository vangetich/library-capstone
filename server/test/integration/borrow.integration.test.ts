import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

describe('Borrow & Availability API (Integration)', () => {
  const email = `borrow_int_${Date.now()}@test.com`;
  const password = 'Password123!';
  let token = '';
  let userId = '';
  let bookId = '';
  let borrowId = '';

  beforeAll(async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Borrow Integration', email, password });
    token = reg.body.token;
    userId = reg.body.user.id;

    const book = await prisma.book.create({
      data: {
        title: `Integration Borrow Book ${Date.now()}`,
        author: 'Integration Author',
        isbn: `978-9-${Date.now().toString().slice(-8)}`,
        category: 'Programming',
        totalCopies: 2,
        availableCopies: 2,
      },
    });
    bookId = book.id;
  });

  afterAll(async () => {
    if (borrowId) {
      await prisma.borrowRequest.delete({ where: { id: borrowId } }).catch(() => {});
    }
    if (bookId) {
      await prisma.book.delete({ where: { id: bookId } }).catch(() => {});
    }
    if (userId) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
  });

  it('creates a PENDING borrow request, rejects duplicate (409), and returns availability forecast', async () => {
    const createRes = await request(app)
      .post('/api/borrows')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookId });

    expect(createRes.status).toBe(201);
    expect(createRes.body.borrowRequest.status).toBe('PENDING');
    borrowId = createRes.body.borrowRequest.id;

    const dupRes = await request(app)
      .post('/api/borrows')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookId });

    expect(dupRes.status).toBe(409);

    const availRes = await request(app).get(`/api/books/${bookId}/availability`);
    expect(availRes.status).toBe(200);
    expect(availRes.body.prediction.availableNow).toBe(true);
  });
});
