import { PrismaClient, Role, BorrowStatus, BookingStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const COVER_IMAGES = [
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1589998059171-988d887df646?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=600&q=80',
];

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

  // 2. Seed 125 Popular Books (including the 8 core test titles)
  const coreBooks = [
    {
      title: 'Eloquent JavaScript (4th Edition)',
      author: 'Marijn Haverbeke',
      isbn: '978-1718504103',
      category: 'Programming',
      description:
        'A modern introduction to programming, focusing on JavaScript, browser environments, and Node.js with hands-on projects.',
      imageUrl: COVER_IMAGES[0],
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
      imageUrl: COVER_IMAGES[1],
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
      imageUrl: COVER_IMAGES[2],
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
      imageUrl: COVER_IMAGES[3],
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
      imageUrl: COVER_IMAGES[4],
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
      imageUrl: COVER_IMAGES[5],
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
      imageUrl: COVER_IMAGES[6],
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
      imageUrl: COVER_IMAGES[7],
      totalCopies: 3,
      availableCopies: 3,
    },
  ];

  const popularCatalog: Array<[string, string, string, string]> = [
    ['1984', 'George Orwell', '978-0451524935', 'Classics'],
    ['To Kill a Mockingbird', 'Harper Lee', '978-0061120084', 'Classics'],
    ['The Great Gatsby', 'F. Scott Fitzgerald', '978-0743273565', 'Classics'],
    ['Pride and Prejudice', 'Jane Austen', '978-0141439518', 'Classics'],
    ['The Catcher in the Rye', 'J.D. Salinger', '978-0316769488', 'Classics'],
    ['The Hobbit', 'J.R.R. Tolkien', '978-0547928227', 'Fantasy'],
    ['The Fellowship of the Ring', 'J.R.R. Tolkien', '978-0547928210', 'Fantasy'],
    ['The Two Towers', 'J.R.R. Tolkien', '978-0547928203', 'Fantasy'],
    ['The Return of the King', 'J.R.R. Tolkien', '978-0547928197', 'Fantasy'],
    ["Harry Potter and the Sorcerer's Stone", 'J.K. Rowling', '978-0590353427', 'Fantasy'],
    ['Harry Potter and the Prisoner of Azkaban', 'J.K. Rowling', '978-0439136365', 'Fantasy'],
    ['Harry Potter and the Deathly Hallows', 'J.K. Rowling', '978-0545010221', 'Fantasy'],
    ['Animal Farm', 'George Orwell', '978-0451526342', 'Classics'],
    ['Brave New World', 'Aldous Huxley', '978-0060850524', 'Science Fiction'],
    ['Fahrenheit 451', 'Ray Bradbury', '978-1451673319', 'Science Fiction'],
    ['Lord of the Flies', 'William Golding', '978-0399501487', 'Classics'],
    ['Crime and Punishment', 'Fyodor Dostoevsky', '978-0143058144', 'Classics'],
    ['The Brothers Karamazov', 'Fyodor Dostoevsky', '978-0374528379', 'Classics'],
    ['War and Peace', 'Leo Tolstoy', '978-1400079988', 'Classics'],
    ['Anna Karenina', 'Leo Tolstoy', '978-0143035008', 'Classics'],
    ['Don Quixote', 'Miguel de Cervantes', '978-0060934347', 'Classics'],
    ['The Odyssey', 'Homer', '978-0140268867', 'Classics'],
    ['The Iliad', 'Homer', '978-0140275360', 'Classics'],
    ['Moby-Dick', 'Herman Melville', '978-0142437247', 'Classics'],
    ['Frankenstein', 'Mary Shelley', '978-0141439471', 'Classics'],
    ['Dracula', 'Bram Stoker', '978-0141439846', 'Classics'],
    ['Jane Eyre', 'Charlotte Brontë', '978-0141441146', 'Classics'],
    ['Wuthering Heights', 'Emily Brontë', '978-0141439556', 'Classics'],
    ['Great Expectations', 'Charles Dickens', '978-0141439563', 'Classics'],
    ['A Tale of Two Cities', 'Charles Dickens', '978-0141439600', 'Classics'],
    ['Les Misérables', 'Victor Hugo', '978-0451419439', 'Classics'],
    ['The Count of Monte Cristo', 'Alexandre Dumas', '978-0140449266', 'Classics'],
    ['One Hundred Years of Solitude', 'Gabriel García Márquez', '978-0060883287', 'Fiction'],
    ['Love in the Time of Cholera', 'Gabriel García Márquez', '978-0307389732', 'Fiction'],
    ['The Alchemist', 'Paulo Coelho', '978-0062315007', 'Fiction'],
    ['The Little Prince', 'Antoine de Saint-Exupéry', '978-0156012195', 'Classics'],
    ['The Kite Runner', 'Khaled Hosseini', '978-1594631931', 'Fiction'],
    ['A Thousand Splendid Suns', 'Khaled Hosseini', '978-1594483851', 'Fiction'],
    ['Life of Pi', 'Yann Martel', '978-0156027328', 'Fiction'],
    ['The Book Thief', 'Markus Zusak', '978-0375842207', 'Historical Fiction'],
    ['All the Light We Cannot See', 'Anthony Doerr', '978-1501173219', 'Historical Fiction'],
    ['Beloved', 'Toni Morrison', '978-1400033416', 'Fiction'],
    ['Invisible Man', 'Ralph Ellison', '978-0679732761', 'Classics'],
    ['Catch-22', 'Joseph Heller', '978-1451626650', 'Classics'],
    ['Slaughterhouse-Five', 'Kurt Vonnegut', '978-0440180296', 'Science Fiction'],
    ['The Grapes of Wrath', 'John Steinbeck', '978-0143039433', 'Classics'],
    ['Of Mice and Men', 'John Steinbeck', '978-0140177398', 'Classics'],
    ['East of Eden', 'John Steinbeck', '978-0140186390', 'Classics'],
    ['The Old Man and the Sea', 'Ernest Hemingway', '978-0684801223', 'Classics'],
    ['The Sun Also Rises', 'Ernest Hemingway', '978-0743297332', 'Classics'],
    ['The Picture of Dorian Gray', 'Oscar Wilde', '978-0141439570', 'Classics'],
    ['The Stranger', 'Albert Camus', '978-0679720201', 'Philosophy'],
    ['The Trial', 'Franz Kafka', '978-0805209990', 'Classics'],
    ['The Metamorphosis', 'Franz Kafka', '978-0553213690', 'Classics'],
    ['Siddhartha', 'Hermann Hesse', '978-0553208849', 'Philosophy'],
    ['Lolita', 'Vladimir Nabokov', '978-0679723165', 'Classics'],
    ['Ulysses', 'James Joyce', '978-0679722762', 'Classics'],
    ['To the Lighthouse', 'Virginia Woolf', '978-0156907392', 'Classics'],
    ['The Sound and the Fury', 'William Faulkner', '978-0679732242', 'Classics'],
    ['The Handmaid’s Tale', 'Margaret Atwood', '978-0385490818', 'Science Fiction'],
    ['The Road', 'Cormac McCarthy', '978-0307387899', 'Fiction'],
    ['Blood Meridian', 'Cormac McCarthy', '978-0679728757', 'Fiction'],
    ['No Country for Old Men', 'Cormac McCarthy', '978-0375706677', 'Mystery & Thriller'],
    ['The Da Vinci Code', 'Dan Brown', '978-0307474278', 'Mystery & Thriller'],
    ['The Girl with the Dragon Tattoo', 'Stieg Larsson', '978-0307949486', 'Mystery & Thriller'],
    ['Gone Girl', 'Gillian Flynn', '978-0307588371', 'Mystery & Thriller'],
    ['And Then There Were None', 'Agatha Christie', '978-0062073488', 'Mystery & Thriller'],
    ['Murder on the Orient Express', 'Agatha Christie', '978-0062693662', 'Mystery & Thriller'],
    ['The Hound of the Baskervilles', 'Arthur Conan Doyle', '978-0140437867', 'Mystery & Thriller'],
    ['The Shining', 'Stephen King', '978-0307743657', 'Fiction'],
    ['It', 'Stephen King', '978-1501142970', 'Fiction'],
    ['The Stand', 'Stephen King', '978-0307743688', 'Fiction'],
    ["Ender's Game", 'Orson Scott Card', '978-0812550702', 'Science Fiction'],
    ['Foundation', 'Isaac Asimov', '978-0553293357', 'Science Fiction'],
    ['The Hitchhiker’s Guide to the Galaxy', 'Douglas Adams', '978-0345391803', 'Science Fiction'],
    ['Neuromancer', 'William Gibson', '978-0441569595', 'Science Fiction'],
    ['Snow Crash', 'Neal Stephenson', '978-0553380958', 'Science Fiction'],
    ['The Martian', 'Andy Weir', '978-0553418026', 'Science Fiction'],
    ['Project Hail Mary', 'Andy Weir', '978-0593135204', 'Science Fiction'],
    ['The Three-Body Problem', 'Cixin Liu', '978-0765382030', 'Science Fiction'],
    ['A Game of Thrones', 'George R.R. Martin', '978-0553593716', 'Fantasy'],
    ['The Name of the Wind', 'Patrick Rothfuss', '978-0756404741', 'Fantasy'],
    ['The Way of Kings', 'Brandon Sanderson', '978-0765365279', 'Fantasy'],
    ['The Chronicles of Narnia', 'C.S. Lewis', '978-0066238500', 'Fantasy'],
    ['Good Omens', 'Neil Gaiman & Terry Pratchett', '978-0060853983', 'Fantasy'],
    ['American Gods', 'Neil Gaiman', '978-0062572233', 'Fantasy'],
    ['The Shadow of the Wind', 'Carlos Ruiz Zafón', '978-0143034902', 'Mystery & Thriller'],
    ['The Secret History', 'Donna Tartt', '978-1400031702', 'Fiction'],
    ['The Goldfinch', 'Donna Tartt', '978-0316055444', 'Fiction'],
    ['A Gentleman in Moscow', 'Amor Towles', '978-0143110439', 'Historical Fiction'],
    ['Pachinko', 'Min Jin Lee', '978-1455563920', 'Historical Fiction'],
    ['Where the Crawdads Sing', 'Delia Owens', '978-0735219106', 'Mystery & Thriller'],
    ['Educated', 'Tara Westover', '978-0399590504', 'Biography'],
    ['Becoming', 'Michelle Obama', '978-1524763138', 'Biography'],
    ['Steve Jobs', 'Walter Isaacson', '978-1451648539', 'Biography'],
    ['The Diary of a Young Girl', 'Anne Frank', '978-0553296983', 'Biography'],
    ['Long Walk to Freedom', 'Nelson Mandela', '978-0316548182', 'Biography'],
    ['I Know Why the Caged Bird Sings', 'Maya Angelou', '978-0345514400', 'Biography'],
    ['Night', 'Elie Wiesel', '978-0374500016', 'Biography'],
    ['Man’s Search for Meaning', 'Viktor E. Frankl', '978-0807014271', 'Psychology'],
    ['Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', '978-0062316110', 'History'],
    ['Homo Deus: A Brief History of Tomorrow', 'Yuval Noah Harari', '978-0062464316', 'History'],
    ['Guns, Germs, and Steel', 'Jared Diamond', '978-0393354324', 'History'],
    ['The Silk Roads', 'Peter Frankopan', '978-1101912379', 'History'],
    ['A Short History of Nearly Everything', 'Bill Bryson', '978-0767908184', 'Science'],
    ['Cosmos', 'Carl Sagan', '978-0345539434', 'Science'],
    ['A Brief History of Time', 'Stephen Hawking', '978-0553380163', 'Science'],
    ['The Selfish Gene', 'Richard Dawkins', '978-0198788607', 'Science'],
    ['The Origin of Species', 'Charles Darwin', '978-0451529060', 'Science'],
    ['Meditations', 'Marcus Aurelius', '978-0812968255', 'Philosophy'],
    ['The Republic', 'Plato', '978-0140455113', 'Philosophy'],
    ['The Art of War', 'Sun Tzu', '978-1590302255', 'Philosophy'],
    ['The Prince', 'Niccolò Machiavelli', '978-0140449150', 'Philosophy'],
    ['Quiet: The Power of Introverts', 'Susan Cain', '978-0307352156', 'Psychology'],
    ['The 7 Habits of Highly Effective People', 'Stephen R. Covey', '978-1982137274', 'Self-Development'],
    ['How to Win Friends and Influence People', 'Dale Carnegie', '978-0671027032', 'Self-Development'],
    ['Deep Work', 'Cal Newport', '978-1455586691', 'Self-Development'],
  ];

  const additionalBooks = popularCatalog.map(([title, author, isbn, category], idx) => {
    const totalCopies = 2 + (idx % 5);
    const availableCopies = idx % 15 === 0 ? 0 : Math.max(1, totalCopies - (idx % 2));
    return {
      title,
      author,
      isbn,
      category,
      description: `${title} by ${author} — a widely acclaimed ${category.toLowerCase()} classic included in the AthenaLib collection.`,
      imageUrl: COVER_IMAGES[idx % COVER_IMAGES.length],
      totalCopies,
      availableCopies,
    };
  });

  const booksData = [...coreBooks, ...additionalBooks];

  await prisma.book.createMany({
    data: booksData,
    skipDuplicates: true,
  });

  const eloquentJs = await prisma.book.findUniqueOrThrow({ where: { isbn: '978-1718504103' } });
  const definitiveJs = await prisma.book.findUniqueOrThrow({ where: { isbn: '978-1491952023' } });
  const ddia = await prisma.book.findUniqueOrThrow({ where: { isbn: '978-1449373320' } });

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

  console.log(`✅ Seed complete! (${booksData.length} books in catalog)`);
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
