import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient, Role, BorrowStatus, BookingStatus, MembershipStatus } from '@prisma/client';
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
  const adminPinHash = await bcrypt.hash('135790', saltRounds);
  const userPinHash = await bcrypt.hash('246810', saltRounds);
  const samPinHash = await bcrypt.hash('749201', saltRounds);
  const now = new Date();
  const trialEndsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  // 1. Seed Users (Admin + Demo Members)
  await prisma.user.upsert({
    where: { email: 'admin@library.com' },
    update: {
      memberId: 'ATH-2026-000001',
      pinHash: adminPinHash,
      pinSetAt: now,
      membershipStatus: MembershipStatus.ACTIVE,
      membershipPaidAt: now,
    },
    create: {
      name: 'Library Admin',
      email: 'admin@library.com',
      password: adminPassword,
      role: Role.ADMIN,
      memberId: 'ATH-2026-000001',
      pinHash: adminPinHash,
      pinSetAt: now,
      membershipStatus: MembershipStatus.ACTIVE,
      membershipPaidAt: now,
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@library.com' },
    update: {
      memberId: 'ATH-2026-100201',
      pinHash: userPinHash,
      pinSetAt: now,
      failedPinAttempts: 0,
      pinLockedUntil: null,
      membershipStatus: MembershipStatus.ACTIVE,
      trialStartedAt: now,
      trialEndsAt,
      membershipPaidAt: now,
    },
    create: {
      name: 'Alex Morgan',
      email: 'user@library.com',
      password: userPassword,
      role: Role.USER,
      memberId: 'ATH-2026-100201',
      pinHash: userPinHash,
      pinSetAt: now,
      membershipStatus: MembershipStatus.ACTIVE,
      trialStartedAt: now,
      trialEndsAt,
      membershipPaidAt: now,
    },
  });

  const secondUser = await prisma.user.upsert({
    where: { email: 'sam@library.com' },
    update: {
      memberId: 'ATH-2026-100202',
      pinHash: samPinHash,
      pinSetAt: now,
      membershipStatus: MembershipStatus.ACTIVE,
      membershipPaidAt: now,
    },
    create: {
      name: 'Sam Rivera',
      email: 'sam@library.com',
      password: userPassword,
      role: Role.USER,
      memberId: 'ATH-2026-100202',
      pinHash: samPinHash,
      pinSetAt: now,
      membershipStatus: MembershipStatus.ACTIVE,
      membershipPaidAt: now,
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

  // 3b. Seed 12 Philological Classical Editions (with call numbers, original titles, translators & provenance)
  const philologicalEditions = [
    {
      title: 'The Iliad',
      originalTitle: 'Ἰλιάς',
      author: 'Homer',
      isbn: '978-0226470498',
      callNumber: 'GR.EPI.001',
      category: 'Classical Antiquity',
      era: 'Ancient World',
      region: 'Mediterranean & Greece',
      literaryTradition: 'Classical Greek Tradition',
      century: 'c. 8th c. BCE',
      chronologySortKey: -750,
      translator: 'Richmond Lattimore',
      publisher: 'University of Chicago Press',
      publicationYear: 2011,
      format: 'Clothbound',
      bilingualFacingText: false,
      provenanceNote: 'North Alcove · Bay A, Shelf 1',
      readingProgress: 'Book IX, Lines 307–429',
      folios: ['Archaic Epic', 'Heroic Code'],
      description:
        'Homer’s foundational Archaic Greek epic in Richmond Lattimore’s line-for-line translation, preserving the meter and directness of the Greek.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780226470498-M.jpg',
      totalCopies: 4,
      availableCopies: 3,
    },
    {
      title: 'Antigone',
      originalTitle: 'Ἀντιγόνη',
      author: 'Sophocles',
      isbn: '978-0674995581',
      callNumber: 'GR.TRA.002',
      category: 'Classical Antiquity',
      era: 'Ancient World',
      region: 'Mediterranean & Greece',
      literaryTradition: 'Classical Greek Tradition',
      century: '5th c. BCE (441 BCE)',
      chronologySortKey: -441,
      translator: 'Hugh Lloyd-Jones',
      publisher: 'Loeb Classical Library',
      publicationYear: 1994,
      format: 'Hardcover',
      bilingualFacingText: true,
      provenanceNote: 'Loeb Green Case · Shelf 2',
      readingProgress: 'Lines 1–1353 (Complete)',
      folios: ['Attic Drama', 'Natural Law'],
      description:
        'Bilingual Loeb Classical Library edition of Sophocles’ Theban tragedy with facing Greek text edited and translated by Hugh Lloyd-Jones.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780674995581-M.jpg',
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'History of the Peloponnesian War',
      originalTitle: 'Ἱστορία τοῦ Πελοποννησιακοῦ Πολέμου',
      author: 'Thucydides',
      isbn: '978-0684827902',
      callNumber: 'GR.HIS.003',
      category: 'Classical Antiquity',
      era: 'Ancient World',
      region: 'Mediterranean & Greece',
      literaryTradition: 'Classical Greek Tradition',
      century: '5th c. BCE',
      chronologySortKey: -411,
      translator: 'Richard Crawley (rev. Robert B. Strassler)',
      publisher: 'Free Press / Landmark',
      publicationYear: 1996,
      format: 'Hardcover',
      bilingualFacingText: false,
      provenanceNote: 'Historiography Desk · Reference Folio',
      readingProgress: 'Book V, §84–116 (Melian Dialogue)',
      folios: ['Athenian Empire', 'Realpolitik'],
      description:
        'Landmark edition of Thucydides’ account of the war between Athens and Sparta, annotated with maps and marginal chronological headings.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780684827902-M.jpg',
      totalCopies: 3,
      availableCopies: 2,
    },
    {
      title: 'The Republic (Grube/Reeve Edition)',
      originalTitle: 'Πολιτεία',
      author: 'Plato',
      isbn: '978-0872201361',
      callNumber: 'GR.DIA.004',
      category: 'Philosophy & Ideas',
      era: 'Ancient World',
      region: 'Mediterranean & Greece',
      literaryTradition: 'Classical Greek Tradition',
      century: '4th c. BCE (c. 375 BCE)',
      chronologySortKey: -375,
      translator: 'G.M.A. Grube (rev. C.D.C. Reeve)',
      publisher: 'Hackett Publishing',
      publicationYear: 1992,
      format: 'Paperback',
      bilingualFacingText: false,
      provenanceNote: 'Philosophy Stack · Bay B, Shelf 4',
      readingProgress: 'Book VII, Stephanus 514a–521b',
      folios: ['Athenian Philosophy', 'Political Theory'],
      description:
        'Plato’s dialogue on justice, the soul, and the ideal city, keyed throughout to Stephanus pagination.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780872201361-M.jpg',
      totalCopies: 5,
      availableCopies: 4,
    },
    {
      title: 'The Art of Rhetoric',
      originalTitle: 'Τέχνη Ῥητορική',
      author: 'Aristotle',
      isbn: '978-0674997325',
      callNumber: 'GR.RHE.005',
      category: 'Philosophy & Ideas',
      era: 'Ancient World',
      region: 'Mediterranean & Greece',
      literaryTradition: 'Classical Greek Tradition',
      century: '4th c. BCE (c. 330 BCE)',
      chronologySortKey: -330,
      translator: 'J.H. Freese (rev. Gisela Striker)',
      publisher: 'Loeb Classical Library',
      publicationYear: 2020,
      format: 'Hardcover',
      bilingualFacingText: true,
      provenanceNote: 'Loeb Green Case · Shelf 5',
      readingProgress: 'Book I, Bekker 1355b–1358a',
      folios: ['Peripatetic Corpus', 'Civic Oratory'],
      description:
        'Aristotle’s systematic treatise on persuasion (ethos, pathos, logos) with facing Greek text and Bekker numbering.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780674997325-M.jpg',
      totalCopies: 2,
      availableCopies: 0,
    },
    {
      title: 'The Aeneid',
      originalTitle: 'Aeneis',
      author: 'Virgil',
      isbn: '978-0674995833',
      callNumber: 'LA.EPI.006',
      category: 'Classical Antiquity',
      era: 'Ancient World',
      region: 'Mediterranean & Rome',
      literaryTradition: 'Roman Historiography & Letters',
      century: '1st c. BCE (19 BCE)',
      chronologySortKey: -19,
      translator: 'H. Rushton Fairclough (rev. G.P. Goold)',
      publisher: 'Loeb Classical Library',
      publicationYear: 1999,
      format: 'Hardcover',
      bilingualFacingText: true,
      provenanceNote: 'Loeb Red Case · Shelf 1',
      readingProgress: 'Book VI, Lines 847–853',
      folios: ['Augustan Poetry', 'Roman Myth'],
      description:
        'Virgil’s Roman national epic in the Loeb Classical Library bilingual edition with facing Latin hexameters.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780674995833-M.jpg',
      totalCopies: 4,
      availableCopies: 4,
    },
    {
      title: 'Metamorphoses',
      originalTitle: 'Metamorphōseōn librī',
      author: 'Ovid',
      isbn: '978-0199537372',
      callNumber: 'LA.EPI.007',
      category: 'Classical Antiquity',
      era: 'Ancient World',
      region: 'Mediterranean & Rome',
      literaryTradition: 'Roman Historiography & Letters',
      century: '1st c. CE (8 CE)',
      chronologySortKey: 8,
      translator: 'A.D. Melville',
      publisher: "Oxford World's Classics",
      publicationYear: 2008,
      format: 'Paperback',
      bilingualFacingText: false,
      provenanceNote: 'West Wall · Bay C, Shelf 3',
      readingProgress: 'Book I, Lines 1–88',
      folios: ['Augustan Poetry', 'Mythography'],
      description:
        'Ovid’s fifteen-book mythological epic of transformation, translated into English blank verse by A.D. Melville.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780199537372-M.jpg',
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Letters from a Stoic',
      originalTitle: 'Epistulae Morales ad Lucilium',
      author: 'Seneca',
      isbn: '978-0140442106',
      callNumber: 'LA.STO.008',
      category: 'Philosophy & Ideas',
      era: 'Ancient World',
      region: 'Mediterranean & Rome',
      literaryTradition: 'Roman Historiography & Letters',
      century: '1st c. CE (c. 65 CE)',
      chronologySortKey: 65,
      translator: 'Robin Campbell',
      publisher: 'Penguin Classics',
      publicationYear: 1969,
      format: 'Paperback',
      bilingualFacingText: false,
      provenanceNote: 'Stoic Reading Box · Desk 2',
      readingProgress: 'Epistle CXXIV (Complete Selection)',
      folios: ['Roman Stoicism', 'Epistolary Prose'],
      description:
        'Seneca’s moral epistles to Lucilius on time, mortality, friendship, and Stoic self-governance.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780140442106-M.jpg',
      totalCopies: 4,
      availableCopies: 4,
    },
    {
      title: 'The Annals',
      originalTitle: 'Annales',
      author: 'Tacitus',
      isbn: '978-0872205581',
      callNumber: 'LA.HIS.009',
      category: 'Classical Antiquity',
      era: 'Ancient World',
      region: 'Mediterranean & Rome',
      literaryTradition: 'Roman Historiography & Letters',
      century: '2nd c. CE (c. 117 CE)',
      chronologySortKey: 117,
      translator: 'A.J. Woodman',
      publisher: 'Hackett Publishing',
      publicationYear: 2004,
      format: 'Clothbound',
      bilingualFacingText: false,
      provenanceNote: 'Historiography Stack · Bay D, Shelf 2',
      readingProgress: 'Book I, §1–15',
      folios: ['Julio-Claudian Principate', 'Roman Historiography'],
      description:
        'Tacitus’s incisive history of the Roman Empire from Tiberius to Nero, translated with close attention to Latin concision.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780872205581-M.jpg',
      totalCopies: 3,
      availableCopies: 3,
    },
    {
      title: 'Discourses and Selected Writings',
      originalTitle: 'Διατριβαί',
      author: 'Epictetus',
      isbn: '978-0199595181',
      callNumber: 'GR.STO.010',
      category: 'Philosophy & Ideas',
      era: 'Ancient World',
      region: 'Mediterranean & Rome',
      literaryTradition: 'Classical Greek Tradition',
      century: '2nd c. CE (c. 108 CE)',
      chronologySortKey: 108,
      translator: 'Robin Hard',
      publisher: "Oxford World's Classics",
      publicationYear: 2014,
      format: 'Paperback',
      bilingualFacingText: false,
      provenanceNote: 'Stoic Reading Box · Desk 2',
      readingProgress: 'Discourses I.1 & Enchiridion §1–53',
      folios: ['Roman Stoicism', 'Practical Ethics'],
      description:
        'Epictetus’s Discourses, Fragments, and Enchiridion recorded by Arrian, translated by Robin Hard.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780199595181-M.jpg',
      totalCopies: 2,
      availableCopies: 0,
    },
    {
      title: 'Meditations (Gregory Hays Edition)',
      originalTitle: 'Τὰ εἰς ἑαυτόν',
      author: 'Marcus Aurelius',
      isbn: '978-0679642602',
      callNumber: 'GR.STO.011',
      category: 'Philosophy & Ideas',
      era: 'Ancient World',
      region: 'Mediterranean & Rome',
      literaryTradition: 'Classical Greek Tradition',
      century: '2nd c. CE (c. 175 CE)',
      chronologySortKey: 175,
      translator: 'Gregory Hays',
      publisher: 'Modern Library',
      publicationYear: 2002,
      format: 'Hardcover',
      bilingualFacingText: false,
      provenanceNote: 'Personal Reading Desk · Folio Tray',
      readingProgress: 'Book XII, §36 (Complete)',
      folios: ['Roman Stoicism', 'Private Notebooks'],
      description:
        'Marcus Aurelius’s private Stoic notebooks in Gregory Hays’s spare, unadorned modern translation.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780679642602-M.jpg',
      totalCopies: 5,
      availableCopies: 5,
    },
    {
      title: 'Confessions',
      originalTitle: 'Confessiones',
      author: 'Augustine of Hippo',
      isbn: '978-0199537822',
      callNumber: 'LA.RHE.012',
      category: 'Philosophy & Ideas',
      era: 'Medieval',
      region: 'Middle East & North Africa',
      literaryTradition: 'Byzantine & Orthodox',
      century: '4th c. CE (397–400 CE)',
      chronologySortKey: 398,
      translator: 'Henry Chadwick',
      publisher: "Oxford World's Classics",
      publicationYear: 2008,
      format: 'Paperback',
      bilingualFacingText: false,
      provenanceNote: 'Late Antiquity Section · Shelf 1',
      readingProgress: 'Book XI, §14–28 (On Time)',
      folios: ['Late Antiquity', 'Patristic Philosophy'],
      description:
        'Augustine’s spiritual autobiography and meditation on memory, time, and creation, translated by Henry Chadwick.',
      imageUrl: 'https://covers.openlibrary.org/b/isbn/9780199537822-M.jpg',
      totalCopies: 4,
      availableCopies: 3,
    },
  ];

  for (const ed of philologicalEditions) {
    await prisma.book.upsert({
      where: { isbn: ed.isbn },
      update: {
        callNumber: ed.callNumber,
        originalTitle: ed.originalTitle,
        century: ed.century,
        chronologySortKey: ed.chronologySortKey,
        translator: ed.translator,
        publisher: ed.publisher,
        publicationYear: ed.publicationYear,
        format: ed.format,
        bilingualFacingText: ed.bilingualFacingText,
        provenanceNote: ed.provenanceNote,
        readingProgress: ed.readingProgress,
        folios: ed.folios,
      },
      create: ed,
    });
  }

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
