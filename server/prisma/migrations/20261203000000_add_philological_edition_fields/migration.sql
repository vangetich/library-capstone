-- AlterTable
ALTER TABLE "Book"
ADD COLUMN "callNumber" TEXT,
ADD COLUMN "originalTitle" TEXT,
ADD COLUMN "century" TEXT,
ADD COLUMN "chronologySortKey" INTEGER,
ADD COLUMN "translator" TEXT,
ADD COLUMN "publisher" TEXT,
ADD COLUMN "publicationYear" INTEGER,
ADD COLUMN "format" TEXT,
ADD COLUMN "bilingualFacingText" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "provenanceNote" TEXT,
ADD COLUMN "readingProgress" TEXT,
ADD COLUMN "folios" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "Book_callNumber_idx" ON "Book"("callNumber");
