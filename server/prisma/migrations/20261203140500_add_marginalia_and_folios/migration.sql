-- CreateTable
CREATE TABLE "MarginaliaNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "citation" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarginaliaNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScholarlyState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Shelved',
    "readingProgress" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScholarlyState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Folio" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Folio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FolioBook" (
    "id" TEXT NOT NULL,
    "folioId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FolioBook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MarginaliaNote_userId_bookId_idx" ON "MarginaliaNote"("userId", "bookId");

-- CreateIndex
CREATE INDEX "ScholarlyState_userId_idx" ON "ScholarlyState"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ScholarlyState_userId_bookId_key" ON "ScholarlyState"("userId", "bookId");

-- CreateIndex
CREATE INDEX "Folio_userId_idx" ON "Folio"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Folio_userId_name_key" ON "Folio"("userId", "name");

-- CreateIndex
CREATE INDEX "FolioBook_folioId_idx" ON "FolioBook"("folioId");

-- CreateIndex
CREATE INDEX "FolioBook_bookId_idx" ON "FolioBook"("bookId");

-- CreateIndex
CREATE UNIQUE INDEX "FolioBook_folioId_bookId_key" ON "FolioBook"("folioId", "bookId");

-- AddForeignKey
ALTER TABLE "MarginaliaNote" ADD CONSTRAINT "MarginaliaNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarginaliaNote" ADD CONSTRAINT "MarginaliaNote_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScholarlyState" ADD CONSTRAINT "ScholarlyState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScholarlyState" ADD CONSTRAINT "ScholarlyState_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Folio" ADD CONSTRAINT "Folio_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FolioBook" ADD CONSTRAINT "FolioBook_folioId_fkey" FOREIGN KEY ("folioId") REFERENCES "Folio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FolioBook" ADD CONSTRAINT "FolioBook_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;
