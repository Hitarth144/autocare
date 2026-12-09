import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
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
  ChevronRight,
  ShieldCheck,
  Layers,
  Sun,
  Moon,
} from 'lucide-react';

const Sidebar = () => {
  const { isSuperAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const navItems = [
    { label: 'Overview', path: '/', icon: LayoutDashboard },
    { label: 'Vehicles', path: '/vehicles', icon: Car },
    { label: 'Vehicle Owners', path: '/owners', icon: Users },
    { label: 'Mechanics', path: '/mechanics', icon: Wrench },
    { label: 'Inspections', path: '/inspections', icon: ClipboardCheck },
    { label: 'Safety Alerts', path: '/safety-alerts', icon: AlertTriangle, badge: '3' },
    { label: 'Service Records', path: '/services', icon: History },
    { label: 'Recommendations', path: '/recommendations', icon: Lightbulb },
  ];

  const superAdminItems = [
    { label: 'Admin Management', path: '/super/admins', icon: Shield },
    { label: 'Audit Logs', path: '/super/audit-logs', icon: FileText },
    { label: 'Scoring Rules', path: '/super/rules', icon: Sliders },
  ];

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 flex-1 space-y-6">
        {isSuperAdmin ? (
          <div>
            <div className="flex items-center gap-2 px-3 mb-2 text-[11px] font-bold tracking-wider text-amber-600 dark:text-amber-400 uppercase">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Super Admin Controls
            </div>
            <p className="px-3 mb-3 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              Governance tier dedicated to managing workshop administrators, audit trails, and scoring rules.
            </p>
            <nav className="space-y-1">
              {superAdminItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                        isActive
                          ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 dark:text-slate-500" />
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 px-3 mb-2 text-[11px] font-bold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
              <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Operations & Fleet
            </div>
            <p className="px-3 mb-3 text-[11px] text-slate-500 leading-snug">
              Day-to-day workshop fleet management, inspections, and customer services.
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-500/20 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge ? (
                      <span className="text-[10px] bg-rose-50 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded-full font-bold">
                        {item.badge}
                      </span>
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 dark:text-slate-500" />
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Role-Specific Bottom Telemetry & Theme Quick Setting */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800/60 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-sky-300 dark:hover:border-slate-700 transition-colors"
        >
          <span className="flex items-center gap-2">
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-sky-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            )}
            <span>Theme: {isDark ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase">
            Switch
          </span>
        </button>

        {isSuperAdmin ? (
          <div className="bg-white dark:bg-slate-900/90 border border-amber-200 dark:border-amber-900/30 rounded-xl p-3 text-xs">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold mb-1">
              <Shield className="w-3.5 h-3.5" />
              Super Admin Authority
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Scope: <span className="text-amber-700 dark:text-amber-300 font-semibold">Admin Governance</span>
              <br />
              Audit Trail: <span className="text-emerald-600 dark:text-emerald-400 font-medium">Strict Traceability</span>
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
              Fleet Operations
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Health Engine: <span className="font-mono text-sky-600 dark:text-sky-400">v1.0.2</span>
              <br />
              Calculation: Deterministic
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
