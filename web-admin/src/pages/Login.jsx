import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { Car, Mail, ArrowRight, Lock, Sun, Moon } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('ADMIN');
  const [error, setError] = useState('');
  const { login, loading, authError } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide both administrative email and password.');
      return;
    }

    try {
      const res = await login(email, password, selectedRole);
      if (res?.user?.role === 'SUPER_ADMIN' || res?.user?.role === 'super_admin') {
        navigate('/super/admins');
      } else if (res?.user?.role === 'worker') {
        navigate('/worker');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err?.message || 'Invalid credentials or unauthorized administrative role.');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-app p-4 text-ink transition-colors">
      <div className="absolute right-5 top-5 z-20 flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
        <button
          type="button"
          onClick={() => setTheme('light')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            theme === 'light'
              ? 'border border-primary bg-primary-subtle text-primary'
              : 'text-muted hover:bg-hover hover:text-ink'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Light
        </button>
        <button
          type="button"
          onClick={() => setTheme('dark')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            theme === 'dark'
              ? 'border border-primary bg-primary-subtle text-primary'
              : 'text-muted hover:bg-hover hover:text-ink'
          }`}
        >
          <Moon className="h-3.5 w-3.5" />
          Dark
        </button>
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6 rounded-xl border border-line bg-surface p-8">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-subtle text-primary">
            <Car className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Auto Care Intelligence</h1>
          <p className="text-xs text-muted">Web Administration & Operations Portal</p>
        </div>

        {error || authError ? (
          <div className="rounded-lg border border-danger bg-danger-subtle p-3 text-xs font-medium text-danger">
            {error || authError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-ink">Administrative Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="email"
                placeholder="admin@autocare.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-line bg-subtle py-2.5 pl-10 pr-4 text-ink outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-subtle"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-ink">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-line bg-subtle py-2.5 pl-10 pr-4 text-ink outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-subtle"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary bg-primary py-3 text-xs font-bold text-on-primary transition-colors hover:bg-primary-hover"
          >
            {loading ? 'Authenticating...' : 'Sign In to Portal'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Portal Role Selection (enforced against public.profiles on login) */}
        <div className="space-y-2 border-t border-line pt-4">
          <p className="text-center text-[11px] font-medium text-muted">Portal Role:</p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setSelectedRole('ADMIN')}
              className={`p-2 rounded-lg border font-semibold transition-colors text-center ${
                selectedRole === 'ADMIN'
                  ? 'border-primary bg-primary-subtle text-primary'
                  : 'border-line bg-subtle text-muted'
              }`}
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole('SUPER_ADMIN')}
              className={`p-2 rounded-lg border font-semibold transition-colors text-center ${
                selectedRole === 'SUPER_ADMIN'
                  ? 'border-primary bg-primary-subtle text-primary'
                  : 'border-line bg-subtle text-muted'
              }`}
            >
              Super Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
