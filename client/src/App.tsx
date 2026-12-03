import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster, ToastBar } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SessionGuardProvider } from './context/SessionGuardContext';
import { Layout } from './components/Layout';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CatalogPage } from './pages/CatalogPage';
import { LandingPage } from './pages/LandingPage';
import { PrecisionStudyPage } from './pages/PrecisionStudyPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { ReadingListPage } from './pages/ReadingListPage';
import { MyBorrowsPage } from './pages/MyBorrowsPage';
import { BookingsPage } from './pages/BookingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ScholarHubPage } from './pages/ScholarHubPage';
import { StudyGroupsPage } from './pages/StudyGroupsPage';
import { AssistantPage } from './pages/AssistantPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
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
                    <span className="font-sans text-xs text-[var(--ink-primary)]">{message}</span>
                  </div>
                )}
              </ToastBar>
            );
          }}
        </Toaster>
        <SessionGuardProvider>
          <Routes>
            {/* Editorial Swiss Archival Landing Page & Precision Study App Shell */}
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
            </Route>
          </Routes>
        </SessionGuardProvider>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
