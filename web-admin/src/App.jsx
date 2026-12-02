import React from 'react';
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

// Super Admin Pages (Dedicated to Managing Admins & Governance)
import AdminManagement from './pages/SuperAdmin/AdminManagement';
import AuditLogs from './pages/SuperAdmin/AuditLogs';
import RulesConfig from './pages/SuperAdmin/RulesConfig';

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />
      <div className="flex-1 flex">
        <Sidebar />
        <main className="flex-1 p-6 max-w-7xl mx-auto w-full overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

// Route protection with strict role separation:
// - Operations & Fleet routes are for Regular Admins.
// - Super Admin Controls routes are exclusively for Super Admins.
const ProtectedRoute = ({ children, requireSuperAdmin = false, requireAdminOnly = false }) => {
  const { user, isSuperAdmin } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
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
  const { user, isSuperAdmin } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isSuperAdmin) {
    return <Navigate to="/super/admins" replace />;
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
