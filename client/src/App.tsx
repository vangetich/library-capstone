import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster, ToastBar } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SessionGuardProvider } from './context/SessionGuardContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RouteA11yManager } from './components/RouteA11yManager';
import { Layout } from './components/Layout';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';
import { LoadingState, NotFoundPage } from './components/ui/StateViews';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const PrecisionStudyPage = lazy(() =>
  import('./pages/PrecisionStudyPage').then((m) => ({ default: m.PrecisionStudyPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const BookDetailPage = lazy(() =>
  import('./pages/BookDetailPage').then((m) => ({ default: m.BookDetailPage }))
);
const ReadingListPage = lazy(() =>
  import('./pages/ReadingListPage').then((m) => ({ default: m.ReadingListPage }))
);
const MyBorrowsPage = lazy(() =>
  import('./pages/MyBorrowsPage').then((m) => ({ default: m.MyBorrowsPage }))
);
const BookingsPage = lazy(() =>
  import('./pages/BookingsPage').then((m) => ({ default: m.BookingsPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const ScholarHubPage = lazy(() =>
  import('./pages/ScholarHubPage').then((m) => ({ default: m.ScholarHubPage }))
);
const StudyGroupsPage = lazy(() =>
  import('./pages/StudyGroupsPage').then((m) => ({ default: m.StudyGroupsPage }))
);
const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <RouteA11yManager />
          <Toaster
            position="bottom-right"
            gutter={10}
            toastOptions={{
              duration: 3500,
              className: 'archival-toast-enter',
              style: {
                borderRadius: '0px',
                background: 'var(--canvas-secondary)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--hairline-rule)',
                boxShadow: 'none',
                padding: '10px 14px',
                fontSize: '13px',
              },
            }}
          >
            {(t) => {
              const accentColor =
                t.type === 'error'
                  ? 'var(--oxblood)'
                  : t.type === 'success'
                  ? 'var(--accent-olive)'
                  : 'var(--accent-ochre)';
              const label =
                t.type === 'error' ? 'ERROR' : t.type === 'success' ? 'RECORDED' : 'NOTICE';
              return (
                <ToastBar
                  toast={t}
                  style={{
                    ...t.style,
                    borderLeft: `2px solid ${accentColor}`,
                  }}
                >
                  {({ message }) => (
                    <div className="flex items-center gap-3">
                      <span
                        className="font-mono text-[10px] font-medium uppercase tracking-[0.12em]"
                        style={{ color: accentColor }}
                      >
                        {label}
                      </span>
                      <span className="font-sans text-xs text-[var(--ink-primary)]">
                        {message}
                      </span>
                    </div>
                  )}
                </ToastBar>
              );
            }}
          </Toaster>
          <SessionGuardProvider>
            <Suspense fallback={<LoadingState label="Opening archive view..." />}>
              <Routes>
                {/* Editorial Swiss Archival Landing Page & Classic Library Session Shell */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/app" element={<PrecisionStudyPage />} />

                {/* Admin-Only Routes (Dedicated Swiss Archival Admin Shell) */}
                <Route element={<AdminRoute />}>
                  <Route path="/admin" element={<AdminDashboardPage />} />
                </Route>

                <Route element={<Layout />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />

                  {/* Public Catalog Routes */}
                  <Route path="/catalog" element={<CatalogPage />} />
                  <Route path="/books" element={<Navigate to="/catalog" replace />} />
                  <Route path="/books/:id" element={<BookDetailPage />} />
                  <Route path="/assistant" element={<AssistantPage />} />

                  {/* Authenticated Member Routes */}
                  <Route element={<ProtectedRoute />}>
                    <Route path="/scholar" element={<ScholarHubPage />} />
                    <Route path="/reading-list" element={<ReadingListPage />} />
                    <Route path="/reading-lists" element={<Navigate to="/reading-list" replace />} />
                    <Route path="/borrows" element={<MyBorrowsPage />} />
                    <Route path="/bookings" element={<BookingsPage />} />
                    <Route path="/groups" element={<StudyGroupsPage />} />
                  </Route>

                  {/* Accessible 404 Catch-All */}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </SessionGuardProvider>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
