import { PrismaClient, Role, BorrowStatus, BookingStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const saltRounds = 10;
  const adminPassword = await bcrypt.hash('Admin123!', saltRounds);
  const userPassword = await bcrypt.hash('User123!', saltRounds);

  // 1. Seed Users (Admin + Demo Members)
  const admin = await prisma.user.upsert({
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

  // 2. Seed Books
  const booksData = [
    {
      title: 'Eloquent JavaScript (4th Edition)',
      author: 'Marijn Haverbeke',
      isbn: '978-1718504103',
      category: 'Programming',
      description:
        'A modern introduction to programming, focusing on JavaScript, browser environments, and Node.js with hands-on projects.',
      imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
      totalCopies: 5,
      availableCopies: 4,
    },
    {
      title: 'JavaScript: The Definitive Guide',
      author: 'David Flanagan',
      isbn: '978-1491952023',
      category: 'Programming',
      description:
        'Master the world’s most-used programming language with comprehensive coverage of ES2020+, asynchronous patterns, and web APIs.',
      imageUrl: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      category: 'Software Architecture',
      description:
        'The big ideas behind reliable, scalable, and maintainable distributed systems and modern database engines.',
      imageUrl: 'https://images.unsplash.com/photo-1589998059171-988d887df646?auto=format&fit=crop&w=600&q=80',
      totalCopies: 4,
      availableCopies: 3,
    },
    {
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      category: 'Software Architecture',
      description:
        'Practical principles, patterns, and practices for writing readable, testable, and maintainable production code.',
      imageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
      totalCopies: 2,
      availableCopies: 0, // Useful for testing "Out of Stock" badge & validation
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '978-0735211292',
      category: 'Self-Development',
      description:
        'An easy and proven way to build good habits, break bad ones, and master the tiny behaviors that lead to remarkable results.',
      imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80',
      totalCopies: 6,
      availableCopies: 5,
    },
    {
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt & David Thomas',
      isbn: '978-0135957059',
      category: 'Programming',
      description:
        'Your journey to mastery—covering career development, architectural flexibility, and defensive coding techniques.',
      imageUrl: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=600&q=80',
      totalCopies: 4,
      availableCopies: 4,
    },
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '978-0441172719',
      category: 'Science Fiction',
      description:
        'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world.',
      imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
      totalCopies: 3,
      availableCopies: 2,
    },
    {
      title: 'Thinking, Fast and Slow',
      author: 'Daniel Kahneman',
      isbn: '978-0374533557',
      category: 'Psychology',
      description:
        'A groundbreaking tour of the mind explaining the two systems that drive the way we think and make choices.',
      imageUrl: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=600&q=80',
      totalCopies: 3,
      availableCopies: 3,
    },
  ];

  const createdBooks = [];
  for (const book of booksData) {
    const upserted = await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book,
    });
    createdBooks.push(upserted);
  }

  const eloquentJs = createdBooks[0];
  const definitiveJs = createdBooks[1];
  const ddia = createdBooks[2];

  // 3. Seed Reading List item for demoUser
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

  // 4. Seed Sample Borrow Requests (1 Approved, 1 Pending for Admin queue)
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

  // 5. Seed Sample Space Booking (Great for testing conflict validation!)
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

  // 6. Seed Sample Review (so average rating displays immediately)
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

  console.log('✅ Seed complete!');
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