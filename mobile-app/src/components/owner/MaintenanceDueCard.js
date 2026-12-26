import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Icon from '../ui/Icon';

export default function MaintenanceDueCard({ maintenanceDue }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!maintenanceDue) return null;

  const {
    serviceType = 'Scheduled Maintenance Service',
    dueDate,
    dueOdometerKm,
    isOverdue = false,
    daysRemaining,
    kmRemaining,
  } = maintenanceDue;

  const cardBorderColor = isOverdue ? colors.dangerBorder : colors.cardBorder;
  const badgeBg = isOverdue ? colors.dangerSoft : colors.warningSoft;
  const badgeText = isOverdue ? colors.dangerText : colors.warningText;

  return (
    <View style={[styles.card, { borderColor: cardBorderColor }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <View style={[styles.statusBadge, { backgroundColor: badgeBg, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
            <Icon name={isOverdue ? 'alert-circle' : 'clock'} size={12} color={badgeText} />
            <Text style={[styles.statusBadgeText, { color: badgeText }]}>
              {isOverdue ? 'MAINTENANCE OVERDUE' : 'UPCOMING SERVICE'}
            </Text>
          </View>
          <Text style={styles.serviceType} numberOfLines={1}>
            {serviceType}
          </Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        {daysRemaining !== null && daysRemaining !== undefined && (
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Time Remaining</Text>
            <Text
              style={[
                styles.metricVal,
                isOverdue && { color: colors.dangerText },
              ]}
            >
              {daysRemaining < 0
                ? `${Math.abs(daysRemaining)} days ago`
                : `${daysRemaining} days left`}
            </Text>
            {dueDate && (
              <Text style={styles.metricSub}>
                By {new Date(dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </Text>
            )}
          </View>
        )}

        {dueOdometerKm && (
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Distance Remaining</Text>
            <Text
              style={[
                styles.metricVal,
                isOverdue && { color: colors.dangerText },
              ]}
            >
              {kmRemaining !== null && kmRemaining !== undefined
                ? kmRemaining <= 0
                  ? `${Math.abs(kmRemaining).toLocaleString()} km overdue`
                  : `${kmRemaining.toLocaleString()} km left`
                : 'Scheduled'}
            </Text>
            <Text style={styles.metricSub}>
              At {dueOdometerKm.toLocaleString()} km
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderRadius: 14,
      marginHorizontal: 16,
      marginVertical: 6,
      padding: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleCol: {
      flex: 1,
    },
    statusBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      marginBottom: 4,
    },
    statusBadgeText: {
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.6,
    },
    serviceType: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
    },
    metricsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      gap: 12,
    },
    metricItem: {
      flex: 1,
    },
    metricLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    metricVal: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
      marginTop: 2,
    },
    metricSub: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 1,
    },
  });
