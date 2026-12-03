# AthenaLib Testing & CI/CD Report

## CI/CD Workflows (GitHub Actions)

| Workflow File | Trigger | Scope |
| :--- | :--- | :--- |
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | Push / PR to `main`, `master`, `develop` | TypeScript lint (`server` & `client`), Vitest unit tests + V8 coverage artifact, client Vite production build, and Supertest API integration tests against PostgreSQL 16 |
| [`.github/workflows/e2e.yml`](../.github/workflows/e2e.yml) | Push / PR to `main`, `master`, manual dispatch | Full PostgreSQL 16 migrate + seed, Playwright Chromium E2E test suite, and HTML report artifact upload |

---

## Test Suite Summary

| Layer | Runner | Files / Suites | Observed Status |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Vitest (`server/test/unit/*.test.ts`) | 12 test files (`70` tests) | Passed (`70/70`) |
| **API Integration Tests** | Vitest + Supertest (`server/test/integration/*.test.ts`) | 4 suites (`auth`, `borrow`, `booking`, `review-gamification`) | Runs in CI against PostgreSQL 16 |
| **End-to-End Tests** | Playwright (`client/e2e/library.spec.ts`) | 5 user flows (Catalog, Borrow/Approve/Return, Booking Conflict, Reviews) | Runs in CI (`e2e.yml`) |
| **TypeScript Lint & Build** | `tsc --noEmit` & `vite build` | Server + Client | Passed (`0` errors) |

---

## Backend Service Coverage (Measured via `@vitest/coverage-v8`)

Measured across `server/src/services/**/*.ts` using `npm --prefix server run test:coverage`:

- **Statements:** `65.11%`
- **Branches:** `62.59%`
- **Functions:** `72.13%`
- **Lines:** `65.11%`

### Highest-Covered Core Services
| Service | Statements | Branches | Functions |
| :--- | :---: | :---: | :---: |
| `analytics.service.ts` | 94.66% | 83.33% | 100.00% |
| `assistant.service.ts` | 93.40% | 74.68% | 100.00% |
| `study.service.ts` | 84.84% | 60.34% | 90.90% |
| `auth.service.ts` | 82.95% | 80.00% | 80.00% |
| `enrichment.service.ts` | 74.90% | 59.09% | 88.88% |
| `recommendation.service.ts` | 74.11% | 56.75% | 75.00% |
| `book.service.ts` | 72.40% | 51.56% | 81.81% |
| `borrow.service.ts` | 68.92% | 60.93% | 70.00% |
