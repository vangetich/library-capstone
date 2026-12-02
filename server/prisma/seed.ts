import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient, Role, BorrowStatus, BookingStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface CatalogSeedBook {
  title: string;
  author: string;
  isbn: string;
  category: string;
  era?: string;
  region?: string;
  literaryTradition?: string;
  description?: string;
  imageUrl?: string;
  totalCopies: number;
  availableCopies: number;
}

async function main() {
  console.log('🌱 Seeding database...');

  const saltRounds = 10;
  const adminPassword = await bcrypt.hash('Admin123!', saltRounds);
  const userPassword = await bcrypt.hash('User123!', saltRounds);

  // 1. Seed Users (Admin + Demo Members)
  await prisma.user.upsert({
    where: { email: 'admin@library.com' },
    update: {},
    create: {
      name: 'Library Admin',
      email: 'admin@library.com',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@library.com' },
    update: {},
    create: {
      name: 'Alex Morgan',
      email: 'user@library.com',
      password: userPassword,
      role: Role.USER,
    },
  });

  const secondUser = await prisma.user.upsert({
    where: { email: 'sam@library.com' },
    update: {},
    create: {
      name: 'Sam Rivera',
      email: 'sam@library.com',
      password: userPassword,
      role: Role.USER,
    },
  });

  // 2. Seed 450 Popular History & Classical Books (organized by era, region, literary tradition)
  const roadmapPath = path.resolve(__dirname, 'data', 'books-catalog.json');
  const roadmapBooks: CatalogSeedBook[] = fs.existsSync(roadmapPath)
    ? JSON.parse(fs.readFileSync(roadmapPath, 'utf8'))
    : [];

  const baseTimestamp = Date.now() - 60_000;
  if (roadmapBooks.length > 0) {
    await prisma.book.createMany({
      data: roadmapBooks.map((b, idx) => ({
        ...b,
        createdAt: new Date(baseTimestamp - (roadmapBooks.length - idx) * 10),
      })),
      skipDuplicates: true,
    });
  }

  // 3. Seed 8 Core Catalog Books (newest createdAt so they appear first for quick demo & E2E flows)
  const now = Date.now();
  const coreBooks = [
    {
      title: 'Eloquent JavaScript (4th Edition)',
      author: 'Marijn Haverbeke',
      isbn: '978-1718504103',
      category: 'Programming',
      era: 'Contemporary',
      region: 'Europe',
      literaryTradition: 'Computer Science & Engineering',
      description:
        'A modern introduction to programming, focusing on JavaScript, browser environments, and Node.js with hands-on projects.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9781718504103-M.jpg',
      totalCopies: 5,
      availableCopies: 4,
      createdAt: new Date(now - 800),
    },
    {
      title: 'JavaScript: The Definitive Guide',
      author: 'David Flanagan',
      isbn: '978-1491952023',
      category: 'Programming',
      era: 'Contemporary',
      region: 'North America',
      literaryTradition: 'Computer Science & Engineering',
      description:
        'Master the world’s most-used programming language with comprehensive coverage of ES2020+, asynchronous patterns, and web APIs.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9781491952023-M.jpg',
      totalCopies: 3,
      availableCopies: 3,
      createdAt: new Date(now - 700),
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      category: 'Software Architecture',
      era: 'Contemporary',
      region: 'Europe',
      literaryTradition: 'Computer Science & Engineering',
      description:
        'The big ideas behind reliable, scalable, and maintainable distributed systems and modern database engines.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9781449373320-M.jpg',
      totalCopies: 4,
      availableCopies: 3,
      createdAt: new Date(now - 600),
    },
    {
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      category: 'Software Architecture',
      era: 'Contemporary',
      region: 'North America',
      literaryTradition: 'Computer Science & Engineering',
      description:
        'Practical principles, patterns, and practices for writing readable, testable, and maintainable production code.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780132350884-M.jpg',
      totalCopies: 2,
      availableCopies: 0, // Useful for testing "Out of Stock" badge & validation
      createdAt: new Date(now - 500),
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '978-0735211292',
      category: 'Self-Development',
      era: 'Contemporary',
      region: 'North America',
      literaryTradition: 'Behavioral Science & Non-Fiction',
      description:
        'An easy and proven way to build good habits, break bad ones, and master the tiny behaviors that lead to remarkable results.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg',
      totalCopies: 6,
      availableCopies: 5,
      createdAt: new Date(now - 400),
    },
    {
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt & David Thomas',
      isbn: '978-0135957059',
      category: 'Programming',
      era: 'Contemporary',
      region: 'North America',
      literaryTradition: 'Computer Science & Engineering',
      description:
        'Your journey to mastery—covering career development, architectural flexibility, and defensive coding techniques.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780135957059-M.jpg',
      totalCopies: 4,
      availableCopies: 4,
      createdAt: new Date(now - 300),
    },
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '978-0441172719',
      category: 'Science Fiction',
      era: '20th Century',
      region: 'North America',
      literaryTradition: 'Speculative Classics',
      description:
        'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780441172719-M.jpg',
      totalCopies: 3,
      availableCopies: 2,
      createdAt: new Date(now - 200),
    },
    {
      title: 'Thinking, Fast and Slow',
      author: 'Daniel Kahneman',
      isbn: '978-0374533557',
      category: 'Psychology',
      era: 'Contemporary',
      region: 'Global',
      literaryTradition: 'Behavioral Science & Non-Fiction',
      description:
        'A groundbreaking tour of the mind explaining the two systems that drive the way we think and make choices.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780374533557-M.jpg',
      totalCopies: 3,
      availableCopies: 3,
      createdAt: new Date(now - 100),
    },
  ];

  await prisma.book.createMany({
    data: coreBooks,
    skipDuplicates: true,
  });

  const eloquentJs = await prisma.book.findUniqueOrThrow({ where: { isbn: '978-1718504103' } });
  const definitiveJs = await prisma.book.findUniqueOrThrow({ where: { isbn: '978-1491952023' } });
  const ddia = await prisma.book.findUniqueOrThrow({ where: { isbn: '978-1449373320' } });

  // 4. Seed Reading List item for demoUser
  await prisma.readingList.upsert({
    where: {
      userId_bookId: {
        userId: demoUser.id,
        bookId: ddia.id,
      },
    },
    update: {},
    create: {
      userId: demoUser.id,
      bookId: ddia.id,
    },
  });

  // 5. Seed Sample Borrow Requests (1 Approved, 1 Pending for Admin queue)
  const existingBorrows = await prisma.borrowRequest.count();
  if (existingBorrows === 0) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    await prisma.borrowRequest.createMany({
      data: [
        {
          userId: demoUser.id,
          bookId: eloquentJs.id,
          status: BorrowStatus.APPROVED,
          dueDate,
        },
        {
          userId: secondUser.id,
          bookId: ddia.id,
          status: BorrowStatus.PENDING,
        },
      ],
    });
  }

  // 6. Seed Sample Space Booking (Great for testing conflict validation!)
  const existingBookings = await prisma.booking.count();
  if (existingBookings === 0) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const startTime = new Date(tomorrow);
    startTime.setHours(10, 0, 0, 0);

    const endTime = new Date(tomorrow);
    endTime.setHours(12, 0, 0, 0);

    await prisma.booking.create({
      data: {
        userId: secondUser.id,
        roomName: 'Study Room A',
        bookingDate: tomorrow,
        startTime,
        endTime,
        status: BookingStatus.CONFIRMED,
      },
    });
  }

  // 7. Seed Sample Review (so average rating displays immediately)
  await prisma.review.upsert({
    where: {
      userId_bookId: {
        userId: secondUser.id,
        bookId: definitiveJs.id,
      },
    },
    update: {},
    create: {
      userId: secondUser.id,
      bookId: definitiveJs.id,
      rating: 5,
      comment: 'Comprehensive reference guide—essential for mastering async JavaScript.',
    },
  });

  const totalBooks = roadmapBooks.length + coreBooks.length;
  console.log(`✅ Seed complete! (${totalBooks} books in catalog: ${roadmapBooks.length} roadmap + ${coreBooks.length} core)`);
  console.log('   Admin Login: admin@library.com / Admin123!');
  console.log('   User Login:  user@library.com  / User123!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
