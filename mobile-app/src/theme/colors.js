// Light (Default) and Dark color palettes for AutoCare Intelligence Mobile App

export const lightColors = {
  isDark: false,
  statusBarStyle: 'dark-content',

  // Backgrounds & Surfaces
  outerBg: '#e2e8f0',
  background: '#f8fafc',
  navBg: '#ffffff',
  card: '#ffffff',
  surfaceAlt: '#f1f5f9',
  surfaceMuted: '#e2e8f0',
  inputBg: '#f8fafc',
  modalOverlay: 'rgba(15, 23, 42, 0.45)',

  // Borders
  cardBorder: '#e2e8f0',
  border: '#cbd5e1',
  borderSubtle: '#f1f5f9',

  // Typography
  text: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  textSubtle: '#94a3b8',

  // Brand & Accents
  primary: '#0284c7',
  primaryLight: '#0369a1',
  primarySoft: '#e0f2fe',
  primaryBorder: '#bae6fd',
  onPrimary: '#ffffff',

  accent: '#d97706',
  accentSoft: '#fef3c7',
  accentBorder: '#fde68a',

  // Semantic Status Colors
  success: '#059669',
  successText: '#047857',
  successSoft: '#ecfdf5',
  successBorder: '#a7f3d0',

  warning: '#d97706',
  warningText: '#b45309',
  warningSoft: '#fffbeb',
  warningBorder: '#fde68a',

  danger: '#e11d48',
  dangerText: '#be123c',
  dangerSoft: '#fff1f2',
  dangerBorder: '#fecdd3',

  // Controls
  switchTrackOff: '#cbd5e1',
  switchThumbOff: '#ffffff',
};

export const darkColors = {
  isDark: true,
  statusBarStyle: 'light-content',

  // Backgrounds & Surfaces
  outerBg: '#030712',
  background: '#090d16',
  navBg: '#0c1220',
  card: '#131b2e',
  surfaceAlt: '#0f172a',
  surfaceMuted: '#1e293b',
  inputBg: '#090d16',
  modalOverlay: 'rgba(2, 6, 23, 0.78)',

  // Borders
  cardBorder: '#1e293b',
  border: '#1e293b',
  borderSubtle: '#1e293b',

  // Typography
  text: '#f1f5f9',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  textSubtle: '#64748b',

  // Brand & Accents
  primary: '#0284c7',
  primaryLight: '#38bdf8',
  primarySoft: 'rgba(2, 132, 199, 0.16)',
  primaryBorder: 'rgba(56, 189, 248, 0.3)',
  onPrimary: '#ffffff',

  accent: '#f59e0b',
  accentSoft: 'rgba(245, 158, 11, 0.16)',
  accentBorder: 'rgba(245, 158, 11, 0.3)',

  // Semantic Status Colors
  success: '#10b981',
  successText: '#34d399',
  successSoft: 'rgba(16, 185, 129, 0.14)',
  successBorder: 'rgba(16, 185, 129, 0.35)',

  warning: '#f59e0b',
  warningText: '#fbbf24',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  warningBorder: 'rgba(245, 158, 11, 0.35)',

  danger: '#f43f5e',
  dangerText: '#fda4af',
  dangerSoft: 'rgba(244, 63, 94, 0.14)',
  dangerBorder: 'rgba(244, 63, 94, 0.35)',

  // Controls
  switchTrackOff: '#1e293b',
  switchThumbOff: '#64748b',
};

// Default export remains lightColors so static imports default to Light theme
export const colors = lightColors;
