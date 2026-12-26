import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Car,
  Users,
  Wrench,
  ClipboardCheck,
  AlertTriangle,
  History,
  Lightbulb,
  Shield,
  FileText,
  Sliders,
  X,
} from 'lucide-react';

const Sidebar = ({ open, onClose }) => {
  const { isSuperAdmin } = useAuth();
  const navItems = [
    { label: 'Overview', path: '/', icon: LayoutDashboard },
    { label: 'Vehicles', path: '/vehicles', icon: Car },
    { label: 'Owners', path: '/owners', icon: Users },
    { label: 'Mechanics', path: '/mechanics', icon: Wrench },
    { label: 'Inspections', path: '/inspections', icon: ClipboardCheck },
    { label: 'Safety alerts', path: '/safety-alerts', icon: AlertTriangle },
    { label: 'Service records', path: '/services', icon: History },
    { label: 'Recommendations', path: '/recommendations', icon: Lightbulb },
  ];
  const superAdminItems = [
    { label: 'Admin management', path: '/super/admins', icon: Shield },
    { label: 'Audit logs', path: '/super/audit-logs', icon: FileText },
    { label: 'Scoring rules', path: '/super/rules', icon: Sliders },
  ];
  const items = isSuperAdmin ? superAdminItems : navItems;

  return (
    <>
      {open && (
        <button type="button" aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-40 bg-overlay lg:hidden" />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[240px] shrink-0 flex-col border-r border-line bg-surface transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-4 lg:hidden">
          <span className="text-sm font-bold text-ink">Navigation</span>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-hover" aria-label="Close navigation">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-3">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {isSuperAdmin ? 'Administration' : 'Workspace'}
          </p>
          <nav className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-sm dark:from-blue-500/15 dark:to-indigo-500/15 dark:text-blue-300'
                        : 'text-muted hover:bg-hover hover:text-ink'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
