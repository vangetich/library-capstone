# AthenaLib Admin Operations Manual

**Edition:** 2026 · Administrator & Chief Librarian Guide
**Platform Scope:** 4,650+ Cataloged Volumes · Member ID & Anti-Fraud PIN System · 7-Module Admin Dashboard

---

## 1. Admin Access, Credentials & Session Security

### Signing In as an Administrator (`/login`)
Administrators can authenticate through either tab on the Sign In page:
1. **Email & Password** — standard administrator credentials (e.g., demo admin `admin@library.com`).
2. **ID & Permanent PIN** — Library Card sign-in using your unique `ATH-YYYY-XXXXXX` Admin Member ID (e.g., `ATH-2026-000001`) and permanent 6-digit security PIN.

> **Security Rule:** Never share your permanent 6-digit PIN. After 5 consecutive failed PIN attempts, PIN authentication automatically locks for 15 minutes (`HTTP 429`).

### Accessing the Admin Dashboard (`/admin`)
- Protected by `<AdminRoute />` on the frontend and `authenticate` + `requireRole(Role.ADMIN)` middleware on all `/api/admin/*` endpoints.
- Non-admin users attempting to visit `/admin` are redirected away; API calls return `403 Forbidden`.
- Use the top-right **Return to Reading Room** button to switch into the Classic Library Session (`/app`) with elevated **Acquire / Entry** privileges.
- Always use **Logout** when leaving a shared desk. AthenaLib's **Session Guard** warns you before closing if you have unsaved edits in any form.

---

## 2. Complete Walkthrough of All 7 Admin Dashboard Modules

### Module 1: Borrow Management (`borrows`)
Controls physical & digital circulation across all 4,650+ books.
- **Pending Approval Queue:** Displays all incoming member borrow requests alongside live shelf stock (`availableCopies / totalCopies`).
- **Approve:** Decrements `availableCopies` by 1 inside a database transaction, sets a 14-day `dueDate`, and notifies the member. If stock is `0`, approval is blocked automatically.
- **Reject:** Marks request `REJECTED` without altering stock.
- **Mark Returned:** Restores `availableCopies` by 1, records `returnDate`, awards `+50 XP` on-time bonus to the member, and automatically notifies the next person in the book's **Waitlist** queue if applicable.

### Module 2: Book Management & AI Metadata Enrichment (`books`)
Full CRUD control and automated bibliographic curation over the archive.
- **Add New Volume (`+ Acquire / Entry`):** Create a book directly with full schema coverage (Title, Author, ISBN, Category, Era, Region, Literary Tradition, Call Number, Original Title, Century, Translator, Publisher, Publication Year, Format, Bilingual Facing Text, Provenance Note, Description, Cover URL, Copies).
- **AI Metadata Lookup (`POST /api/admin/books/lookup`):** Enter a Title, Author, or ISBN to auto-populate bibliographic metadata and cover artwork before saving.
- **Metadata Coverage Monitor (`GET /api/admin/books/coverage`):** Displays catalog completeness (missing covers, eras, regions, traditions, descriptions).
- **Batch Enrichment (`POST /api/admin/books/enrich-batch`) & Single Enrich (`POST /api/admin/books/:id/enrich`):** Enriches incomplete records automatically without overwriting curated entries.
- **Edit & Delete:** Inline editing of any volume's metadata or copy count, with confirmation safeguards before permanent deletion.

### Module 3: Study Space Bookings (`bookings`)
Oversees reservations across Quiet Pods, Study Rooms, and the Collaboration Lab.
- View all `CONFIRMED` and `CANCELLED` room reservations with member details, date, and hourly slots.
- **Cancel Reservation:** Opens a confirmation dialog before cancelling a confirmed slot and freeing the room immediately on the live weekly calendar.

### Module 4: User & Membership Governance (`users`)
Central control panel for member accounts, roles, Library IDs, and trial/paid membership status.

Every member row displays:
- **Patron Name & Email**
- **Library Member ID** (`ATH-YYYY-XXXXXX`)
- **Membership Status Badge:**
  - `TRIAL` (Amber) — Active 14-day free habit-building trial
  - `ACTIVE` (Attic Olive) — One-time \$15.00 lifetime membership settled (or admin-activated)
  - `EXPIRED` (Oxblood) — 14-day trial elapsed; borrowing & bookings paused until one-time fee is settled
  - `SUSPENDED` (Oxblood) — Administrative fraud or policy hold
- **Role Badge:** `USER` or `ADMIN`

#### Admin User Controls (`PATCH /api/admin/users/:id/membership` & `PATCH /api/admin/users/:id/role`)
- **Activate:** Immediately upgrades a `TRIAL` or `EXPIRED` member to `ACTIVE` lifetime standing (useful for library-desk cash settlements or institutional waivers).
- **+14d Trial:** Extends a member's free trial window by 14 additional days (and restores `EXPIRED` users back to `TRIAL`).
- **Suspend / Reinstate:** Places a member on immediate hold (blocking borrowing, bookings, and payment settlement) or reinstates them after review.
- **Role Control (`USER` / `ADMIN`):** Promote trusted librarians to `ADMIN` or return an account to `USER`. Self-demotion is blocked by the server (`You cannot change your own admin role`) to prevent accidental lockout.

### Module 5: Library Analytics Dashboard (`analytics`)
Executive visibility powered by live database aggregation and interactive Recharts visualizations:
- Active loans, return velocity, overdue rate, study room utilization, category popularity, and top member engagement trends.

### Module 6: Overdue & Fine Management (`fines`)
Manages automated late fees (KES 50 / day late) accrued on overdue loans.
- Review all `UNPAID`, `PAID`, and `WAIVED` fines tied to member loans.
- **Mark Paid:** Records desk payment settlement (`PATCH /api/admin/fines/:id/settle`).
- **Waive:** Forgives a fine with an optional librarian note (e.g., documented medical/institutional extension).

### Module 7: Curated Archive Book Suggestions (`suggestions`)
Manages member-submitted `+ New Entry` acquisition requests from the Classic Library Session (`/app`).
- **Workflow Stages:**
  1. `PENDING` — Newly submitted by a member.
  2. `UNDER_CONSIDERATION` — Under librarian evaluation.
  3. `UPDATING_SOON` — Approved for upcoming cataloging.
  4. `APPROVED` — Accepted and ready to catalog (can link directly to the newly cataloged `bookId`).
  5. `DECLINED` — Declined with a courteous librarian explanation.
- **Librarian Stage Messages:** Every status change can include a message delivered straight to the member's **Suggestions** inbox in `/app`, triggering an unread badge notification.

---

## 3. Coordinating Member Experience & Gamification

Administrators support member habit formation behind the scenes:
- **13 Archival Seals (Badges 2.0):** Automatically evaluated when members borrow, return on time, review, book rooms, maintain streaks, or explore the 1,300-volume African Heritage holdings (*Griot's Ear*, *Timbuktu Scholar*, *Archival Polymath*).
- **Member Welcome Package Distribution:** Download and share the **Member Welcome Package** directly from the **Admin Users** tab (`Admin Operations Manual` card) whenever onboarding a new cohort or patron.
