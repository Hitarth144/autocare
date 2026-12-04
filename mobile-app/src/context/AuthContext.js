import React, { createContext, useContext, useEffect, useState } from 'react';
import { dataStore } from '../services/dataStore';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

async function profileForSession(session) {
  if (!session?.user) return { user: null, role: null, error: null };

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role')
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) return { user: null, role: null, error };
  if (!profile || !['customer', 'mechanic'].includes(profile.role)) {
    return { user: null, role: null, error: new Error('Your account profile is missing or has an unsupported role. Contact support.') };
  }

  const role = profile.role;
  const user = {
    id: profile.id,
    name: profile.full_name || session.user.email?.split('@')[0] || 'Customer',
    email: profile.email || session.user.email,
    role,
  };

  if (role === 'customer') {
    const ownerProfile = dataStore.getOwnerProfile(user.email) || dataStore.getOwnerProfile(session.user.phone || '');
    if (ownerProfile) {
      Object.assign(user, {
        phone: ownerProfile.phone,
        address: ownerProfile.address,
        notificationPreferences: ownerProfile.notificationPreferences,
        vehicles: dataStore.getOwnerVehicles(ownerProfile.phone),
      });
    } else {
      user.vehicles = [];
    }
  }

  return { user, role, error: null };
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  useEffect(() => {
    let active = true;
    const applySession = async (session) => {
      if (!session) {
        if (active) {
          setUser(null);
          setRole(null);
          setSelectedVehicleId(null);
          setAuthError('');
          setLoading(false);
        }
        return;
      }

      if (active) setLoading(true);
      const result = await profileForSession(session);
      if (!active) return;
      setUser(result.user);
      setRole(result.role);
      setAuthError(result.error?.message || '');
      setSelectedVehicleId(result.user?.vehicles?.[0]?.id || null);
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        if (active) {
          setAuthError(error.message);
          setLoading(false);
        }
        return;
      }
      return applySession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer database work until Supabase finishes the auth callback.
      Promise.resolve().then(() => applySession(session));
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    setAuthError('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { success: false, error: error.message };

    const result = await profileForSession(data.session);
    if (result.error) {
      await supabase.auth.signOut();
      setAuthError(result.error.message);
      return { success: false, error: result.error.message };
    }
    setUser(result.user);
    setRole(result.role);
    setSelectedVehicleId(result.user?.vehicles?.[0]?.id || null);
    return { success: true, role: result.role };
  };

  const signup = async (fullName, email, password) => {
    setAuthError('');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) return { success: false, error: error.message };
    if (!data.session) return { success: true, confirmationRequired: true };

    const result = await profileForSession(data.session);
    if (result.error) {
      await supabase.auth.signOut();
      return { success: false, error: result.error.message };
    }
    setUser(result.user);
    setRole(result.role);
    setSelectedVehicleId(null);
    return { success: true, role: result.role };
  };

  const switchVehicle = (vehicleId) => setSelectedVehicleId(vehicleId);

  const updateProfile = async (updates) => {
    if (role !== 'customer' || !user?.id) throw new Error('Customer profile is unavailable.');
    const fullName = updates.name?.trim();
    if (!fullName) throw new Error('Please enter your name.');
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', user.id)
      .select('full_name')
      .single();
    if (error) throw error;
    setUser((previous) => ({
      ...previous,
      name: data.full_name,
      email: updates.email ?? previous.email,
      address: updates.address ?? previous.address,
      notificationPreferences: updates.notificationPreferences ?? previous.notificationPreferences,
    }));
    // Keep local mock records in sync where they have an associated phone.
    if (user.phone) dataStore.updateOwnerProfile(user.phone, { name: fullName });
    return data;
  };

  const updatePassword = async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  };

  return (
    <AuthContext.Provider value={{
      user, role, loading, authError, needsPasswordChange: false,
      selectedVehicleId, setSelectedVehicleId, switchVehicle, updateProfile,
      login, signup, logout, updatePassword, completePasswordChange: () => {},
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
