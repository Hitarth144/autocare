import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function ProgressBar({ current, total, label = 'checked' }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const safeTotal = total > 0 ? total : 1;
  const pct = Math.min(Math.round((current / safeTotal) * 100), 100);

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.labelText}>
          {current} of {total} systems {label}
        </Text>
        <Text style={styles.pctText}>{pct}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      marginVertical: 10,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    labelText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    pctText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.successText,
      fontFamily: 'monospace',
    },
    track: {
      height: 8,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 6,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      backgroundColor: colors.success,
      borderRadius: 6,
    },
  });
