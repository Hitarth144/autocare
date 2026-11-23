import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, UserCheck, LogOut, Bell, Car, Sparkles, RefreshCw } from 'lucide-react';

const Navbar = ({ onOpenNotifications }) => {
  const { user, logout, switchRole, isSuperAdmin } = useAuth();

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-400">
          <Car className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-wide text-slate-100 flex items-center gap-2">
            Auto Care Intelligence
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full border border-slate-700">v1.0-RC</span>
          </h1>
          <p className="text-xs text-slate-400">Enterprise Automotive Health & Service Administration</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Quick Role Switcher Pill for Testing / Viva Evaluation */}
        <div className="hidden md:flex items-center gap-1.5 bg-slate-800/90 border border-slate-700/80 rounded-lg p-1 text-xs">
          <span className="text-[11px] text-slate-400 px-2 font-medium">Demo Role:</span>
          <button
            onClick={() => switchRole('SUPER_ADMIN')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              isSuperAdmin
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Super Admin
          </button>
          <button
            onClick={() => switchRole('ADMIN')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              !isSuperAdmin
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Admin
          </button>
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-200">{user?.name}</div>
            <div className="text-[11px] text-sky-400 font-mono tracking-tight flex items-center justify-end gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              {user?.role}
            </div>
          </div>

          <button
            onClick={logout}
            title="Log out"
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors border border-transparent hover:border-rose-500/20"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
