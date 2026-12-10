import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, UserCheck, LogOut, Car, Sun, Moon } from 'lucide-react';

const Navbar = () => {
  const { user, logout, switchRole, isSuperAdmin } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const handleRoleSwitch = (newRole) => {
    switchRole(newRole);
    if (newRole === 'SUPER_ADMIN') {
      navigate('/super/admins');
    } else {
      navigate('/');
    }
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm dark:shadow-none">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-600 dark:text-sky-400">
          <Car className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-wide text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Auto Care Intelligence
            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
              {isSuperAdmin ? 'Super Admin Portal' : 'Fleet Admin Portal'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isSuperAdmin
              ? 'Administrator Governance & System Integrity'
              : 'Enterprise Automotive Health & Service Administration'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Easy-to-Understand Light / Dark Theme Switcher */}
        <div
          className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-lg p-1 text-xs"
          role="group"
          aria-label="Theme Switcher"
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            title="Switch to Light Mode"
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              theme === 'light'
                ? 'bg-white text-sky-700 border border-slate-200 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            title="Switch to Dark Mode"
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              theme === 'dark'
                ? 'bg-slate-900 text-sky-300 border border-slate-700 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
            <span>Dark</span>
          </button>
        </div>

        {/* Quick Role Switcher Pill for Testing / Viva Evaluation */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-lg p-1 text-xs">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 px-2 font-medium">Demo Role:</span>
          <button
            onClick={() => handleRoleSwitch('SUPER_ADMIN')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              isSuperAdmin
                ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Super Admin
          </button>
          <button
            onClick={() => handleRoleSwitch('ADMIN')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              !isSuperAdmin
                ? 'bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/30 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Admin
          </button>
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-200 dark:border-slate-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{user?.name}</div>
            <div
              className={`text-[11px] font-mono tracking-tight flex items-center justify-end gap-1 ${
                isSuperAdmin ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  isSuperAdmin ? 'bg-amber-500 dark:bg-amber-400' : 'bg-emerald-500 dark:bg-emerald-400'
                }`}
              ></span>
              {user?.role}
            </div>
          </div>

          <button
            onClick={logout}
            title="Log out"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors border border-transparent hover:border-rose-500/20"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
