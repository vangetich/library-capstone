# AthenaLib — Full-Stack Library Management System

A full-stack Library Management System built with React, TypeScript, Express, Prisma, and PostgreSQL. Members can browse and search the catalog, bookmark books to a personal reading list, request and track book loans, reserve study spaces with automatic conflict prevention, and publish book reviews and star ratings. Administrators manage inventory, approve or reject borrow requests, oversee room bookings, and manage user roles.

> **Solo Capstone Build Note:** This project was architected, implemented, tested, and deployed end-to-end by a single developer following a structured feature-branch and pull-request workflow.

---

## Live Deployment & Demo Credentials

- **Frontend (Vercel):** `https://your-app.vercel.app`
- **Backend API Health Check (Render):** `https://your-api.onrender.com/api/health`
- **Database:** PostgreSQL hosted on Neon

### Pre-Seeded Demo Accounts
| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Member (`USER`)** | `user@library.com` | `User123!` | Search catalog, reading list, borrow requests, room booking, reviews |
| **Administrator (`ADMIN`)** | `admin@library.com` | `Admin123!` | All member features + approve/reject borrows, book CRUD, user role management |

---

## Key Features

1. **Authentication & Role-Based Access Control (RBAC)**
   - JWT authentication with `bcryptjs` password hashing and protected client/server routes (`USER` vs `ADMIN`).
2. **Catalog Browsing & Search**
   - Real-time search across title, author, and ISBN, category filter pills, live stock indicators, and aggregated star ratings.
3. **Personal Reading List**
   - Bookmark and manage books for future reading with duplicate prevention.
4. **Borrow Request Lifecycle & Atomic Inventory**
   - End-to-end workflow (`PENDING` → `APPROVED` / `REJECTED` → `RETURNED`) backed by Prisma `$transaction` blocks so `availableCopies` decrements on checkout and increments on return atomically.
5. **Study Space Booking with Conflict Prevention**
   - Interval-overlap detection (`existing.startTime < newEndTime && existing.endTime > newStartTime`) prevents double-booking rooms while allowing back-to-back reservations.
6. **Advanced Feature — Book Reviews & Star Ratings**
   - Authenticated users can submit 1–5 star ratings and written reviews (one review per user per book), with server-side average rating aggregation and owner/admin moderation controls.
7. **Unified Admin Dashboard**
   - Centralized management console for approving/rejecting borrow requests, adding/deleting books, cancelling reservations, and updating member roles.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v7, Axios, Lucide Icons, React Hot Toast
- **Backend:** Node.js, Express, TypeScript, Zod validation, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database & ORM:** PostgreSQL (Neon), Prisma ORM
- **Testing:** Vitest + `vitest-mock-extended` (unit tests with mocked Prisma), Playwright (end-to-end tests)
- **Deployment:** Vercel (Frontend), Render (Backend API), Neon (PostgreSQL)

---

## Project Structure

```text
├── client/                  # React + Vite frontend application
│   ├── e2e/                 # Playwright end-to-end test suite (Flows 1–5)
│   └── src/
│       ├── api/             # Axios client with JWT & 401 interceptors
│       ├── components/      # Layout, ProtectedRoute, AdminRoute
│       ├── context/         # AuthContext state & session persistence
│       └── pages/           # Catalog, BookDetail, ReadingList, Borrows, Bookings, Admin
├── server/                  # Express + Prisma REST API
│   ├── prisma/              # schema.prisma, migrations, and seed.ts
│   ├── src/
│   │   ├── controllers/     # Request validation (Zod) & HTTP handlers
│   │   ├── lib/             # Prisma singleton client
│   │   ├── middleware/      # JWT authentication, RBAC guards, error handler
│   │   ├── routes/          # Modular REST route definitions
│   │   └── services/        # Business logic (dependency-injected PrismaClient)
│   └── tests/unit/          # Vitest unit tests with mocked Prisma
├── scripts/                 # Root dev & full-suite test orchestration scripts
└── docs/                    # Contribution log & application screenshots