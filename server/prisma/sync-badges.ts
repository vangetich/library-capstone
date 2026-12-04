import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { BADGE_DEFINITIONS } from '../src/services/gamification.service';

const prisma = new PrismaClient();

async function main() {
  for (const b of BADGE_DEFINITIONS) {
    await prisma.badge.upsert({
      where: { code: b.code },
      update: {
        name: b.name,
        description: b.description,
        category: b.category,
      },
      create: {
        code: b.code,
        name: b.name,
        description: b.description,
        category: b.category,
      },
    });
  }

  const total = await prisma.badge.count();
  console.log(`Synced ${BADGE_DEFINITIONS.length} badge definitions. Total badges in DB: ${total}`);
}

main()
  .catch((err) => {
    console.error('Badge sync failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
