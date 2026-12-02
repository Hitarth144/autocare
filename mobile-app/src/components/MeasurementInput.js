import React, { useMemo } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function MeasurementInput({
  label,
  value,
  onChangeText,
  placeholder,
  unit,
  helperText,
  keyboardType = 'numeric',
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSubtle}
          keyboardType={keyboardType}
        />
        {unit ? (
          <View style={styles.unitBadge}>
            <Text style={styles.unitText}>{unit}</Text>
          </View>
        ) : null}
      </View>
      {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      marginBottom: 12,
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: 6,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      minHeight: 50,
      paddingHorizontal: 12,
    },
    input: {
      flex: 1,
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
      paddingVertical: 10,
    },
    unitBadge: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    unitText: {
      color: colors.primaryLight,
      fontSize: 11,
      fontWeight: '800',
      fontFamily: 'monospace',
    },
    helperText: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 4,
      fontStyle: 'italic',
    },
  });
