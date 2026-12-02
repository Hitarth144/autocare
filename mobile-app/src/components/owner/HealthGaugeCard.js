import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

export default function HealthGaugeCard({
  healthScore,
  healthState = 'HEALTHY',
  healthLabel = 'Healthy Condition',
  healthSub,
  coverage = 100,
  lastInspectedDate,
  onViewReport,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const isHealthy = healthState === 'HEALTHY';
  const isAttention = healthState === 'NEEDS_ATTENTION';
  const isHazard = healthState === 'CRITICAL_HAZARD';

  const badgeColor = isHealthy
    ? colors.success
    : isAttention
    ? colors.warning
    : isHazard
    ? colors.danger
    : colors.primary;

  const badgeBg = isHealthy
    ? colors.successSoft
    : isAttention
    ? colors.warningSoft
    : isHazard
    ? colors.dangerSoft
    : colors.primarySoft;

  const formattedDate = lastInspectedDate
    ? new Date(lastInspectedDate).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'No inspection recorded';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        {/* Score Circle */}
        <View style={[styles.gaugeCircle, { borderColor: badgeColor }]}>
          <Text style={[styles.scoreNumber, { color: badgeColor }]}>
            {healthScore != null ? `${healthScore}%` : 'N/A'}
          </Text>
          <Text style={styles.gaugeSub}>HEALTH</Text>
        </View>

        {/* Narrative & Badges */}
        <View style={styles.infoCol}>
          <View style={[styles.statusTag, { backgroundColor: badgeBg, borderColor: badgeColor }]}>
            <Text style={[styles.statusTagText, { color: badgeColor }]}>
              {healthState.replace('_', ' ')}
            </Text>
          </View>
          <Text style={styles.healthLabel}>{healthLabel}</Text>
          {healthSub ? (
            <Text style={styles.healthSub} numberOfLines={2}>
              {healthSub}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Meta Bar: Date & Coverage */}
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Last Verified</Text>
          <Text style={styles.metaVal}>{formattedDate}</Text>
        </View>
        <View style={styles.metaDivider} />
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>System Coverage</Text>
          <Text style={styles.metaVal}>{coverage}% (8 Systems)</Text>
        </View>
      </View>

      {/* Action to view full report */}
      {onViewReport && (
        <TouchableOpacity
          style={styles.reportAction}
          onPress={onViewReport}
          activeOpacity={0.7}
        >
          <Text style={styles.reportActionText}>View Certified Inspection Certificate ›</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 16,
      marginHorizontal: 16,
      marginVertical: 6,
      padding: 16,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    gaugeCircle: {
      width: 82,
      height: 82,
      borderRadius: 41,
      borderWidth: 4,
      backgroundColor: colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: colors.isDark ? 0.3 : 0.08,
      shadowRadius: 6,
      elevation: 3,
    },
    scoreNumber: {
      fontSize: 22,
      fontWeight: '900',
    },
    gaugeSub: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.6,
      marginTop: -2,
    },
    infoCol: {
      flex: 1,
    },
    statusTag: {
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      borderWidth: 1,
      marginBottom: 4,
    },
    statusTagText: {
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    healthLabel: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 2,
    },
    healthSub: {
      fontSize: 11,
      color: colors.textMuted,
      lineHeight: 15,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    metaItem: {
      flex: 1,
    },
    metaLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    metaVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: 2,
    },
    metaDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.cardBorder,
      marginHorizontal: 12,
    },
    reportAction: {
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      alignItems: 'center',
    },
    reportActionText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primaryLight,
    },
  });
