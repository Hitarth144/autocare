import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('aci_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    // Default logged in as Super Admin for instant demonstrability
    const defaultUser = {
      id: 'adm-001',
      name: 'Chief Administrator',
      email: 'admin@autocare.com',
      role: 'SUPER_ADMIN',
    };
    localStorage.setItem('aci_user', JSON.stringify(defaultUser));
    localStorage.setItem('aci_token', 'demo-jwt-super-admin-token');
    return defaultUser;
  });

  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      // Check for Super Admin
      if (email.toLowerCase().includes('super') || email.toLowerCase() === 'admin@autocare.com') {
        const superAdminUser = {
          id: 'adm-001',
          name: 'Chief Administrator',
          email: email,
          role: 'SUPER_ADMIN',
        };
        setUser(superAdminUser);
        localStorage.setItem('aci_user', JSON.stringify(superAdminUser));
        localStorage.setItem('aci_token', 'super-admin-token-' + Date.now());
        return { success: true, user: superAdminUser };
      }

      // Standard Admin
      const adminUser = {
        id: 'adm-002',
        name: email.split('@')[0].replace('.', ' ').toUpperCase() + ' ADMIN',
        email: email,
        role: 'ADMIN',
      };
      setUser(adminUser);
      localStorage.setItem('aci_user', JSON.stringify(adminUser));
      localStorage.setItem('aci_token', 'admin-token-' + Date.now());
      return { success: true, user: adminUser };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('aci_token');
    localStorage.removeItem('aci_user');
    setUser(null);
  };

  const switchRole = (newRole) => {
    const updated = {
      ...user,
      role: newRole,
      name: newRole === 'SUPER_ADMIN' ? 'Chief Administrator' : 'Branch Operations Admin',
      email: newRole === 'SUPER_ADMIN' ? 'admin@autocare.com' : 'branch.admin@autocare.com'
    };
    setUser(updated);
    localStorage.setItem('aci_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, switchRole, isSuperAdmin: user?.role === 'SUPER_ADMIN' }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
