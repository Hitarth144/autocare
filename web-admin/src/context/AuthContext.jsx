import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const getAuthErrorMessage = (error) => {
  const message = error?.message || '';
  if (message.toLowerCase().includes('invalid login credentials')) return 'Invalid email or password. Please check your credentials.';
  if (message.toLowerCase().includes('email not confirmed')) return 'Your email is not verified. Please confirm your email first.';
  if (message.toLowerCase().includes('user not found')) return 'No account found with this email address.';
  if (message.toLowerCase().includes('too many requests')) return 'Too many login attempts. Please try again later.';
  return message || 'Unable to sign in. Please try again.';
};

async function loadProfile(session) {
  if (!session?.user) return { user: null, error: null };

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role')
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) return { user: null, error: new Error(`Database error while loading profile: ${error.message}`) };
  if (!profile) return { user: null, error: new Error('Profile not found. Please contact the administrator.') };

  return {
    user: {
      id: profile.id,
      name: profile.full_name || profile.email || session.user.email,
      email: profile.email || session.user.email,
      role: profile.role,
    },
    error: null,
  };
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [adminExists, setAdminExists] = useState(null);
  const [adminCheckLoading, setAdminCheckLoading] = useState(true);
  const [adminCheckError, setAdminCheckError] = useState('');
  const adminExistsRef = useRef(null);
  const isSigningOutRef = useRef(false);
  const lastHandledTokenRef = useRef(null);

  const refreshAdminExists = useCallback(async () => {
    setAdminCheckLoading(true);
    setAdminCheckError('');
    try {
      const { data, error } = await supabase.rpc('admin_exists');
      if (error) throw error;
      if (typeof data !== 'boolean') throw new Error('The admin_exists check returned an invalid response.');
      adminExistsRef.current = data;
      setAdminExists(data);
      return data;
    } catch (error) {
      adminExistsRef.current = null;
      setAdminExists(null);
      setAdminCheckError(getAuthErrorMessage(error));
      return null;
    } finally {
      setAdminCheckLoading(false);
    }
  }, []);

  const applySession = useCallback(async (session) => {
    if (!session) {
      lastHandledTokenRef.current = null;
      isSigningOutRef.current = false;
      setUser(null);
      setLoading(false);
      return;
    }

    if (lastHandledTokenRef.current === session.access_token) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const result = await loadProfile(session);
    if (result.error) {
      setUser(null);
      setAuthError(getAuthErrorMessage(result.error));
      setLoading(false);
      return;
    }

    if (result.user.role === 'worker') {
      isSigningOutRef.current = true;
      lastHandledTokenRef.current = null;
      setUser(null);
      setAuthError('Workers must use the mobile app.');
      setLoading(false);
      await supabase.auth.signOut({ scope: 'local' });
      return;
    }

    let exists = adminExistsRef.current;
    if (exists === null) exists = await refreshAdminExists();
    if (exists === null) {
      setUser(null);
      setLoading(false);
      return;
    }
    lastHandledTokenRef.current = session.access_token;

    if (!['admin', 'super_admin'].includes(result.user.role) && exists) {
      setUser(null);
      setAuthError('Access denied. This account is not authorized to use the web portal.');
      setLoading(false);
      if (!isSigningOutRef.current) {
        isSigningOutRef.current = true;
        await supabase.auth.signOut({ scope: 'local' });
      }
      return;
    }

    isSigningOutRef.current = false;
    setUser(result.user);
    setAuthError('');
    setLoading(false);
  }, [refreshAdminExists]);

  const retryAdminCheck = async () => {
    const exists = await refreshAdminExists();
    if (exists !== null) {
      const { data } = await supabase.auth.getSession();
      if (data.session) await applySession(data.session);
    }
    return exists;
  };

  useEffect(() => {
    let active = true;

    localStorage.removeItem('aci_user');
    localStorage.removeItem('aci_token');
    refreshAdminExists();

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(getAuthErrorMessage(error));
        setLoading(false);
        return;
      }
      applySession(data.session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        lastHandledTokenRef.current = null;
        isSigningOutRef.current = false;
        if (active) setUser(null);
        return;
      }
      Promise.resolve().then(() => active && applySession(session));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [applySession, refreshAdminExists]);

  const login = async (email, password) => {
    setLoading(true);
    setAuthError('');
    isSigningOutRef.current = false;
    try {
      if (!email?.trim() || !password) throw new Error('Email and password are required.');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
      if (!data.session) throw new Error('Login successful but no session was created.');

      const result = await loadProfile(data.session);
      if (result.error) throw result.error;
      if (result.user.role === 'worker') {
        isSigningOutRef.current = true;
        lastHandledTokenRef.current = null;
        await supabase.auth.signOut({ scope: 'local' });
        setUser(null);
        const message = 'Workers must use the mobile app.';
        setAuthError(message);
        throw new Error(message);
      }

      let exists = adminExistsRef.current;
      if (exists === null) exists = await refreshAdminExists();
      if (exists === null) throw new Error('Could not verify whether an admin account exists. Please retry.');

      if (!['admin', 'super_admin'].includes(result.user.role) && exists) {
        isSigningOutRef.current = true;
        await supabase.auth.signOut({ scope: 'local' });
        setUser(null);
        throw new Error('Access denied. This account is not authorized to use the web portal.');
      }

      lastHandledTokenRef.current = data.session.access_token;
      setUser(result.user);
      setAuthError('');
      return { success: true, user: result.user };
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  const completeAdminSetup = async () => {
    setLoading(true);
    setAuthError('');
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error('Please log in before completing admin setup.');

      const { error } = await supabase.rpc('claim_first_admin');
      if (error) {
        const exists = await refreshAdminExists();
        if (exists) {
          isSigningOutRef.current = true;
          await supabase.auth.signOut({ scope: 'local' });
          setUser(null);
          throw new Error('Access denied. An admin account already exists.');
        }
        throw error;
      }

      const result = await loadProfile(sessionData.session);
      if (result.error) throw result.error;
      if (!['admin', 'super_admin'].includes(result.user.role)) {
        isSigningOutRef.current = true;
        await supabase.auth.signOut({ scope: 'local' });
        setUser(null);
        throw new Error('Access denied. This account could not claim the admin role.');
      }

      await refreshAdminExists();
      lastHandledTokenRef.current = sessionData.session.access_token;
      setUser(result.user);
      setAuthError('');
      return result.user;
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  const signUpFirstAdmin = async ({ fullName, email, password }) => {
    if (adminExistsRef.current !== false) {
      throw new Error('First admin setup is unavailable. Retry the admin check.');
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) throw error;

    if (!data.session) return { needsEmailConfirmation: true };

    lastHandledTokenRef.current = data.session.access_token;
    await completeAdminSetup();
    return { needsEmailConfirmation: false };
  };

  const logout = async () => {
    isSigningOutRef.current = true;
    lastHandledTokenRef.current = null;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) setAuthError(getAuthErrorMessage(error));
    else setAuthError('');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user, loading, authError, adminExists, adminCheckLoading, adminCheckError,
      isSuperAdmin: user?.role === 'super_admin',
      refreshAdminExists, retryAdminCheck, login, logout, signUpFirstAdmin, completeAdminSetup,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
