import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/home/HomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { authService } from './services/auth.service';
import { InstallPwaModal } from './components/InstallPwaModal';
import { DialogProvider } from './components/AppDialog';
import { ErrorBoundary } from './components/ErrorBoundary';

// Route-based Code Splitting (Lazy-loaded chunks for instant initial page load)
const OwnerAuthPage = lazy(() =>
  import('./pages/auth/OwnerAuthPage').then((m) => ({ default: m.OwnerAuthPage }))
);
const StudentCheckinPage = lazy(() =>
  import('./pages/checkin/StudentCheckinPage').then((m) => ({ default: m.StudentCheckinPage }))
);
const StudentDashboardPage = lazy(() =>
  import('./pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);

// Super Admin Layout & Pages (Lazy)
const AdminLayout = lazy(() =>
  import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const DashboardPage = lazy(() =>
  import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const OwnersPage = lazy(() =>
  import('./pages/owners/OwnersPage').then((m) => ({ default: m.OwnersPage }))
);
const UsersPage = lazy(() =>
  import('./pages/admin/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const PlansPage = lazy(() =>
  import('./pages/subscriptions/PlansPage').then((m) => ({ default: m.PlansPage }))
);

// PG Owner Layout & Pages (Lazy)
const OwnerLayout = lazy(() =>
  import('./layouts/OwnerLayout').then((m) => ({ default: m.OwnerLayout }))
);
const OwnerDashboardPage = lazy(() =>
  import('./pages/owner/OwnerDashboardPage').then((m) => ({ default: m.OwnerDashboardPage }))
);
const QrPosterPage = lazy(() =>
  import('./pages/owner/QrPosterPage').then((m) => ({ default: m.QrPosterPage }))
);
const StudentCheckinsPage = lazy(() =>
  import('./pages/owner/StudentCheckinsPage').then((m) => ({ default: m.StudentCheckinsPage }))
);
const OwnerPropertiesPage = lazy(() =>
  import('./pages/owner/OwnerPropertiesPage').then((m) => ({ default: m.OwnerPropertiesPage }))
);
const OwnerTenantsPage = lazy(() =>
  import('./pages/owner/OwnerTenantsPage').then((m) => ({ default: m.OwnerTenantsPage }))
);
const PoliceVerificationPage = lazy(() =>
  import('./pages/owner/PoliceVerificationPage').then((m) => ({ default: m.PoliceVerificationPage }))
);
const OwnerProfilePage = lazy(() =>
  import('./pages/owner/OwnerProfilePage').then((m) => ({ default: m.OwnerProfilePage }))
);
const OwnerOperationsPage = lazy(() =>
  import('./pages/owner/OwnerOperationsPage').then((m) => ({ default: m.OwnerOperationsPage }))
);

// Lightweight instant page loader fallback
const PageLoader: React.FC = () => (
  <div className="min-h-[100dvh] pg-ambient-bg flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="w-9 h-9 border-3 border-amber-300 border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-bold text-amber-100 tracking-wide">Loading PG Mate...</span>
    </div>
  </div>
);

// Smart router to redirect /dashboard to the user's specific portal
const SmartDashboardRedirect: React.FC = () => {
  const user = authService.getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={authService.getRedirectPathForRole(user.role)} replace />;
};

// Prevent logged-in users from bouncing back to /login or / when pressing browser/phone Back
const GuestOnlyRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const user = authService.getCurrentUser();
  const token = authService.getToken();
  if (user && token) {
    return <Navigate to={authService.getRedirectPathForRole(user.role)} replace />;
  }
  return children;
};

// Strict role-based route guard: signed-in users can ONLY open their own portal
const RequireRoleRoute: React.FC<{
  allowedRoles: Array<'super_admin' | 'owner' | 'tenant'>;
  children: React.ReactElement;
}> = ({ allowedRoles, children }) => {
  const user = authService.getCurrentUser();
  const token = authService.getToken();
  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={authService.getRedirectPathForRole(user.role)} replace />;
  }
  return children;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <DialogProvider>
        <BrowserRouter>
          {/* PWA Install on Mobile / Web Modal */}
          <InstallPwaModal />

          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Main Portal Landing Page */}
              <Route
                path="/"
                element={
                  <GuestOnlyRoute>
                    <HomePage />
                  </GuestOnlyRoute>
                }
              />

              {/* Unified Role-Based Login (Phone + Password for All Roles) */}
              <Route
                path="/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />

              {/* Smart Dynamic Dashboard Route */}
              <Route path="/dashboard" element={<SmartDashboardRedirect />} />

              {/* Resident Portal */}
              <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
              <Route path="/student/login" element={<StudentCheckinPage />} />
              <Route path="/student/register" element={<StudentCheckinPage />} />
              <Route
                path="/student/dashboard"
                element={
                  <RequireRoleRoute allowedRoles={['tenant']}>
                    <StudentDashboardPage />
                  </RequireRoleRoute>
                }
              />

              {/* Public Resident QR Check-In Website */}
              <Route path="/checkin/:propertyId" element={<StudentCheckinPage />} />
              <Route path="/checkin" element={<StudentCheckinPage />} />

              {/* PG Owner Web Auth */}
              <Route
                path="/owner/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/owner/register"
                element={
                  <GuestOnlyRoute>
                    <OwnerAuthPage />
                  </GuestOnlyRoute>
                }
              />
              <Route path="/register" element={<Navigate to="/owner/register" replace />} />

              {/* PG Owner Management Suite */}
              <Route
                path="/owner"
                element={
                  <RequireRoleRoute allowedRoles={['owner', 'super_admin']}>
                    <OwnerLayout />
                  </RequireRoleRoute>
                }
              >
                <Route index element={<Navigate to="/owner/dashboard" replace />} />
                <Route path="dashboard" element={<OwnerDashboardPage />} />
                <Route path="qr-poster" element={<QrPosterPage />} />
                <Route path="checkins" element={<StudentCheckinsPage />} />
                <Route path="properties" element={<OwnerPropertiesPage />} />
                <Route path="tenants" element={<OwnerTenantsPage />} />
                <Route path="police-verification" element={<PoliceVerificationPage />} />
                <Route path="profile" element={<OwnerProfilePage />} />
                <Route path="operations" element={<OwnerOperationsPage />} />
                <Route path="expenses" element={<OwnerOperationsPage initialTab="expenses" />} />
                <Route path="staff" element={<OwnerOperationsPage initialTab="staff" />} />
                <Route path="mess" element={<OwnerOperationsPage initialTab="mess" />} />
                <Route path="visitors" element={<OwnerOperationsPage initialTab="visitors" />} />
                <Route path="leaves" element={<OwnerOperationsPage initialTab="visitors" />} />
                <Route path="reports" element={<OwnerOperationsPage initialTab="reports" />} />
                <Route path="upi" element={<OwnerOperationsPage initialTab="properties" />} />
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
              <Route
                path="/admin/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireRoleRoute allowedRoles={['super_admin']}>
                    <AdminLayout />
                  </RequireRoleRoute>
                }
              >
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
          </Suspense>
        </BrowserRouter>
      </DialogProvider>
    </ErrorBoundary>
  );
};
