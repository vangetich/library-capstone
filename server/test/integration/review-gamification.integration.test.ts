import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

describe('Review & Gamification API (Integration)', () => {
  const email = `gamify_int_${Date.now()}@test.com`;
  const password = 'Password123!';
  let token = '';
  let userId = '';
  let bookId = '';

  beforeAll(async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Scholar Integration', email, password });
    token = reg.body.token;
    userId = reg.body.user.id;

    const book = await prisma.book.create({
      data: {
        title: `Integration Review Book ${Date.now()}`,
        author: 'Integration Author',
        isbn: `978-8-${Date.now().toString().slice(-8)}`,
        category: 'Classics',
        totalCopies: 1,
        availableCopies: 1,
      },
    });
    bookId = book.id;
  });

  afterAll(async () => {
    if (bookId) {
      await prisma.book.delete({ where: { id: bookId } }).catch(() => {});
    }
    if (userId) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
  });

  it('creates a book review and awards +30 XP on /api/gamification/profile', async () => {
    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bookId,
        rating: 5,
        comment: 'Rigorous archival edition with clear commentary.',
      });

    expect(reviewRes.status).toBe(201);

    const profileRes = await request(app)
      .get('/api/gamification/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profileRes.status).toBe(200);
    expect(profileRes.body.profile.xp).toBeGreaterThanOrEqual(30);
    expect(profileRes.body.profile.booksReviewed).toBeGreaterThanOrEqual(1);
  });
});
