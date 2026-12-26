import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import JobStatusBadge from './JobStatusBadge';
import Icon from './ui/Icon';
import { useTheme } from '../context/ThemeContext';

export default function JobCard({ job, onStartJob, onViewDetails }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const normStatus = (job.jobStatus || 'WAITING').toUpperCase();

  const getButtonConfig = () => {
    switch (normStatus) {
      case 'IN_PROGRESS':
      case 'IN PROGRESS':
        return {
          label: 'Continue Job →',
          bg: colors.warning,
          textColor: colors.isDark ? '#090d16' : '#ffffff',
        };
      case 'COMPLETED':
        return {
          label: 'View Job Summary',
          bg: colors.surfaceAlt,
          textColor: colors.textSecondary,
          border: colors.border,
        };
      case 'WAITING':
      default:
        return {
          label: 'Start Job →',
          bg: colors.success,
          textColor: colors.isDark ? '#090d16' : '#ffffff',
        };
    }
  };

  const btnConfig = getButtonConfig();

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.88}
      onPress={() => onViewDetails(job)}
    >
      {/* Top Row: Reg Plate & Status Badges */}
      <View style={styles.topRow}>
        <View style={styles.regBadge}>
          <Text style={styles.regText}>{job.regNumber}</Text>
        </View>
        <JobStatusBadge status={job.jobStatus} priority={job.priority} />
      </View>

      {/* Vehicle Make, Model, Variant */}
      <View style={styles.carRow}>
        <Text style={styles.carTitle}>
          {job.manufacturer} {job.model}
        </Text>
        <Text style={styles.carSub}>
          {job.variant ? `${job.variant} · ` : ''}{job.fuelType || 'Fuel not recorded'}{job.year ? ` · ${job.year}` : ''}
        </Text>
      </View>

      {/* Customer Info & Odometer */}
      <View style={styles.metaRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="user" size={13} color={colors.textSecondary} />
          <Text style={styles.metaText}>
            Owner: <Text style={styles.metaBold}>{job.ownerName || 'Customer'}</Text>
          </Text>
        </View>
        {job.odometerKm ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="activity" size={13} color={colors.textSecondary} />
            <Text style={styles.metaText}>
              <Text style={styles.metaBold}>{job.odometerKm.toLocaleString()} km</Text>
            </Text>
          </View>
        ) : null}
      </View>

      {/* Admin Assigned Work / Customer Complaint */}
      <View style={styles.workBox}>
        <Text style={styles.workLabel}>ASSIGNED WORK / COMPLAINT</Text>
        <Text style={styles.workText} numberOfLines={2}>
          "{job.workDescription || 'Multi-point inspection and health diagnosis'}"
        </Text>
      </View>

      {/* Footer: Date & Primary Action Button */}
      <View style={styles.footerRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="calendar" size={13} color={colors.textSecondary} />
          <Text style={styles.dateText}>
            {job.assignedDate ? `Assigned: ${job.assignedDate}` : 'Assigned Today'}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            { backgroundColor: btnConfig.bg },
            btnConfig.border ? { borderWidth: 1, borderColor: btnConfig.border } : null,
          ]}
          activeOpacity={0.8}
          onPress={() => onStartJob(job)}
        >
          <Text style={[styles.actionBtnText, { color: btnConfig.textColor }]}>
            {btnConfig.label}
          </Text>
        </TouchableOpacity>
      </View>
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
      marginBottom: 14,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: colors.isDark ? 0.25 : 0.06,
      shadowRadius: 8,
      elevation: 3,
    },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
      flexWrap: 'wrap',
      gap: 6,
    },
    regBadge: {
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    regText: {
      fontFamily: 'monospace',
      fontWeight: '900',
      fontSize: 14,
      color: colors.text,
      letterSpacing: 0.5,
    },
    carRow: {
      marginBottom: 8,
    },
    carTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.2,
    },
    carSub: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
      fontWeight: '500',
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    metaText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    metaBold: {
      color: colors.textSecondary,
      fontWeight: '600',
    },
    workBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      borderLeftWidth: 3,
      borderLeftColor: colors.warning,
      padding: 10,
      marginBottom: 14,
    },
    workLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.warningText,
      letterSpacing: 0.5,
      marginBottom: 3,
    },
    workText: {
      fontSize: 12,
      color: colors.textSecondary,
      lineHeight: 17,
      fontStyle: 'italic',
    },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    dateText: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '500',
    },
    actionBtn: {
      minHeight: 48,
      paddingHorizontal: 18,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    actionBtnText: {
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.3,
    },
  });
