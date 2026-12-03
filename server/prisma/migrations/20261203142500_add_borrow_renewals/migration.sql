-- Add renewal tracking fields to BorrowRequest
ALTER TABLE "BorrowRequest"
  ADD COLUMN "renewalCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastRenewedAt" TIMESTAMP(3);
