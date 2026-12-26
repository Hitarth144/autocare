import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '../../theme/tokens';

const STAGES = [
  { key: 'registered', label: 'Registered' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'ready', label: 'Ready' },
  { key: 'delivered', label: 'Delivered' },
];

export default function StatusTimeline({ currentStatus = 'registered' }) {
  const currentIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === String(currentStatus).toLowerCase()),
  );

  return (
    <View style={styles.container}>
      {STAGES.map((stage, idx) => {
        const done = idx <= currentIdx;
        const isLast = idx === STAGES.length - 1;
        return (
          <View key={stage.key} style={styles.step}>
            <View style={styles.trackRow}>
              <View
                style={[
                  styles.dot,
                  done ? styles.dotActive : styles.dotInactive,
                ]}
              />
              {!isLast && (
                <View
                  style={[
                    styles.line,
                    idx < currentIdx ? styles.lineActive : styles.lineInactive,
                  ]}
                />
              )}
            </View>
            <Text style={[styles.label, done && styles.labelActive]} numberOfLines={1}>
              {stage.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: tokens.spacing.sm,
  },
  step: {
    flex: 1,
    alignItems: 'center',
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
    marginBottom: tokens.spacing.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotActive: {
    backgroundColor: tokens.colors.primary,
  },
  dotInactive: {
    backgroundColor: tokens.colors.border,
  },
  line: {
    position: 'absolute',
    left: '55%',
    right: '-45%',
    height: 2,
  },
  lineActive: {
    backgroundColor: tokens.colors.primary,
  },
  lineInactive: {
    backgroundColor: tokens.colors.border,
  },
  label: {
    fontSize: 10,
    color: tokens.colors.textMuted,
    textAlign: 'center',
  },
  labelActive: {
    color: tokens.colors.textPrimary,
    fontWeight: '600',
  },
});
