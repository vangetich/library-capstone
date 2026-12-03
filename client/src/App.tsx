import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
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

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          {/* Editorial Swiss Archival Landing Page & Precision Study App Shell */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<PrecisionStudyPage />} />

          <Route element={<Layout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Public Catalog Routes */}
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/books" element={<Navigate to="/catalog" replace />} />
            <Route path="/books/:id" element={<BookDetailPage />} />

            {/* Authenticated Member Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/reading-list" element={<ReadingListPage />} />
              <Route path="/reading-lists" element={<Navigate to="/reading-list" replace />} />
              <Route path="/borrows" element={<MyBorrowsPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
            </Route>

            {/* Admin-Only Routes */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
