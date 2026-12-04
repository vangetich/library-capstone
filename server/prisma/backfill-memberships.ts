import 'dotenv/config';
import { MembershipStatus, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  computeTrialEndsAt,
  generateMemberId,
  generatePermanentPin,
  ONE_TIME_MEMBERSHIP_FEE_CENTS,
} from '../src/services/membership.service';

const prisma = new PrismaClient();

const DEMO_ACCOUNTS = [
  {
    email: 'admin@library.com',
    name: 'Library Admin',
    passwordPlain: 'Admin123!',
    role: Role.ADMIN,
    memberId: 'ATH-2026-000001',
    pinPlain: '135790',
    membershipStatus: MembershipStatus.ACTIVE,
  },
  {
    email: 'user@library.com',
    name: 'Alex Morgan',
    passwordPlain: 'User123!',
    role: Role.USER,
    memberId: 'ATH-2026-100201',
    pinPlain: '246810',
    membershipStatus: MembershipStatus.ACTIVE,
  },
  {
    email: 'sam@library.com',
    name: 'Sam Rivera',
    passwordPlain: 'User123!',
    role: Role.USER,
    memberId: 'ATH-2026-100202',
    pinPlain: '749201',
    membershipStatus: MembershipStatus.ACTIVE,
  },
];

async function main() {
  const now = new Date();
  const saltRounds = 10;

  for (const acct of DEMO_ACCOUNTS) {
    const [passwordHash, pinHash] = await Promise.all([
      bcrypt.hash(acct.passwordPlain, saltRounds),
      bcrypt.hash(acct.pinPlain, saltRounds),
    ]);

    const user = await prisma.user.upsert({
      where: { email: acct.email },
      update: {
        memberId: acct.memberId,
        pinHash,
        pinSetAt: now,
        failedPinAttempts: 0,
        pinLockedUntil: null,
        membershipStatus: acct.membershipStatus,
        membershipPaidAt: now,
        membershipFeeCents: ONE_TIME_MEMBERSHIP_FEE_CENTS,
      },
      create: {
        name: acct.name,
        email: acct.email,
        password: passwordHash,
        role: acct.role,
        memberId: acct.memberId,
        pinHash,
        pinSetAt: now,
        failedPinAttempts: 0,
        pinLockedUntil: null,
        membershipStatus: acct.membershipStatus,
        trialStartedAt: now,
        trialEndsAt: computeTrialEndsAt(now),
        membershipPaidAt: now,
        membershipFeeCents: ONE_TIME_MEMBERSHIP_FEE_CENTS,
      },
      select: {
        id: true,
        email: true,
        role: true,
        memberId: true,
        membershipStatus: true,
      },
    });

    console.log(`Synced demo account: ${user.email} (${user.role}) -> ${user.memberId} [${user.membershipStatus}]`);
  }

  // Backfill any other existing users missing memberId or pinHash
  const legacyUsers = await prisma.user.findMany({
    where: {
      OR: [{ memberId: null }, { pinHash: null }],
    },
    select: { id: true, email: true, memberId: true, pinHash: true, trialEndsAt: true },
  });

  for (const legacy of legacyUsers) {
    const memberId = legacy.memberId || generateMemberId(now);
    const pinHash = legacy.pinHash || (await bcrypt.hash(generatePermanentPin(), saltRounds));

    await prisma.user.update({
      where: { id: legacy.id },
      data: {
        memberId,
        pinHash,
        pinSetAt: now,
        trialEndsAt: legacy.trialEndsAt ?? computeTrialEndsAt(now),
      },
    });

    console.log(`Backfilled legacy user: ${legacy.email} -> ${memberId}`);
  }

  const allUsers = await prisma.user.findMany({
    select: {
      email: true,
      role: true,
      memberId: true,
      membershipStatus: true,
      pinSetAt: true,
    },
    orderBy: { email: 'asc' },
  });

  console.log('\nCurrent DB users:', JSON.stringify(allUsers, null, 2));
}

main()
  .catch((err) => {
    console.error('Backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
