import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, Car, Menu, Sun, Moon } from 'lucide-react';

const Navbar = ({ onMenuToggle }) => {
  const { user, logout, isSuperAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onMenuToggle} className="rounded-lg p-2 text-muted hover:bg-hover lg:hidden" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
          <Car className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-bold text-ink">Auto Care Intelligence</h1>
          <p className="hidden text-xs text-muted sm:block">{isSuperAdmin ? 'Administration' : 'Fleet operations'}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-40 truncate text-xs font-semibold text-ink">{user?.name}</p>
          <p className="text-[11px] text-muted">{user?.role}</p>
        </div>
        <button type="button" onClick={toggleTheme} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} className="rounded-lg border border-line p-2 text-muted hover:bg-hover hover:text-ink" aria-label="Toggle theme">
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
        <button type="button" onClick={handleLogout} title="Log out" className="rounded-lg border border-line p-2 text-muted hover:border-danger hover:bg-danger-subtle hover:text-danger">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
