import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function JobStatusBadge({ status, priority }) {
  const { colors } = useTheme();
  const normStatus = (status || 'WAITING').toUpperCase();

  const getStatusConfig = () => {
    switch (normStatus) {
      case 'IN_PROGRESS':
      case 'IN PROGRESS':
        return {
          label: 'IN PROGRESS',
          bg: colors.warningSoft,
          border: colors.warningBorder,
          text: colors.warningText,
          dot: colors.warning,
        };
      case 'COMPLETED':
        return {
          label: 'COMPLETED',
          bg: colors.successSoft,
          border: colors.successBorder,
          text: colors.successText,
          dot: colors.success,
        };
      case 'WAITING':
      default:
        return {
          label: 'WAITING',
          bg: colors.primarySoft,
          border: colors.primaryBorder,
          text: colors.primaryLight,
          dot: colors.primary,
        };
    }
  };

  const getPriorityConfig = () => {
    const p = (priority || 'NORMAL').toUpperCase();
    if (p === 'URGENT' || p === 'CRITICAL') {
      return { label: 'URGENT', bg: colors.dangerSoft, text: colors.dangerText, border: colors.dangerBorder };
    }
    if (p === 'HIGH') {
      return { label: 'HIGH PRIORITY', bg: colors.warningSoft, text: colors.warningText, border: colors.warningBorder };
    }
    return null;
  };

  const statusConfig = getStatusConfig();
  const priorityConfig = getPriorityConfig();

  return (
    <View style={styles.container}>
      {priorityConfig && (
        <View style={[styles.priorityBadge, { backgroundColor: priorityConfig.bg, borderColor: priorityConfig.border }]}>
          <Text style={[styles.priorityText, { color: priorityConfig.text }]}>{priorityConfig.label}</Text>
        </View>
      )}
      <View style={[styles.badge, { backgroundColor: statusConfig.bg, borderColor: statusConfig.border }]}>
        <View style={[styles.dot, { backgroundColor: statusConfig.dot }]} />
        <Text style={[styles.text, { color: statusConfig.text }]}>{statusConfig.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  priorityBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
