import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

function mapProfile(profile) {
  if (profile?.is_active === false) return null;
  if (!profile || !['customer', 'mechanic'].includes(profile.role)) return null;
  return {
    id: profile.id,
    name: profile.full_name || profile.email || 'Account',
    email: profile.email || '',
    role: profile.role === 'mechanic' ? 'MECHANIC' : 'OWNER',
    profileRole: profile.role,
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const signOutPending = useRef(false);
  const profileRequest = useRef(0);

  const logout = useCallback(async () => {
    if (signOutPending.current) return;
    signOutPending.current = true;
    setAuthError('');
    setUser(null);
    setSelectedVehicleId(null);
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } finally {
      setSession(null);
      signOutPending.current = false;
    }
  }, []);

  const readProfile = useCallback(async (authSession) => {
    const requestId = ++profileRequest.current;
    if (!authSession?.user?.id) {
      setUser(null);
      setAuthLoading(false);
      return null;
    }
    setAuthLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id,full_name,email,role,is_active')
      .eq('id', authSession.user.id)
      .maybeSingle();
    if (requestId !== profileRequest.current) return null;
    if (error) {
      const details = [error.message, error.code ? `code: ${error.code}` : null]
        .filter(Boolean)
        .join(' | ');
      setAuthError(details || 'Could not load your account profile.');
      setAuthLoading(false);
      return null;
    }
    const nextUser = mapProfile(data);
    if (!nextUser) {
      if (data?.is_active === false) {
        setAuthError('This account is disabled. Contact an administrator.');
      } else if (data?.role === 'admin' || data?.role === 'super_admin') {
        setAuthError(`${data.role} accounts cannot sign in to the mobile app.`);
      } else if (!data) {
        setAuthError('Your account profile was not found. Existing customer and mechanic profiles must be present in public.profiles.');
      } else {
        setAuthError(`Unsupported account role: ${data.role}.`);
      }
      setUser(null);
      setAuthLoading(false);
      return null;
    }
    setAuthError('');
    setUser(nextUser);
    setAuthLoading(false);
    return nextUser;
  }, []);

  useEffect(() => {
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        profileRequest.current += 1;
        setUser(null);
        setSelectedVehicleId(null);
        setAuthLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message || 'Could not restore your session.');
      setSession(data?.session || null);
      if (!data?.session) setAuthLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user?.id) readProfile(session).catch((error) => {
      setAuthError(error.message || 'Could not load your account profile.');
      setAuthLoading(false);
    });
  }, [session, readProfile]);

  const login = useCallback(async (email, password) => {
    setAuthError('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(email).trim().toLowerCase(),
      password,
    });
    if (error) {
      const details = [error.message, error.code ? `code: ${error.code}` : null, error.status ? `status: ${error.status}` : null]
        .filter(Boolean)
        .join(' | ');
      console.error('[MobileAuth] signInWithPassword failed:', details);
      setAuthError(details || 'Invalid login credentials.');
      return { success: false, error: details };
    }
    if (!data?.session) {
      const message = 'Supabase authentication succeeded but no session was returned.';
      setAuthError(message);
      return { success: false, error: message };
    }
    setSession(data.session);
    const profile = await readProfile(data.session);
    if (!profile) {
      await supabase.auth.signOut({ scope: 'local' });
      setSession(null);
      setUser(null);
      return { success: false, error: 'Could not load an allowed customer or mechanic profile.' };
    }
    return { success: true, role: profile.role };
  }, [readProfile]);

  const updateProfile = useCallback(async ({ name }) => {
    if (!user?.id) throw new Error('Sign in before updating your profile.');
    const fullName = String(name || '').trim();
    if (!fullName) throw new Error('Please enter your full name.');
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', user.id)
      .select('id,full_name,email,role')
      .single();
    if (error) throw error;
    const nextUser = mapProfile(data);
    setUser(nextUser);
    return nextUser;
  }, [user?.id]);

  return (
    <AuthContext.Provider value={{
      user,
      role: user?.role,
      profileRole: user?.profileRole,
      authLoading,
      authError,
      selectedVehicleId,
      setSelectedVehicleId,
      switchVehicle: setSelectedVehicleId,
      updateProfile,
      login,
      logout,
      needsPasswordChange: false,
      completePasswordChange: () => {},
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
