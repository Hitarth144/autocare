import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Car, Lock, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FirstAdminSetup = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user, adminExists, adminCheckLoading, adminCheckError, retryAdminCheck, signUpFirstAdmin, completeAdminSetup, loading } = useAuth();
  const navigate = useNavigate();

  if (adminCheckLoading) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">Checking admin setup…</div>;
  }

  if (adminCheckError) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-3xl p-8 space-y-4 text-center">
          <p className="text-rose-300 text-sm">{adminCheckError}</p>
          <button type="button" onClick={retryAdminCheck} className="w-full py-3 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs">Retry admin check</button>
        </div>
      </div>
    );
  }

  if (adminExists === true) return <Navigate to="/login" replace />;
  if (user?.role === 'admin') return <Navigate to="/" replace />;

  const handleSignup = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpFirstAdmin({ fullName, email, password });
      if (result.needsEmailConfirmation) {
        navigate('/login', { replace: true, state: { notice: 'Confirm your email, then log in to complete admin setup.' } });
        return;
      }
      navigate('/', { replace: true });
    } catch (signupError) {
      setError(signupError?.message || 'Unable to create admin account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaim = async () => {
    setError('');
    setSubmitting(true);
    try {
      await completeAdminSetup();
      navigate('/', { replace: true });
    } catch (claimError) {
      setError(claimError?.message || 'Unable to complete admin setup.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-2xl flex items-center justify-center mx-auto shadow-inner"><Car className="w-7 h-7" /></div>
          <h1 className="text-xl font-bold text-slate-100 tracking-tight">Create Admin Account</h1>
          <p className="text-xs text-slate-400">Set up the first administrator for Auto Care Intelligence.</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">{error}</div>}

        {user ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-slate-300">You are signed in as {user.email}. Complete the first admin setup to open the dashboard.</p>
            <button type="button" onClick={handleClaim} disabled={submitting || loading} className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2">
              {submitting || loading ? 'Completing setup…' : 'Complete admin setup'} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignup} className="space-y-4 text-xs">
            <label className="block font-semibold text-slate-300">Full name
              <div className="relative mt-1"><UserRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" /><input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500" required /></div>
            </label>
            <label className="block font-semibold text-slate-300">Email
              <div className="relative mt-1"><Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500" required /></div>
            </label>
            <label className="block font-semibold text-slate-300">Password
              <div className="relative mt-1"><Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" /><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500" required /></div>
            </label>
            <label className="block font-semibold text-slate-300">Confirm password
              <div className="relative mt-1"><Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" /><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500" required /></div>
            </label>
            <button type="submit" disabled={submitting || loading} className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2">
              {submitting || loading ? 'Creating account…' : 'Create Admin Account'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default FirstAdminSetup;
