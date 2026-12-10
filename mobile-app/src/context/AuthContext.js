import React, { createContext, useContext, useState, useEffect } from 'react';
import { demoMechanics } from '../services/mockMobileData';
import { dataStore } from '../services/dataStore';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // { role: 'OWNER' | 'MECHANIC', ... }
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [needsPasswordChange, setNeedsPasswordChange] = useState(false);

  // Background sync with backend on initial load
  useEffect(() => {
    dataStore.syncWithBackend().catch(() => {});
  }, []);

  // Re-sync vehicle list when dataStore changes
  useEffect(() => {
    const unsub = dataStore.subscribe(() => {
      if (user?.role === 'OWNER' && user?.phone) {
        const freshVehicles = dataStore.getOwnerVehicles(user.phone);
        setUser((prev) => (prev ? { ...prev, vehicles: freshVehicles } : prev));
        if (freshVehicles.length > 0 && (!selectedVehicleId || !freshVehicles.find((v) => v.id === selectedVehicleId))) {
          setSelectedVehicleId(freshVehicles[0].id);
        }
      }
    });
    return unsub;
  }, [user?.role, user?.phone, selectedVehicleId]);

  const login = (identifier, password) => {
    const cleanId = String(identifier).trim();

    // 4-Digit Numeric Code = MECHANIC
    if (/^\d{4}$/.test(cleanId) || cleanId.toUpperCase().startsWith('MECH')) {
      const codeOnly = cleanId.replace(/[^0-9]/g, '') || cleanId;
      const mech = demoMechanics.find((m) => m.code === codeOnly) || {
        id: `mech-${codeOnly}`,
        code: codeOnly,
        name: `Authorized Technician #${codeOnly}`,
        specialization: 'Certified Multi-Point Inspector',
        inspectionsToday: 1,
      };

      const loggedMech = {
        role: 'MECHANIC',
        ...mech,
      };
      setUser(loggedMech);
      setSelectedVehicleId(null);
      setNeedsPasswordChange(false);
      return { success: true, role: 'MECHANIC' };
    }

    // Otherwise treated as Vehicle Owner (Phone Number)
    let profile = dataStore.getOwnerProfile(cleanId);
    let ownerVehicles = dataStore.getOwnerVehicles(cleanId);

    // If profile not found, check if demo owner or create a default guest profile
    if (!profile) {
      profile = dataStore.updateOwnerProfile(cleanId, {
        name: 'Valued Customer',
        phone: cleanId,
      });
      ownerVehicles = dataStore.getOwnerVehicles(cleanId);
    }

    const isTempPass = cleanId === '9811223344';
    if (isTempPass) {
      setNeedsPasswordChange(true);
    } else {
      setNeedsPasswordChange(false);
    }

    const loggedOwner = {
      role: 'OWNER',
      id: profile.id,
      name: profile.name,
      phone: profile.phone,
      email: profile.email,
      address: profile.address,
      notificationPreferences: profile.notificationPreferences,
      vehicles: ownerVehicles,
    };

    setUser(loggedOwner);
    if (ownerVehicles.length > 0) {
      setSelectedVehicleId(ownerVehicles[0].id);
    } else {
      setSelectedVehicleId(null);
    }

    return { success: true, role: 'OWNER', needsPasswordChange: isTempPass };
  };

  const switchVehicle = (vehicleId) => {
    setSelectedVehicleId(vehicleId);
  };

  const updateProfile = (updates) => {
    if (user?.role === 'OWNER') {
      const updated = dataStore.updateOwnerProfile(user.phone, updates);
      setUser((prev) => ({
        ...prev,
        name: updated.name,
        email: updated.email,
        address: updated.address,
        notificationPreferences: updated.notificationPreferences,
      }));
      return updated;
    }
  };

  const completePasswordChange = () => {
    setNeedsPasswordChange(false);
  };

  const logout = () => {
    setUser(null);
    setSelectedVehicleId(null);
    setNeedsPasswordChange(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role,
        needsPasswordChange,
        selectedVehicleId,
        setSelectedVehicleId,
        switchVehicle,
        updateProfile,
        login,
        logout,
        completePasswordChange,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
