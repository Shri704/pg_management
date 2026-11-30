import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/home/HomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { OwnerAuthPage } from './pages/auth/OwnerAuthPage';
import { StudentAuthPage } from './pages/student/StudentAuthPage';
import { StudentCheckinPage } from './pages/checkin/StudentCheckinPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';

// Super Admin Layout & Pages
import { AdminLayout } from './layouts/AdminLayout';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { OwnersPage } from './pages/owners/OwnersPage';
import { PlansPage } from './pages/subscriptions/PlansPage';

// PG Owner Layout & Pages
import { OwnerLayout } from './layouts/OwnerLayout';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { QrPosterPage } from './pages/owner/QrPosterPage';
import { StudentCheckinsPage } from './pages/owner/StudentCheckinsPage';
import { OwnerPropertiesPage } from './pages/owner/OwnerPropertiesPage';
import { OwnerTenantsPage } from './pages/owner/OwnerTenantsPage';

// Global PWA Install Modal Prompt
import { InstallPwaModal } from './components/InstallPwaModal';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      {/* PWA Install on Mobile / Web Modal */}
      <InstallPwaModal />

      <Routes>
        {/* Main Portal Landing Page */}
        <Route path="/" element={<HomePage />} />

        {/* Unified Role-Based Login (Phone + Password for All Roles) */}
        <Route path="/login" element={<LoginPage />} />

        {/* Student & Resident Portal */}
        <Route path="/student/login" element={<StudentAuthPage />} />
        <Route path="/student/register" element={<StudentAuthPage />} />
        <Route path="/student/dashboard" element={<StudentDashboardPage />} />

        {/* Public Student QR Check-In Website (When students scan wall QR code) */}
        <Route path="/checkin/:propertyId" element={<StudentCheckinPage />} />
        <Route path="/checkin" element={<StudentCheckinPage />} />

        {/* PG Owner Web Auth */}
        <Route path="/owner/login" element={<OwnerAuthPage />} />
        <Route path="/owner/register" element={<OwnerAuthPage />} />

        {/* PG Owner Management Suite */}
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="dashboard" element={<OwnerDashboardPage />} />
          <Route path="qr-poster" element={<QrPosterPage />} />
          <Route path="checkins" element={<StudentCheckinsPage />} />
          <Route path="properties" element={<OwnerPropertiesPage />} />
          <Route path="tenants" element={<OwnerTenantsPage />} />
        </Route>

        {/* Super Admin / Developer Control Center */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="owners" element={<OwnersPage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="subscriptions" element={<PlansPage />} />
          <Route path="audit" element={<DashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
