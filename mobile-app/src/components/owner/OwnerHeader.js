import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

export default function OwnerHeader({
  userName = 'Customer',
  vehicles = [],
  currentVehicleId,
  onSelectVehicle,
  unreadCount = 0,
  onOpenNotifications,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      {/* Top Greeting & Notification Bell */}
      <View style={styles.topRow}>
        <View style={styles.greetingBox}>
          <Text style={styles.eyebrow}>VEHICLE CARE</Text>
          <Text style={styles.userName} numberOfLines={1}>
            Hello, {userName}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.bellBtn}
          onPress={onOpenNotifications}
          activeOpacity={0.7}
          accessibilityLabel="Notifications"
        >
          <Text style={styles.bellIcon}>🔔</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Multi-Vehicle Selector (Rendered ONLY if owner has multiple cars) */}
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
                  {v.hasCriticalAlert && <Text style={styles.alertDot}>⚠️</Text>}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 8,
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    greetingBox: {
      flex: 1,
      paddingRight: 12,
    },
    eyebrow: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.primaryLight,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    userName: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.text,
      marginTop: 2,
    },
    bellBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    bellIcon: {
      fontSize: 18,
    },
    badge: {
      position: 'absolute',
      top: -2,
      right: -2,
      backgroundColor: colors.danger,
      borderRadius: 10,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.navBg,
    },
    badgeText: {
      color: '#ffffff',
      fontSize: 10,
      fontWeight: '800',
    },
    switcherWrapper: {
      marginTop: 10,
    },
    switcherLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.8,
      marginBottom: 6,
    },
    switcherScroll: {
      gap: 8,
      paddingBottom: 4,
    },
    carPill: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 10,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    carPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    pillReg: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.textSecondary,
    },
    pillRegActive: {
      color: '#ffffff',
    },
    pillModel: {
      fontSize: 11,
      fontWeight: '500',
      color: colors.textMuted,
      maxWidth: 120,
    },
    pillModelActive: {
      color: '#e0f2fe',
      fontWeight: '600',
    },
    alertDot: {
      fontSize: 10,
    },
  });
