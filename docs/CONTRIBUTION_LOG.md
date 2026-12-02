# Individual Contribution Log

**Developer:** Victor Kiprotich Kirui Arap Ngetich  
**Project:** AthenaLib — Library Management System (Capstone Project)  
**Build Format:** Full-Stack Implementation  

---

## Summary of Ownership

Designed, built, tested, and documented the core layers of the application across feature branches (`feat/foundation-db`, `feat/auth`, `feat/catalog-reading-list`, `feat/borrow-workflow`, `feat/space-booking`, `feat/reviews-admin`, `feat/tests-deploy`).

---

## Breakdown by Workstream

### 1. System Architecture & Database Layer
- Designed the unified PostgreSQL relational schema in Prisma (`User`, `Book`, `ReadingList`, `BorrowRequest`, `Booking`, `Review`) with enum states (`Role`, `BorrowStatus`, `BookingStatus`), composite unique constraints, search/schedule indexes, and `onDelete: Cascade` referential integrity.
- Authored an idempotent database seed script (`server/prisma/seed.ts`) populating demo `USER` and `ADMIN` accounts, 125 catalog titles, sample borrow requests, room reservations, and reviews.

### 2. Backend API & Business Logic (`server/`)
- **Authentication & RBAC:** Implemented registration, login, `bcryptjs` password hashing, JWT token generation, and `authenticate` / `requireRole` middleware.
- **Catalog & Reading List:** Built case-insensitive multi-field search (`title`, `author`, `isbn`), category filtering, average rating aggregation, and user reading list CRUD endpoints.
- **Borrow Request System:** Implemented atomic checkout and return workflows using `prisma.$transaction` to synchronize `BorrowStatus` transitions with `Book.availableCopies` inventory counts.
- **Space Booking System:** Implemented interval-overlap conflict validation (`startTime < end && endTime > start`) to block double-booked study rooms while allowing back-to-back reservations.
- **Reviews & Admin Management:** Built review creation/editing/deletion endpoints with ownership guards and admin endpoints for book CRUD, borrow approvals/rejections, booking cancellations, and user role management.

### 3. Frontend Application (`client/`)
- Built a responsive React + TypeScript + Tailwind CSS interface with a unified navigation layout, role-aware route guards (`ProtectedRoute`, `AdminRoute`), and Axios interceptors for automatic JWT attachment and `401` handling.
- Implemented all user-facing and administrative views: Login/Register (with demo quick-fill helpers), Catalog Search, Book Detail & Star Ratings, Reading List, My Borrows, Study Space Booking (with live occupied slot previews and conflict alerts), and the multi-tab Admin Dashboard.

### 4. Automated Testing & CI (`Vitest`, `Playwright`, `GitHub Actions`)
- **Unit Tests (`server/test/unit/`):** Wrote Vitest unit suites using `vitest-mock-extended` to isolate and verify password hashing, JWT payload generation, RBAC role guards, borrow inventory transactions, space booking overlap math, and review rating calculations.
- **End-to-End Tests (`client/e2e/`):** Wrote a 5-flow Playwright E2E suite verifying Registration/Login/Search, Reading List add/remove, Member Borrow → Admin Approval → Return, Space Booking conflict rejection, and Review submission.
- **CI Pipeline (`.github/workflows/ci.yml`):** Configured GitHub Actions to run TypeScript builds, Vitest unit tests, PostgreSQL migrations/seeding, and Playwright E2E tests automatically on pushes and pull requests.

*(If working in a team, add additional team member sections below detailing each contributor's specific PRs, commits, and owned modules.)*
