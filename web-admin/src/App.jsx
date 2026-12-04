import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Pages
import Dashboard from './pages/Dashboard';
import Vehicles from './pages/Vehicles';
import Owners from './pages/Owners';
import Mechanics from './pages/Mechanics';
import Inspections from './pages/Inspections';
import SafetyAlerts from './pages/SafetyAlerts';
import ServiceRecords from './pages/ServiceRecords';
import Recommendations from './pages/Recommendations';
import Login from './pages/Login';
import FirstAdminSetup from './pages/FirstAdminSetup';

// Administrative pages
import AuditLogs from './pages/SuperAdmin/AuditLogs';
import RulesConfig from './pages/SuperAdmin/RulesConfig';

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />
      <div className="flex-1 flex flex-col lg:flex-row">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl mx-auto w-full min-w-0 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

const ProtectedRoute = ({ children }) => {
  const { user, loading, adminExists, adminCheckLoading, adminCheckError, retryAdminCheck } = useAuth();

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600">Restoring your session…</div>;

  if (adminCheckLoading) return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">Checking admin setup…</div>;

  if (adminCheckError) return <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4"><div className="space-y-3 text-center"><p className="text-rose-300">{adminCheckError}</p><button onClick={retryAdminCheck} className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-sm">Retry admin check</button></div></div>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') return <Navigate to={adminExists === false ? '/setup' : '/login'} replace />;

  return <Layout>{children}</Layout>;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<FirstAdminSetup />} />

          {/* Admin operations */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vehicles"
            element={
              <ProtectedRoute>
                <Vehicles />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owners"
            element={
              <ProtectedRoute>
                <Owners />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mechanics"
            element={
              <ProtectedRoute>
                <Mechanics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inspections"
            element={
              <ProtectedRoute>
                <Inspections />
              </ProtectedRoute>
            }
          />
          <Route
            path="/safety-alerts"
            element={
              <ProtectedRoute>
                <SafetyAlerts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/services"
            element={
              <ProtectedRoute>
                <ServiceRecords />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recommendations"
            element={
              <ProtectedRoute>
                <Recommendations />
              </ProtectedRoute>
            }
          />

          {/* Administrative governance */}
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute>
                <AuditLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rules"
            element={
              <ProtectedRoute>
                <RulesConfig />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
