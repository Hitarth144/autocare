import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Fleet & Operations Pages (For Standard Admin)
import Dashboard from './pages/Dashboard';
import Vehicles from './pages/Vehicles';
import Owners from './pages/Owners';
import Mechanics from './pages/Mechanics';
import Inspections from './pages/Inspections';
import SafetyAlerts from './pages/SafetyAlerts';
import ServiceRecords from './pages/ServiceRecords';
import Recommendations from './pages/Recommendations';
import Login from './pages/Login';
import WorkerDashboard from './pages/WorkerDashboard';

// Super Admin Pages (Dedicated to Managing Admins & Governance)
import AdminManagement from './pages/SuperAdmin/AdminManagement';
import AuditLogs from './pages/SuperAdmin/AuditLogs';
import RulesConfig from './pages/SuperAdmin/RulesConfig';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-app text-ink">
      <Navbar onMenuToggle={() => setSidebarOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1280px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

// Route protection with strict role separation:
// - Operations & Fleet routes are for Regular Admins.
// - Super Admin Controls routes are exclusively for Super Admins.
const ProtectedRoute = ({ children, requireSuperAdmin = false, requireAdminOnly = false, requireWorker = false }) => {
  const { user, loading, authError, isSuperAdmin, isWorker } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app text-sm text-muted">
        Loading account...
      </div>
    );
  }

  if (!user) {
    if (authError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-app p-4">
          <div className="w-full max-w-md rounded-xl border border-danger bg-danger-subtle p-4 text-sm font-medium text-danger">
            {authError}
          </div>
        </div>
      );
    }
    return <Navigate to="/login" replace />;
  }

  if (requireWorker && !isWorker) {
    return <Navigate to="/" replace />;
  }

  if (isWorker && !requireWorker) {
    return <Navigate to="/worker" replace />;
  }

  // Regular admin cannot access Super Admin governance pages
  if (requireSuperAdmin && !isSuperAdmin) {
    return <Navigate to="/" replace />;
  }

  // Super Admin is dedicated to managing admins and does not manage day-to-day fleet
  if (requireAdminOnly && isSuperAdmin) {
    return <Navigate to="/super/admins" replace />;
  }

  return <Layout>{children}</Layout>;
};

// Dynamic root redirect based on role
const RootRedirect = () => {
  const { user, loading, authError, isSuperAdmin, isWorker } = useAuth();

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-app text-sm text-muted">Loading account...</div>;
  }

  if (!user) {
    if (authError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-app p-4">
          <div className="w-full max-w-md rounded-xl border border-danger bg-danger-subtle p-4 text-sm font-medium text-danger">
            {authError}
          </div>
        </div>
      );
    }
    return <Navigate to="/login" replace />;
  }

  if (isSuperAdmin) {
    return <Navigate to="/super/admins" replace />;
  }

  if (isWorker) {
    return <Navigate to="/worker" replace />;
  }

  return (
    <ProtectedRoute requireAdminOnly={true}>
      <Dashboard />
    </ProtectedRoute>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/worker"
            element={
              <ProtectedRoute requireWorker={true}>
                <WorkerDashboard />
              </ProtectedRoute>
            }
          />

          {/* Root dynamic route */}
          <Route path="/" element={<RootRedirect />} />

          {/* Standard Admin Fleet & Operations Routes */}
          <Route
            path="/vehicles"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <Vehicles />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owners"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <Owners />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mechanics"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <Mechanics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inspections"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <Inspections />
              </ProtectedRoute>
            }
          />
          <Route
            path="/safety-alerts"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <SafetyAlerts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/services"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <ServiceRecords />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recommendations"
            element={
              <ProtectedRoute requireAdminOnly={true}>
                <Recommendations />
              </ProtectedRoute>
            }
          />

          {/* Super Admin Exclusive Governance (Managing Admins & Rules) */}
          <Route
            path="/super/admins"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <AdminManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super/audit-logs"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <AuditLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super/rules"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <RulesConfig />
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route
            path="*"
            element={<RootRedirect />}
          />
        </Routes>
      </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
