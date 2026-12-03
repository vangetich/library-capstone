# AthenaLib — Full-Stack Library Management System

A full-stack Library Management System built with React, TypeScript, Express, Prisma, and PostgreSQL. Members can browse and search the catalog, bookmark books to a personal reading list, request and track book loans, reserve study spaces with automatic conflict prevention, and publish book reviews and star ratings. Administrators manage inventory, approve or reject borrow requests, oversee room bookings, and manage user roles.

---

## Live Deployment & Demo Credentials

- **Frontend (Vercel):** https://library-capstone-seven.vercel.app
- **Backend API Health Check (Render):** https://athenalib-api.onrender.com/api/health
- **Database:** PostgreSQL (Neon / PostgreSQL 16)
- **Operational Docs:** [Deployment Guide](docs/DEPLOYMENT.md) · [Testing & CI/CD Report](docs/testing-report.md)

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
- **Database & ORM:** PostgreSQL, Prisma ORM
- **Testing & CI:** Vitest + `vitest-mock-extended` (unit tests), Playwright (E2E tests), GitHub Actions CI
- **Deployment:** Vercel (Frontend), Render (Backend API), Neon (PostgreSQL)

---

## Project Structure

```text
├── .github/workflows/       # GitHub Actions CI (build, unit tests, Postgres + Playwright E2E)
├── client/                  # React + Vite frontend application
│   ├── e2e/                 # Playwright end-to-end test suite (Flows 1–5)
│   └── src/
│       ├── api/             # Axios client with JWT & 401 interceptors
│       ├── components/      # Layout, ProtectedRoute, AdminRoute
│       ├── context/         # AuthContext state & session persistence
│       └── pages/           # Catalog, BookDetail, ReadingList, Borrows, Bookings, Admin, Auth
├── server/                  # Express + Prisma REST API
│   ├── prisma/              # schema.prisma, migrations/, and seed.ts
│   ├── src/
│   │   ├── controllers/     # Request validation (Zod) & HTTP handlers
│   │   ├── lib/             # Prisma singleton client
│   │   ├── middleware/      # JWT authentication, RBAC guards, error handler
│   │   ├── routes/          # Modular REST route definitions
│   │   ├── services/        # Business logic (dependency-injected PrismaClient)
│   │   └── types/           # Express Request augmentation
│   └── test/unit/           # Vitest unit tests with mocked Prisma
├── scripts/                 # Root dev & full-suite test orchestration scripts
└── docs/                    # Contribution log & application screenshots
```

---

## Local Setup Instructions

### Prerequisites
- Node.js 20+ (tested on Node 22 / 26)
- PostgreSQL 15+ (local instance or Neon PostgreSQL)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example env files and fill in your database URL and secrets:

- **`server/.env`** (see [server/.example.env](server/.example.env)):
  ```env
  PORT=5000
  DATABASE_URL="postgresql://postgres:your_password@localhost:5432/library_db?schema=public"
  JWT_SECRET="replace-with-a-strong-random-secret-key"
  JWT_EXPIRES_IN="7d"
  CLIENT_URL="http://localhost:5173"
  ```
- **`client/.env`** (see [client/.env.example](client/.env.example)):
  ```env
  VITE_API_URL=http://localhost:5000/api
  ```

### 3. Generate Prisma Client, Migrate & Seed Database
```bash
npx --prefix server prisma generate --schema server/prisma/schema.prisma
npm run db:migrate
npm run db:seed
```

### 4. Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

### 5. Run Tests
```bash
# Backend unit tests (Vitest, mocked Prisma)
npm run test:unit

# Install Playwright Chromium (first time only)
npx --prefix client playwright install chromium

# Full suite: Vitest unit tests + Playwright E2E (requires live PostgreSQL)
npm test
```

---

## Production Deployment Guide

### Database (Neon / PostgreSQL)
1. Provision a PostgreSQL database (e.g., on Neon).
2. Apply committed migrations and seed demo data:
   ```bash
   DATABASE_URL="your_production_postgres_url" npx --prefix server prisma migrate deploy --schema server/prisma/schema.prisma
   DATABASE_URL="your_production_postgres_url" npm run db:seed
   ```

### Backend (Render Web Service)
- **Root Directory:** `server`
- **Build Command:** `npm install && npx prisma generate && npm run build`
- **Start Command:** `npm run db:deploy && npm start`
- **Environment Variables:** `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://your-app.vercel.app`

### Frontend (Vercel)
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** `VITE_API_URL=https://your-api.onrender.com/api`

---

## Screenshots

### Landing Page & `04 / READING` Manifesto
![AthenaLib Landing Page](docs/screenshots/01-landing.png)
![AthenaLib 04 / READING Section](docs/screenshots/02-landing-reading.png)

### Precision Study Workspace (`/app`)
![AthenaLib Study Workspace](docs/screenshots/03-study-workspace.png)

### Public Library Catalog (`/catalog` — 3,350 Volumes)
![AthenaLib Catalog](docs/screenshots/04-catalog.png)

### Admin Dashboard & Telemetry (`/admin`)
![AthenaLib Admin Dashboard](docs/screenshots/05-admin-dashboard.png)
