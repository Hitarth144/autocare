import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../ui/Icon';
import { tokens } from '../../theme/tokens';

export default function OwnerHeader({
  userName = 'Owner',
  vehicles = [],
  currentVehicleId,
  onSelectVehicle,
  unreadCount = 0,
  onOpenNotifications,
}) {
  const insets = useSafeAreaInsets();
  const firstName = String(userName || '').trim().split(/\s+/)[0] || 'Owner';
  const greetingName = firstName.toLowerCase() === 'customer' ? 'Owner' : firstName;

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, tokens.spacing.md) + tokens.spacing.xs }]}>
      <View style={styles.topRow}>
        <View style={styles.greetingBox}>
          <Text style={styles.eyebrow}>VEHICLE CARE</Text>
          <Text style={styles.userName} numberOfLines={1}>
            Hello, {greetingName}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.bellBtn}
          onPress={onOpenNotifications}
          activeOpacity={0.7}
          accessibilityLabel="Notifications"
        >
          <Icon name="bell-outline" size={20} color={tokens.colors.textPrimary} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {vehicles.length > 1 && (
        <View style={styles.switcherWrapper}>
          <Text style={styles.switcherLabel}>SWITCH VEHICLE</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.switcherScroll}
          >
            {vehicles.map((v) => {
              const active = v.id === currentVehicleId;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.carPill, active && styles.carPillActive]}
                  onPress={() => onSelectVehicle && onSelectVehicle(v.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.pillReg, active && styles.pillRegActive]}>
                    {v.regNumber}
                  </Text>
                  <Text
                    style={[styles.pillModel, active && styles.pillModelActive]}
                    numberOfLines={1}
                  >
                    {v.manufacturer} {v.model}
                  </Text>
                  {v.hasCriticalAlert && (
                    <Icon name="alert-circle-outline" size={14} color={tokens.colors.critical} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: tokens.spacing.lg,
    paddingBottom: tokens.spacing.sm,
    backgroundColor: tokens.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  greetingBox: {
    flex: 1,
    paddingRight: tokens.spacing.md,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: tokens.colors.textSecondary,
  },
  userName: {
    ...tokens.typography.screenTitle,
    color: tokens.colors.textPrimary,
    marginTop: 2,
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.colors.background,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: tokens.colors.critical,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  switcherWrapper: {
    marginTop: tokens.spacing.md,
  },
  switcherLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: tokens.colors.textSecondary,
    marginBottom: tokens.spacing.xs,
  },
  switcherScroll: {
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  carPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    minHeight: 44,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.colors.background,
    borderWidth: 1,
    borderColor: tokens.colors.border,
  },
  carPillActive: {
    backgroundColor: tokens.colors.primaryTint,
    borderColor: tokens.colors.primary,
  },
  pillReg: {
    fontSize: 13,
    fontWeight: '600',
    color: tokens.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  pillRegActive: {
    color: tokens.colors.primary,
  },
  pillModel: {
    fontSize: 12,
    color: tokens.colors.textSecondary,
    maxWidth: 120,
  },
  pillModelActive: {
    color: tokens.colors.textPrimary,
  },
});
