import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function InspectionSystemCard({
  system,
  checked,
  condition,
  measurementsSummary,
  onPress,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const getStatusConfig = () => {
    if (!checked) {
      return {
        label: 'NOT CHECKED',
        color: colors.textMuted,
        bg: colors.surfaceAlt,
        border: colors.border,
      };
    }
    if (condition === 'CRITICAL') {
      return {
        label: 'CRITICAL',
        color: colors.dangerText,
        bg: colors.dangerSoft,
        border: colors.dangerBorder,
      };
    }
    if (condition === 'WARNING' || condition === 'ATTENTION') {
      return {
        label: 'ATTENTION',
        color: colors.warningText,
        bg: colors.warningSoft,
        border: colors.warningBorder,
      };
    }
    return {
      label: 'GOOD',
      color: colors.successText,
      bg: colors.successSoft,
      border: colors.successBorder,
    };
  };

  const statusConfig = getStatusConfig();

  return (
    <TouchableOpacity
      style={[
        styles.card,
        checked && { borderColor: statusConfig.border },
      ]}
      activeOpacity={0.8}
      onPress={onPress}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={styles.icon}>{system.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{system.name}</Text>
            {measurementsSummary ? (
              <Text style={styles.summaryText} numberOfLines={1}>
                {measurementsSummary}
              </Text>
            ) : null}
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusConfig.bg, borderColor: statusConfig.border },
          ]}
        >
          <Text style={[styles.statusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: colors.cardBorder,
      padding: 14,
      marginBottom: 10,
      minHeight: 64,
      justifyContent: 'center',
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
      paddingRight: 8,
    },
    icon: {
      fontSize: 24,
    },
    name: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },
    summaryText: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
      fontWeight: '500',
    },
    statusBadge: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 8,
      borderWidth: 1,
    },
    statusText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.5,
    },
  });
