import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/home/HomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { OwnerAuthPage } from './pages/auth/OwnerAuthPage';
import { StudentAuthPage } from './pages/student/StudentAuthPage';
import { StudentCheckinPage } from './pages/checkin/StudentCheckinPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { authService } from './services/auth.service';

// Super Admin Layout & Pages
import { AdminLayout } from './layouts/AdminLayout';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { OwnersPage } from './pages/owners/OwnersPage';
import { UsersPage } from './pages/admin/UsersPage';
import { PlansPage } from './pages/subscriptions/PlansPage';

// PG Owner Layout & Pages
import { OwnerLayout } from './layouts/OwnerLayout';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { QrPosterPage } from './pages/owner/QrPosterPage';
import { StudentCheckinsPage } from './pages/owner/StudentCheckinsPage';
import { OwnerPropertiesPage } from './pages/owner/OwnerPropertiesPage';
import { OwnerTenantsPage } from './pages/owner/OwnerTenantsPage';
import { PoliceVerificationPage } from './pages/owner/PoliceVerificationPage';
import { OwnerProfilePage } from './pages/owner/OwnerProfilePage';

// Global PWA Install Modal Prompt & Custom App Dialogs
import { InstallPwaModal } from './components/InstallPwaModal';
import { DialogProvider } from './components/AppDialog';

// Smart router to redirect /dashboard to the user's specific portal
const SmartDashboardRedirect: React.FC = () => {
  const user = authService.getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'super_admin') return <Navigate to="/admin" replace />;
  if (user.role === 'owner') return <Navigate to="/owner/dashboard" replace />;
  return <Navigate to="/student/dashboard" replace />;
};

export const App: React.FC = () => {
  return (
    <DialogProvider>
      <BrowserRouter>
      {/* PWA Install on Mobile / Web Modal */}
      <InstallPwaModal />

      <Routes>
        {/* Main Portal Landing Page */}
        <Route path="/" element={<HomePage />} />

        {/* Unified Role-Based Login (Phone + Password for All Roles) */}
        <Route path="/login" element={<LoginPage />} />

        {/* Smart Dynamic Dashboard Route */}
        <Route path="/dashboard" element={<SmartDashboardRedirect />} />

        {/* Student & Resident Portal */}
        <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
        <Route path="/student/login" element={<StudentCheckinPage />} />
        <Route path="/student/register" element={<StudentCheckinPage />} />
        <Route path="/student/dashboard" element={<StudentDashboardPage />} />

        {/* Public Student QR Check-In Website (When students scan wall QR code) */}
        <Route path="/checkin/:propertyId" element={<StudentCheckinPage />} />
        <Route path="/checkin" element={<StudentCheckinPage />} />

        {/* PG Owner Web Auth */}
        <Route path="/owner/login" element={<LoginPage />} />
        <Route path="/owner/register" element={<OwnerAuthPage />} />
        <Route path="/register" element={<Navigate to="/owner/register" replace />} />

        {/* PG Owner Management Suite */}
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="dashboard" element={<OwnerDashboardPage />} />
          <Route path="qr-poster" element={<QrPosterPage />} />
          <Route path="checkins" element={<StudentCheckinsPage />} />
          <Route path="properties" element={<OwnerPropertiesPage />} />
          <Route path="tenants" element={<OwnerTenantsPage />} />
          <Route path="police-verification" element={<PoliceVerificationPage />} />
          <Route path="profile" element={<OwnerProfilePage />} />
        </Route>

        {/* Direct Owner Shortcuts */}
        <Route path="/profile" element={<Navigate to="/owner/profile" replace />} />
        <Route path="/qr-poster" element={<Navigate to="/owner/qr-poster" replace />} />
        <Route path="/qr" element={<Navigate to="/owner/qr-poster" replace />} />
        <Route path="/checkins" element={<Navigate to="/owner/checkins" replace />} />
        <Route path="/properties" element={<Navigate to="/owner/properties" replace />} />
        <Route path="/tenants" element={<Navigate to="/owner/tenants" replace />} />
        <Route path="/police-verification" element={<Navigate to="/owner/police-verification" replace />} />
        <Route path="/police" element={<Navigate to="/owner/police-verification" replace />} />

        {/* Super Admin / Developer Control Center */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="owners" element={<OwnersPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="subscriptions" element={<PlansPage />} />
          <Route path="audit" element={<DashboardPage />} />
        </Route>

        {/* Direct Admin Shortcuts */}
        <Route path="/owners" element={<Navigate to="/admin/owners" replace />} />
        <Route path="/users" element={<Navigate to="/admin/users" replace />} />
        <Route path="/plans" element={<Navigate to="/admin/plans" replace />} />
        <Route path="/subscriptions" element={<Navigate to="/admin/subscriptions" replace />} />
        <Route path="/audit" element={<Navigate to="/admin/audit" replace />} />

        {/* Fallback to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </DialogProvider>
  );
};
