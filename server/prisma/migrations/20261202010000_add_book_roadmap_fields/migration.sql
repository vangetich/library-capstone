-- AlterTable
ALTER TABLE "Book"
ADD COLUMN "era" TEXT,
ADD COLUMN "region" TEXT,
ADD COLUMN "literaryTradition" TEXT;

-- CreateIndex
CREATE INDEX "Book_era_idx" ON "Book"("era");

-- CreateIndex
CREATE INDEX "Book_region_idx" ON "Book"("region");

-- CreateIndex
CREATE INDEX "Book_literaryTradition_idx" ON "Book"("literaryTradition");
