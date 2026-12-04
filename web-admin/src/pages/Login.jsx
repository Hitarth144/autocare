  import React, { useState } from 'react';
  import { useAuth } from '../context/AuthContext';
  import { useLocation, useNavigate } from 'react-router-dom';
  import { Car, Mail, ArrowRight, Lock } from 'lucide-react';

  const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login, loading, authError, user, adminExists, adminCheckLoading, adminCheckError, retryAdminCheck } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [notice] = useState(location.state?.notice || '');

    const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');

      if (!email || !password) {
        setError('Please provide both administrative email and password.');
        return;
      }

      try {
        await login(email, password);
        navigate('/');
      } catch (err) {
        setError(err?.message || authError || 'Invalid credentials or unauthorized administrative role.');
      }
    };

    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <Car className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-slate-100 tracking-tight">Auto Care Intelligence</h1>
            <p className="text-xs text-slate-400">Web Administration & Operations Portal</p>
          </div>

      {(error || authError || adminCheckError) && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {error || authError || adminCheckError}
            </div>
          )}

          {notice && <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs font-medium">{notice}</div>}

          {adminCheckError && (
            <button type="button" onClick={retryAdminCheck} className="w-full py-2 rounded-xl border border-slate-700 text-slate-300 text-xs">
              Retry admin check
            </button>
          )}

          {!adminCheckError && !adminCheckLoading && adminExists === false && user?.role !== 'admin' && (
            <button type="button" onClick={() => navigate('/setup')} className="w-full py-3 rounded-xl border border-sky-500/40 text-sky-300 font-bold text-xs">
              {user ? 'Complete admin setup' : 'Create Admin Account'}
            </button>
          )}

          {!adminCheckError && !adminCheckLoading && (!user || adminExists === true) && <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Administrative Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="admin@autocare.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2"
            >
              {loading ? 'Authenticating...' : 'Sign In to Portal'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>}

        </div>
      </div>
    );
  };

  export default Login;
