-- Extend ScholarlyState with numeric reading progress tracking
ALTER TABLE "ScholarlyState"
  ADD COLUMN "currentPage" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "totalPages" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "percentComplete" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "completedAt" TIMESTAMP(3);

-- CreateTable UserGamification
CREATE TABLE "UserGamification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "booksBorrowed" INTEGER NOT NULL DEFAULT 0,
    "booksReviewed" INTEGER NOT NULL DEFAULT 0,
    "booksCompleted" INTEGER NOT NULL DEFAULT 0,
    "roomsBooked" INTEGER NOT NULL DEFAULT 0,
    "pagesReadThisMonth" INTEGER NOT NULL DEFAULT 0,
    "streakDays" INTEGER NOT NULL DEFAULT 0,
    "lastActivityDate" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserGamification_pkey" PRIMARY KEY ("id")
);

-- CreateTable Badge
CREATE TABLE "Badge" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable UserBadge
CREATE TABLE "UserBadge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBadge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserGamification_userId_key" ON "UserGamification"("userId");
CREATE UNIQUE INDEX "Badge_code_key" ON "Badge"("code");
CREATE UNIQUE INDEX "UserBadge_userId_badgeId_key" ON "UserBadge"("userId", "badgeId");
CREATE INDEX "UserBadge_userId_idx" ON "UserBadge"("userId");

-- AddForeignKey
ALTER TABLE "UserGamification" ADD CONSTRAINT "UserGamification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed canonical Achievement Badges
INSERT INTO "Badge" ("id", "code", "name", "description", "category") VALUES
  ('badge_first_checkout', 'FIRST_CHECKOUT', 'First Checkout', 'Borrow your first volume from the archive.', 'BORROWING'),
  ('badge_bookworm', 'BOOKWORM', 'Bookworm', 'Borrow 10 volumes across your scholarly journey.', 'BORROWING'),
  ('badge_knowledge_hunter', 'KNOWLEDGE_HUNTER', 'Knowledge Hunter', 'Borrow 50 volumes from the library stacks.', 'BORROWING'),
  ('badge_critic', 'CRITIC', 'Critic', 'Publish 5 critical reader reviews.', 'REVIEWING'),
  ('badge_top_reviewer', 'TOP_REVIEWER', 'Top Reviewer', 'Publish 20 critical reader reviews.', 'REVIEWING'),
  ('badge_study_champion', 'STUDY_CHAMPION', 'Study Champion', 'Reserve 10 study room sessions.', 'BOOKING'),
  ('badge_first_completion', 'FIRST_COMPLETION', 'Finis Operis', 'Complete your first volume at 100% reading progress.', 'READING'),
  ('badge_patience', 'PATIENCE_BADGE', 'Patience Badge', 'Waited in queue for a high-demand volume.', 'WAITLIST')
ON CONFLICT ("code") DO NOTHING;
