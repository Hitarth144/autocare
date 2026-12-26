import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase, supabaseConfigError } from '../lib/supabase';

const AuthContext = createContext(null);

function mapProfile(profile) {
  if (profile?.is_active === false) return null;
  if (!profile || !['customer', 'mechanic', 'worker'].includes(profile.role)) return null;
  return {
    id: profile.id,
    name: profile.full_name || profile.email || 'Account',
    email: profile.email || '',
    role:
      profile.role === 'mechanic'
        ? 'MECHANIC'
        : profile.role === 'worker'
        ? 'WORKER'
        : 'OWNER',
    profileRole: profile.role,
  };
}

function formatProfileError(error) {
  if (!error) return 'Could not load your account profile.';
  const code = error.code ? `code: ${error.code}` : null;
  const message = error.message || 'Could not load your account profile.';
  return [message, code].filter(Boolean).join(' | ');
}

function formatAuthError(error) {
  if (!error) return 'Could not complete authentication.';
  const code = error.code ? `code: ${error.code}` : null;
  const status = error.status ? `status: ${error.status}` : null;
  return [error.message || 'Could not complete authentication.', code, status].filter(Boolean).join(' | ');
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(!supabaseConfigError);
  const [authError, setAuthError] = useState(supabaseConfigError || '');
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

  const readProfile = useCallback(async (authSession, options = {}) => {
    const requestId = ++profileRequest.current;
    const attempts = options.attempts ?? 3;
    if (!authSession?.user?.id) {
      setUser(null);
      setAuthLoading(false);
      return { profile: null, error: 'No authenticated user is available.' };
    }
    setAuthLoading(true);

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const { data: activeSessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        const message = formatProfileError(sessionError);
        if (requestId === profileRequest.current) {
          setAuthError(message);
          setAuthLoading(false);
        }
        return { profile: null, error: message };
      }
      if (!activeSessionData?.session?.user?.id) {
        if (attempt < attempts) {
          await delay(attempt * 300);
          continue;
        }
        const message = 'Authenticated session was not available. Please sign in again.';
        if (requestId === profileRequest.current) {
          setAuthError(message);
          setAuthLoading(false);
        }
        return { profile: null, error: message };
      }

      const userId = activeSessionData.session.user.id;
      const { data, error } = await supabase
        .from('profiles')
        .select('id,full_name,email,role,is_active')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        const message = formatProfileError(error);
        setAuthError(message);
        setAuthLoading(false);
        return { profile: null, error: message };
      }

      if (!data && attempt < attempts) {
        await delay(attempt * 300);
        continue;
      }

      const nextUser = mapProfile(data);
      if (!nextUser) {
        let message;
        if (data?.is_active === false) {
          message = 'This account is disabled. Contact an administrator.';
        } else if (data?.role === 'admin' || data?.role === 'super_admin') {
          message = `${data.role} accounts cannot sign in to the mobile app.`;
        } else if (!data) {
          message = 'Profile row not found in public.profiles for this account.';
        } else {
          message = `Unsupported account role: ${data.role}.`;
        }
        setAuthError(message);
        setUser(null);
        setAuthLoading(false);
        return { profile: null, error: message };
      }

      setAuthError('');
      setUser(nextUser);
      setAuthLoading(false);
      return { profile: nextUser, error: null };
    }

    const message = 'Could not load your account profile.';
    setAuthError(message);
    setAuthLoading(false);
    return { profile: null, error: message };
  }, []);

  useEffect(() => {
    if (!supabase) return;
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
    if (session?.user?.id && supabase) readProfile(session).catch((error) => {
      setAuthError(formatProfileError(error));
      setAuthLoading(false);
    });
  }, [session, readProfile]);

  const login = useCallback(async (email, password) => {
    setAuthError('');
    if (!supabase) {
      const message = supabaseConfigError || 'Supabase URL not configured';
      setAuthError(message);
      return { success: false, error: message };
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) {
      const code = String(error.code || '').toLowerCase();
      const status = Number(error.status);
      let message;
      if (code === 'invalid_credentials' || status === 400) {
        message = `Wrong email or password. ${formatAuthError(error)}`;
      } else if (code === 'over_request_rate_limit') {
        message = `Too many login attempts. Please wait and try again. ${formatAuthError(error)}`;
      } else if (/network|fetch|failed to fetch|timeout/i.test(error.message || '')) {
        message = `Could not reach Supabase. Check your network connection. ${formatAuthError(error)}`;
      } else {
        message = formatAuthError(error);
      }
      setAuthError(message);
      return { success: false, error: message };
    }
    if (!data?.session) {
      const message = 'Supabase authentication succeeded but no session was returned.';
      setAuthError(message);
      return { success: false, error: message };
    }
    setSession(data.session);
    const { profile, error: profileError } = await readProfile(data.session);
    if (!profile) {
      await supabase.auth.signOut({ scope: 'local' });
      setSession(null);
      setUser(null);
      return { success: false, error: profileError || 'Could not load an allowed customer or mechanic profile.' };
    }
    return { success: true, role: profile.role };
  }, [readProfile]);

  const signupCustomer = useCallback(async ({ fullName, email, password }) => {
    setAuthError('');
    if (!supabase) {
      const message = supabaseConfigError || 'Supabase URL not configured';
      setAuthError(message);
      return { success: false, error: message };
    }

    const normalizedFullName = String(fullName).trim();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!normalizedFullName) {
      const message = 'Please enter your full name.';
      setAuthError(message);
      return { success: false, error: message };
    }
    if (!normalizedEmail) {
      const message = 'Please enter your email address.';
      setAuthError(message);
      return { success: false, error: message };
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: normalizedFullName,
        },
      },
    });

    if (error) {
      const code = String(error.code || '').toLowerCase();
      let message;
      if (code.includes('user_already_exists') || code === 'over_email_send_rate_limit') {
        message = 'An account with this email already exists.';
      } else if (code.includes('weak_password') || /password/i.test(error.message || '')) {
        message = 'Password is too weak. Use at least 6 characters.';
      } else {
        message = formatAuthError(error);
      }
      setAuthError(message);
      return { success: false, error: message };
    }

    if (!data?.session) {
      const message = 'Account created. Confirm your email, then sign in.';
      setAuthError('');
      return { success: true, confirmationRequired: true, message };
    }

    setSession(data.session);
    const { profile, error: profileError } = await readProfile(data.session);
    if (!profile) {
      await supabase.auth.signOut({ scope: 'local' });
      setSession(null);
      setUser(null);
      const message = `Account created, but the customer profile could not be loaded. ${profileError || ''}`.trim();
      setAuthError(message);
      return { success: false, error: message };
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
      signupCustomer,
      logout,
      needsPasswordChange: false,
      completePasswordChange: () => {},
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
