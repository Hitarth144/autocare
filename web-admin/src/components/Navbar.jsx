import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Car } from 'lucide-react';

const Navbar = ({ onOpenNotifications }) => {
  const { user, logout } = useAuth();

  return (
    <header className="min-h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 sm:px-6 py-2 flex items-center justify-between gap-3 sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-400">
          <Car className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-wide text-slate-100 flex items-center gap-2">
            Auto Care Intelligence
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full border border-slate-700">v1.0-RC</span>
          </h1>
          <p className="hidden sm:block text-xs text-slate-500">Automotive health & service administration</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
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
