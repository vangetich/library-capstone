import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';
import { StudyGroupService } from '../../src/services/studyGroup.service';
import { BookingService } from '../../src/services/booking.service';

describe('StudyGroupService (Unit Tests)', () => {
  let prismaMock: DeepMockProxy<PrismaClient>;
  let bookingMock: { createBooking: ReturnType<typeof vi.fn> };
  let studyGroupService: StudyGroupService;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaClient>();
    mockReset(prismaMock);
    bookingMock = {
      createBooking: vi.fn().mockResolvedValue({
        id: 'bk_1',
        roomName: 'Collaboration Lab',
      }),
    };
    studyGroupService = new StudyGroupService(
      prismaMock,
      bookingMock as unknown as BookingService
    );
  });

  it('creates a study group with an invite code and creator as OWNER', async () => {
    prismaMock.studyGroup.create.mockResolvedValue({
      id: 'g1',
      name: 'JavaScript Learners Club',
      inviteCode: 'ATH-ABC12',
      creatorId: 'u1',
    } as any);

    const group = await studyGroupService.createGroup('u1', {
      name: '  JavaScript Learners Club  ',
      topic: 'Programming',
    });

    expect(group.name).toBe('JavaScript Learners Club');
    expect(prismaMock.studyGroup.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'JavaScript Learners Club',
          creatorId: 'u1',
          members: { create: { userId: 'u1', role: 'OWNER' } },
        }),
      })
    );
  });

  it('joins a group by invite code and rejects duplicate membership with 409', async () => {
    prismaMock.studyGroup.findFirst.mockResolvedValue({
      id: 'g1',
      name: 'JavaScript Learners Club',
      inviteCode: 'ATH-12345',
    } as any);
    prismaMock.groupMember.findUnique.mockResolvedValueOnce(null);
    prismaMock.groupMember.create.mockResolvedValueOnce({ id: 'm2' } as any);

    const res = await studyGroupService.joinGroup('u2', 'ath-12345');
    expect(res.groupId).toBe('g1');

    prismaMock.groupMember.findUnique.mockResolvedValueOnce({ id: 'm2' } as any);
    await expect(studyGroupService.joinGroup('u2', 'ATH-12345')).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('enforces membership when adding shared books or booking group rooms', async () => {
    prismaMock.groupMember.findUnique.mockResolvedValueOnce(null);
    await expect(
      studyGroupService.addBookToGroup('outsider', 'g1', 'b1')
    ).rejects.toMatchObject({ statusCode: 403 });

    prismaMock.groupMember.findUnique.mockResolvedValueOnce({ id: 'm1' } as any);
    prismaMock.groupBooking.create.mockResolvedValueOnce({
      id: 'gb1',
      groupId: 'g1',
      bookingId: 'bk_1',
      title: 'Weekly Code Review',
    } as any);

    const gb = await studyGroupService.createGroupBooking('u1', 'g1', {
      roomName: 'Collaboration Lab',
      bookingDate: '2026-12-10T00:00:00.000Z',
      startTime: '2026-12-10T14:00:00.000Z',
      endTime: '2026-12-10T16:00:00.000Z',
      title: 'Weekly Code Review',
    });

    expect(bookingMock.createBooking).toHaveBeenCalledOnce();
    expect(gb.bookingId).toBe('bk_1');
  });

  it('deletes the study group automatically when the last member leaves', async () => {
    prismaMock.groupMember.findUnique.mockResolvedValue({ id: 'm1' } as any);
    prismaMock.groupMember.delete.mockResolvedValue({ id: 'm1' } as any);
    prismaMock.groupMember.count.mockResolvedValue(0);
    prismaMock.studyGroup.delete.mockResolvedValue({ id: 'g1' } as any);

    const result = await studyGroupService.leaveGroup('u1', 'g1');
    expect(result.deleted).toBe(true);
    expect(prismaMock.studyGroup.delete).toHaveBeenCalledWith({ where: { id: 'g1' } });
  });
});
