# AthenaLib Deployment Guide (`server/` + `client/` + Neon PostgreSQL)

This document records the production deployment architecture, step-by-step setup for **Neon (PostgreSQL)**, **Render (`server/` API)**, and **Vercel (`client/` SPA)**, and the real deployment issues resolved during delivery.

---

## 1. Live Production Architecture

| Layer | Platform | Production Endpoint / Target |
| :--- | :--- | :--- |
| **Frontend SPA** | Vercel | `https://library-capstone-seven.vercel.app` |
| **Backend REST API** | Render | `https://athenalib-api.onrender.com` |
| **Health Endpoint** | Render | `https://athenalib-api.onrender.com/api/health` |
| **PostgreSQL Database** | Neon | `athenalib` (PostgreSQL 16 + Prisma ORM) |

---

## 2. Database Deployment (Neon PostgreSQL)

1. Provision a Neon PostgreSQL database (`athenalib`) and copy the pooled connection string.
2. Set `DATABASE_URL` in `server/.env` (locally) and in Render's Environment Variables.
3. Apply all Prisma migrations from `server/`:
   ```powershell
   Set-Location server
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Seed initial demo users, books, and badges (idempotent):
   ```powershell
   npx prisma db seed
   ```

---

## 3. Backend API Deployment (`server/` on Render)

1. Create a **Web Service** on Render pointing to `vangetich/library-capstone` (`master` branch).
2. Configure **Root Directory** as `server`.
3. Configure **Build Command** and **Start Command**:
   - **Build Command:**
     ```bash
     npm install && npx prisma generate && npm run build
     ```
   - **Start Command:**
     ```bash
     npm run db:deploy && npm start
     ```
     *(Runs `prisma migrate deploy` before `node dist/index.js` so new migrations apply cleanly on every deploy.)*
4. Set Render **Environment Variables** (see [server/.example.env](../server/.example.env)):
   - `PORT=5000` (or Render's injected port)
   - `DATABASE_URL=<neon-postgresql-connection-string>`
   - `JWT_SECRET=<strong-random-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://library-capstone-seven.vercel.app` *(comma-separated origins supported)*
5. Verify deployment at `https://athenalib-api.onrender.com/api/health` → expects HTTP `200` with `{ "status": "ok", "timestamp": "..." }`.

---

## 4. Frontend Deployment (`client/` on Vercel)

1. Import `vangetich/library-capstone` (`master` branch) into Vercel.
2. Configure **Root Directory** as `client` and **Framework Preset** as `Vite`.
3. Configure **Build & Output**:
   - **Build Command:** `npm run build` (`tsc -b && vite build`)
   - **Output Directory:** `dist`
4. Set Vercel **Environment Variables** (see [client/.env.example](../client/.env.example)):
   - `VITE_API_URL=https://athenalib-api.onrender.com/api`
   *(Important: Vite embeds `VITE_*` variables at build time — trigger a redeploy whenever `VITE_API_URL` changes.)*
5. Ensure client-side React Router routes (`/catalog`, `/app`, `/scholar`, `/groups`, `/assistant`, `/books/:id`) resolve properly on direct reload via SPA fallback rewrites to `index.html`.

---

## 5. Issues Encountered & Resolved

### 1. CORS Failures Between Vercel and Render (`CLIENT_URL`)
- **Symptom:** Browser requests from `https://library-capstone-seven.vercel.app` failed CORS when `CLIENT_URL` had a trailing slash or multiple preview origins.
- **Fix:** Updated [server/src/app.ts](../server/src/app.ts) to parse `CLIENT_URL` as a comma-separated list and strip trailing slashes (`.replace(/\/+$/, '')`) before registering `cors({ origin: allowedOrigins, credentials: true })`.

### 2. Catalog Loading Performance & `/app` Showing `100` Instead of `3,350` Volumes
- **Symptom:** Loading all `3,350` volumes at once slowed initial page renders; after adding server-side pagination (max `100` items/page), `PrecisionStudyPage` (`/app`) requested `limit=200`, received `100`, and displayed `100` in its breadcrumb and `ClassificationRail`.
- **Fix:** Added paginated `GET /api/books?page=&limit=` in [book.service.ts](../server/src/services/book.service.ts) and updated [PrecisionStudyPage.tsx](../client/src/pages/PrecisionStudyPage.tsx) to display `pagination.total` (`3,350`+) and fetch subsequent pages (`page=2`, `3`, ...) via **Load More Volumes**.

### 3. Windows Prisma `EPERM` DLL Lock During `prisma generate`
- **Symptom:** Running `npx prisma generate` on Windows while `tsx watch src/index.ts` was running failed with `EPERM: operation not permitted, rename ... query_engine-windows.dll.node`.
- **Fix:** Stop the local backend dev server before regenerating Prisma Client, then restart it.

### 4. Prisma CLI `.env` Resolution From Monorepo Root
- **Symptom:** Running `npx --prefix server prisma migrate ...` from the repo root failed with `P1012: Environment variable not found: DATABASE_URL`.
- **Fix:** Always run Prisma commands with `server/` as the working directory (`Set-Location server; npx prisma ...`).

### 5. `@vitest/coverage-v8` Version Mismatch on Server Install
- **Symptom:** Installing `@vitest/coverage-v8` without a version pin resolved `5.x` against `vitest@2.1.9`, causing an `ERESOLVE` peer dependency error.
- **Fix:** Pinned `@vitest/coverage-v8@^2.1.8` in [server/package.json](../server/package.json) to match `vitest@2.1.9`.

---

## 6. Post-Deploy & CI/CD Verification

- **GitHub Actions CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)):** Automatically runs TypeScript lint, Vitest unit tests + V8 coverage, client build, and Supertest API integration tests against PostgreSQL 16.
- **GitHub Actions E2E ([.github/workflows/e2e.yml](../.github/workflows/e2e.yml)):** Runs full Playwright Chromium E2E flows against a seeded PostgreSQL 16 service.
- **Production Smoke Check:**
  1. `GET https://athenalib-api.onrender.com/api/health` returns `200 OK`.
  2. `https://library-capstone-seven.vercel.app/catalog` displays all `3,350`+ volumes with working search and pagination.
  3. Login as `user@library.com` / `User123!` and verify `/scholar`, `/borrows`, `/bookings`, `/groups`, and `/assistant`.
