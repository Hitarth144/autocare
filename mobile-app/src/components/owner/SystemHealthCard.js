import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon, { getSystemIconName } from '../ui/Icon';
import { tokens } from '../../theme/tokens';

export default function SystemHealthCard({ name, data, component, onPress }) {
  const resolvedData = data || component || {};
  const resolvedName = name || resolvedData.name || resolvedData.component || 'Unknown system';
  const inspectedResolved = Boolean(resolvedData.inspected);
  const condition = String(
    resolvedData.condition ||
    resolvedData.status ||
    (resolvedData.score >= 75 ? 'good' : resolvedData.score >= 45 ? 'warning' : 'critical')
  ).toLowerCase().replace(/[_-]+/g, '');

  let statusLabel = 'Not inspected';
  let chipBg = tokens.colors.surfaceMuted;
  let chipColor = tokens.colors.textSecondary;

  if (inspectedResolved) {
    if (condition === 'good') {
      statusLabel = 'Good';
      chipBg = tokens.colors.goodTint;
      chipColor = tokens.colors.good;
    } else if (condition === 'warning') {
      statusLabel = 'Attention';
      chipBg = tokens.colors.warningTint;
      chipColor = tokens.colors.warning;
    } else {
      statusLabel = 'Critical';
      chipBg = tokens.colors.criticalTint;
      chipColor = tokens.colors.critical;
    }
  }

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.iconTile}>
        <Icon name={getSystemIconName(resolvedName)} size={20} color={tokens.colors.textSecondary} />
      </View>
      <View style={styles.nameWrap}>
        <Text style={styles.name} numberOfLines={1}>{resolvedName}</Text>
      </View>
      <View style={[styles.chip, { backgroundColor: chipBg }]}>
        <Text style={[styles.chipText, { color: chipColor }]}>{statusLabel}</Text>
      </View>
      <Icon name="chevron-right" size={18} color={tokens.colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
    backgroundColor: tokens.colors.surface,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    gap: tokens.spacing.md,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameWrap: {
    flex: 1,
  },
  name: {
    ...tokens.typography.body,
    fontWeight: '500',
    color: tokens.colors.textPrimary,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tokens.radius.sm,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
