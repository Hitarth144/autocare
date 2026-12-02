import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

/**
 * Full Settings Card with segmented Light / Dark selector.
 * Ideal for Customer Garage & Account and Mechanic Profile screens.
 */
export function ThemeSegmentedCard({ subtitle }) {
  const { theme, colors, setTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>App Theme</Text>
          <Text style={styles.cardSubtitle}>
            {subtitle || 'Choose Light Mode for bright daylight or Dark Mode for low light.'}
          </Text>
        </View>
        <View style={styles.activeBadge}>
          <Text style={styles.activeBadgeText}>{theme === 'light' ? '☀️ Light' : '🌙 Dark'}</Text>
        </View>
      </View>

      <View style={styles.segmentedRow}>
        <TouchableOpacity
          style={[styles.segmentBtn, theme === 'light' && styles.segmentBtnActive]}
          onPress={() => setTheme('light')}
          activeOpacity={0.8}
          accessibilityLabel="Switch to Light Mode"
        >
          <Text style={styles.segmentIcon}>☀️</Text>
          <View>
            <Text style={[styles.segmentLabel, theme === 'light' && styles.segmentLabelActive]}>
              Light Mode
            </Text>
            <Text style={[styles.segmentHint, theme === 'light' && styles.segmentHintActive]}>
              Clean & bright
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, theme === 'dark' && styles.segmentBtnActive]}
          onPress={() => setTheme('dark')}
          activeOpacity={0.8}
          accessibilityLabel="Switch to Dark Mode"
        >
          <Text style={styles.segmentIcon}>🌙</Text>
          <View>
            <Text style={[styles.segmentLabel, theme === 'dark' && styles.segmentLabelActive]}>
              Dark Mode
            </Text>
            <Text style={[styles.segmentHint, theme === 'dark' && styles.segmentHintActive]}>
              Easy at night
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/**
 * Compact, self-explanatory pill toggle for headers and Login screen.
 */
export function ThemeQuickPill({ compact = false }) {
  const { isDark, colors, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      style={styles.quickPill}
      onPress={toggleTheme}
      activeOpacity={0.75}
      accessibilityLabel={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      <Text style={styles.quickIcon}>{isDark ? '☀️' : '🌙'}</Text>
      <Text style={styles.quickText}>
        {compact ? (isDark ? 'Light' : 'Dark') : isDark ? 'Light Mode' : 'Dark Mode'}
      </Text>
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 16,
      marginBottom: 16,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
      marginBottom: 14,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    cardSubtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 3,
      lineHeight: 17,
    },
    activeBadge: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryBorder,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 99,
    },
    activeBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primaryLight,
    },
    segmentedRow: {
      flexDirection: 'row',
      gap: 10,
    },
    segmentBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: 14,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1.5,
      borderColor: colors.cardBorder,
    },
    segmentBtnActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    segmentIcon: {
      fontSize: 20,
    },
    segmentLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    segmentLabelActive: {
      color: colors.primaryLight,
      fontWeight: '800',
    },
    segmentHint: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 1,
    },
    segmentHintActive: {
      color: colors.primaryLight,
    },
    quickPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 99,
    },
    quickIcon: {
      fontSize: 13,
    },
    quickText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
    },
  });
