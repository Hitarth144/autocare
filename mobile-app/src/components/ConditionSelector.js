import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function ConditionSelector({ value = 'GOOD', onChange }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const CONDITIONS = [
    { id: 'GOOD', label: 'GOOD', icon: '✓', color: colors.successText, border: colors.success, activeBg: colors.success },
    { id: 'WARNING', label: 'ATTENTION', icon: '⚠️', color: colors.warningText, border: colors.warning, activeBg: colors.warning },
    { id: 'CRITICAL', label: 'CRITICAL', icon: '✕', color: colors.dangerText, border: colors.danger, activeBg: colors.danger },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>OVERALL SYSTEM CONDITION *</Text>
      <View style={styles.btnRow}>
        {CONDITIONS.map((cond) => {
          const isSelected = value === cond.id || (cond.id === 'WARNING' && value === 'ATTENTION');
          return (
            <TouchableOpacity
              key={cond.id}
              style={[
                styles.btn,
                { borderColor: isSelected ? cond.border : colors.border },
                isSelected
                  ? { backgroundColor: cond.activeBg }
                  : { backgroundColor: colors.surfaceAlt },
              ]}
              activeOpacity={0.8}
              onPress={() => onChange(cond.id)}
            >
              <Text style={styles.btnIcon}>{cond.icon}</Text>
              <Text
                style={[
                  styles.btnText,
                  { color: isSelected ? '#ffffff' : cond.color },
                  isSelected && styles.btnTextActive,
                ]}
              >
                {cond.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      marginVertical: 10,
    },
    label: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    btnRow: {
      flexDirection: 'row',
      gap: 8,
    },
    btn: {
      flex: 1,
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1.5,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 6,
    },
    btnIcon: {
      fontSize: 13,
      marginBottom: 2,
    },
    btnText: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.3,
    },
    btnTextActive: {
      fontWeight: '900',
    },
  });
