import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Icon from '../ui/Icon';

export default function CriticalAlertBanner({ alerts = [] }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!alerts || alerts.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Icon name="alert-triangle" size={18} color="#FFFFFF" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={styles.badgeText}>CRITICAL SAFETY HAZARD DETECTED</Text>
          <Text style={styles.subtext}>
            Immediate workshop service required. Independent of overall score.
          </Text>
        </View>
      </View>

      <View style={styles.alertsList}>
        {alerts.map((al, idx) => (
          <View key={al.id || idx} style={styles.alertItem}>
            <Text style={styles.alertTitle}>
              {al.component ? `${al.component}: ` : ''}{al.title}
            </Text>
            {al.description && (
              <Text style={styles.alertDesc}>{al.description}</Text>
            )}
            {al.actionRequired && (
              <View style={styles.actionBox}>
                <Text style={styles.actionLabel}>Required Action:</Text>
                <Text style={styles.actionText}>{al.actionRequired}</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.dangerSoft,
      borderWidth: 1.5,
      borderColor: colors.dangerBorder,
      borderRadius: 14,
      marginHorizontal: 16,
      marginVertical: 10,
      padding: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    iconCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    icon: {
      fontSize: 16,
      color: '#ffffff',
    },
    headerTextWrap: {
      flex: 1,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: '900',
      color: colors.dangerText,
      letterSpacing: 0.6,
    },
    subtext: {
      fontSize: 11,
      color: colors.isDark ? '#fca5a5' : '#9f1239',
      marginTop: 2,
      lineHeight: 14,
    },
    alertsList: {
      marginTop: 10,
      gap: 8,
    },
    alertItem: {
      backgroundColor: colors.card,
      borderRadius: 10,
      padding: 10,
      borderLeftWidth: 3,
      borderLeftColor: colors.danger,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
    },
    alertTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    alertDesc: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 3,
      lineHeight: 15,
    },
    actionBox: {
      marginTop: 6,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    actionLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.dangerText,
      textTransform: 'uppercase',
    },
    actionText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.isDark ? '#fecaca' : '#881337',
      marginTop: 1,
    },
  });
