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
  ChevronRight,
} from 'lucide-react';

const Sidebar = () => {
  const { isSuperAdmin } = useAuth();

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
    <aside className="w-64 border-r border-slate-800 bg-slate-900/40 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 flex-1 space-y-6">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase px-3 mb-2">
            Operations & Fleet
          </div>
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
                        ? 'bg-sky-500/15 text-sky-400 border border-sky-500/20 font-semibold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge ? (
                    <span className="text-[10px] bg-rose-500/20 border border-rose-500/30 text-rose-400 px-1.5 py-0.5 rounded-full font-bold">
                      {item.badge}
                    </span>
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-500" />
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Super Admin Section */}
        {isSuperAdmin && (
          <div className="pt-4 border-t border-slate-800/80">
            <div className="text-[11px] font-semibold tracking-wider text-amber-500/80 uppercase px-3 mb-2 flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-amber-400" />
              Super Admin Controls
            </div>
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
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20 font-semibold'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-500" />
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-800/60 bg-slate-950/40">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            System Operational
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Health Engine: <span className="font-mono text-sky-400">v1.0.2</span>
            <br />
            Calculation Mode: Deterministic
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
