import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { lightColors, darkColors } from '../theme/colors';

const STORAGE_KEY = 'aci_mobile_theme';

function getStoredTheme() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    }
  } catch (e) {
    // Ignore storage read errors in restricted environments
  }
  return 'light'; // Default to Light theme
}

function saveStoredTheme(mode) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, mode);
    }
  } catch (e) {
    // Ignore storage write errors
  }
}

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  colors: lightColors,
  setTheme: () => {},
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(getStoredTheme);

  const setTheme = (mode) => {
    const next = mode === 'dark' ? 'dark' : 'light';
    setThemeState(next);
    saveStoredTheme(next);
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  useEffect(() => {
    saveStoredTheme(theme);
  }, [theme]);

  const value = useMemo(() => {
    const isDark = theme === 'dark';
    return {
      theme,
      isDark,
      colors: isDark ? darkColors : lightColors,
      setTheme,
      toggleTheme,
    };
  }, [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
