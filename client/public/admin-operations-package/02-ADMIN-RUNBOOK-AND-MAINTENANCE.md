# AthenaLib Admin Runbook & Maintenance Guide

A practical checklist and CLI maintenance reference for library administrators and technical operators.

---

## 1. Operational Routines

### Daily Librarian Checklist (5–10 minutes)
1. **Tab 1 (`Borrows`):** Approve or reject all `PENDING` borrow requests; verify physical/digital stock.
2. **Tab 7 (`Suggestions`):** Triage new member `+ New Entry` suggestions and send status updates so members see responsive feedback in `/app`.
3. **Tab 3 (`Bookings`):** Glance over today's Quiet Pod and Study Room schedule for conflicts or cancellations.

### Weekly Governance Checklist (15 minutes)
1. **Tab 4 (`Users`):** Review members whose 14-day trial is ending (`TRIAL` / `EXPIRED`), process any library-desk settlements via **Activate**, and review any suspended accounts.
2. **Tab 6 (`Fines`):** Follow up on `UNPAID` overdue fines and settle desk payments.
3. **Tab 2 (`Books`):** Check Metadata Coverage and run **Enrich Batch** on newly added entries missing covers or taxonomy fields.

### Monthly Archive Health Check
1. **Tab 5 (`Analytics`):** Review top-circulated categories (including African Art, History, Music, Instruments, Dance, Languages, Classics & Philosophy) to guide new acquisitions.
2. Export a fresh catalog snapshot using the CLI command below for backup/auditing.

---

## 2. Anti-Fraud & PIN Lockout Escalation Procedure

If a legitimate member reports being locked out (`HTTP 429` after 5 wrong PIN entries):
1. Verify the member's identity via their registered email address and full name.
2. Either wait for the automatic 15-minute cooldown to expire, OR call `PATCH /api/admin/users/:id/membership` with `{ "resetPinLockout": true }` to immediately clear `failedPinAttempts` and `pinLockedUntil`.
3. Remind the member that their 6-digit PIN is **permanent** and cannot be casually rotated via self-service — this protects their `ATH-YYYY-XXXXXX` Library ID against unauthorized use.

---

## 3. Server & Database Maintenance Scripts (`server/prisma/`)

Run from the `server/` directory (`cd server`):

| Task | Command | Purpose |
| :--- | :--- | :--- |
| **Export Current Catalog List** | `npx tsx prisma/export-current-catalog.ts` | Generates `prisma/data/current-catalog-inventory.csv` and `current-catalog-summary.json` for auditing & deduplication. |
| **Sync Demo & Legacy Member IDs** | `npx tsx prisma/backfill-memberships.ts` | Ensures demo Member/Admin accounts are `ACTIVE` with IDs/PINs and backfills any legacy users missing a Member ID. |
| **Sync All 13 Badges to DB** | `npx tsx prisma/sync-badges.ts` | Upserts all 13 badge definitions (including African heritage, streak, and habit badges) into the `Badge` table. |
| **Backfill Missing Book Covers** | `npx tsx prisma/backfill-missing-covers.ts` | Queries Open Library & iTunes to recover cover thumbnails for any books missing `imageUrl`. |
| **Verify Server Unit Tests** | `npm run test:unit` | Runs all 82 unit tests across auth, membership/PIN, borrows, bookings, fines, and gamification. |
| **Verify Membership Integration** | `npx vitest run --config vitest.integration.config.ts test/integration/membership.integration.test.ts` | Tests live registration, ID+PIN login, and idempotent one-time \$15.00 payment against PostgreSQL. |

---

## 4. Quick Troubleshooting

- **Member cannot borrow or book a study room (`403 Forbidden`):** Check their status in **Tab 4 (`Users`)**. If `EXPIRED`, their 14-day trial ended — they can settle the one-time \$15.00 fee in `/scholar`, or an admin can click **+14d Trial** or **Activate**.
- **Slow first API response after idle period:** Hosted free-tier servers/databases may take 5–15 seconds on cold start. All major pages now show an inline **Try Again** retry button automatically if a cold-start timeout occurs.
- **Duplicate book rejection (`409 Conflict`):** ISBNs are unique across the catalog. Search **Tab 2 (`Books`)** by ISBN and increment `totalCopies` instead of creating a duplicate record.
