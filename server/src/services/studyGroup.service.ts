import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { AppError } from '../middleware/error.middleware';
import { BookingService, bookingService } from './booking.service';

export interface CreateStudyGroupInput {
  name: string;
  description?: string;
  topic?: string;
}

export interface CreateGroupBookingInput {
  roomName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  title?: string;
}

function generateInviteCode(): string {
  return `ATH-${crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5)}`;
}

export class StudyGroupService {
  private bookings: BookingService;

  constructor(private prisma: PrismaClient = defaultPrisma, bookings?: BookingService) {
    this.bookings = bookings ?? (prisma === defaultPrisma ? bookingService : new BookingService(prisma));
  }

  async createGroup(userId: string, input: CreateStudyGroupInput) {
    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      throw new AppError('Study group name must be at least 2 characters', 400);
    }

    const group = await this.prisma.studyGroup.create({
      data: {
        name: cleanName,
        description: input.description?.trim() || null,
        topic: input.topic?.trim() || null,
        inviteCode: generateInviteCode(),
        creatorId: userId,
        members: {
          create: {
            userId,
            role: 'OWNER',
          },
        },
      },
      include: {
        creator: { select: { id: true, name: true } },
        _count: { select: { members: true, books: true, bookings: true } },
      },
    });

    return group;
  }

  async getGroupsOverview(userId: string) {
    const [myMemberships, allGroups] = await Promise.all([
      this.prisma.groupMember.findMany({
        where: { userId },
        include: {
          group: {
            include: {
              creator: { select: { id: true, name: true } },
              _count: { select: { members: true, books: true, bookings: true } },
            },
          },
        },
        orderBy: { joinedAt: 'desc' },
      }),
      this.prisma.studyGroup.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: { select: { id: true, name: true } },
          _count: { select: { members: true, books: true, bookings: true } },
        },
      }),
    ]);

    const myGroupIds = new Set(myMemberships.map((m) => m.groupId));
    const myGroups = myMemberships.map((m) => ({
      ...m.group,
      myRole: m.role,
    }));
    const discoverGroups = allGroups.filter((g) => !myGroupIds.has(g.id));

    return { myGroups, discoverGroups };
  }

  async getGroupDetail(groupId: string, userId: string) {
    const group = await this.prisma.studyGroup.findUnique({
      where: { id: groupId },
      include: {
        creator: { select: { id: true, name: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { joinedAt: 'asc' },
        },
        books: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                category: true,
                imageUrl: true,
                availableCopies: true,
              },
            },
          },
          orderBy: { addedAt: 'desc' },
        },
        bookings: {
          include: {
            booking: {
              include: { user: { select: { id: true, name: true } } },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!group) {
      throw new AppError('Study group not found', 404);
    }

    const membership = group.members.find((m) => m.userId === userId);
    return {
      ...group,
      isMember: Boolean(membership),
      myRole: membership?.role || null,
    };
  }

  async joinGroup(userId: string, identifier: string) {
    const clean = identifier.trim();
    const group = await this.prisma.studyGroup.findFirst({
      where: {
        OR: [{ id: clean }, { inviteCode: clean.toUpperCase() }],
      },
    });

    if (!group) {
      throw new AppError('Study group not found for this ID or invite code', 404);
    }

    const existing = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId: group.id } },
    });
    if (existing) {
      throw new AppError('You are already a member of this study group', 409);
    }

    await this.prisma.groupMember.create({
      data: { userId, groupId: group.id, role: 'MEMBER' },
    });

    return { message: `Joined ${group.name}`, groupId: group.id, groupName: group.name };
  }

  async inviteMemberByEmail(actorUserId: string, groupId: string, email: string) {
    const actorMembership = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId: actorUserId, groupId } },
    });
    if (!actorMembership) {
      throw new AppError('Forbidden: Only group members can invite peers', 403);
    }

    const invitee = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, name: true, email: true },
    });
    if (!invitee) {
      throw new AppError('No registered scholar found with that email address', 404);
    }

    const existing = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId: invitee.id, groupId } },
    });
    if (existing) {
      throw new AppError(`${invitee.name} is already a member of this group`, 409);
    }

    await this.prisma.groupMember.create({
      data: { userId: invitee.id, groupId, role: 'MEMBER' },
    });

    return { message: `Added ${invitee.name} to the study group`, member: invitee };
  }

  async leaveGroup(userId: string, groupId: string) {
    const membership = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (!membership) {
      throw new AppError('You are not a member of this group', 404);
    }

    await this.prisma.groupMember.delete({
      where: { id: membership.id },
    });

    const remainingCount = await this.prisma.groupMember.count({ where: { groupId } });
    if (remainingCount === 0) {
      await this.prisma.studyGroup.delete({ where: { id: groupId } });
      return { message: 'Left and disbanded empty study group', deleted: true };
    }

    return { message: 'Left study group', deleted: false };
  }

  async addBookToGroup(userId: string, groupId: string, bookId: string) {
    const membership = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (!membership) {
      throw new AppError('Forbidden: Join the group to add books to its shared reading list', 403);
    }

    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new AppError('Book not found', 404);
    }

    const existing = await this.prisma.groupBook.findUnique({
      where: { groupId_bookId: { groupId, bookId } },
    });
    if (existing) {
      throw new AppError('Volume is already on this group’s shared reading list', 409);
    }

    return this.prisma.groupBook.create({
      data: { groupId, bookId, addedById: userId },
      include: {
        book: { select: { id: true, title: true, author: true, category: true, imageUrl: true } },
      },
    });
  }

  async removeBookFromGroup(userId: string, groupId: string, bookId: string) {
    const membership = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (!membership) {
      throw new AppError('Forbidden: Only group members can edit the shared reading list', 403);
    }

    await this.prisma.groupBook.deleteMany({ where: { groupId, bookId } });
    return { message: 'Volume removed from group reading list', bookId };
  }

  async createGroupBooking(userId: string, groupId: string, input: CreateGroupBookingInput) {
    const membership = await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (!membership) {
      throw new AppError('Forbidden: Only group members can book rooms for this group', 403);
    }

    const booking = await this.bookings.createBooking({
      userId,
      roomName: input.roomName,
      bookingDate: input.bookingDate,
      startTime: input.startTime,
      endTime: input.endTime,
    });

    const groupBooking = await this.prisma.groupBooking.create({
      data: {
        groupId,
        bookingId: booking.id,
        title: input.title?.trim() || null,
      },
      include: {
        booking: true,
      },
    });

    return groupBooking;
  }
}

export const studyGroupService = new StudyGroupService();
