import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeSegmentedCard } from '../../components/ThemeToggle';
import { useMechanicData } from '../../hooks/useMechanicData';

export default function MechanicProfileScreen() {
  const { user, logout } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const mechanicId = user?.id?.slice(0, 8) || '';
  const { inspections, loading, error } = useMechanicData();
  const completedJobs = inspections.filter((row) => row.status === 'approved').length;
  const inProgressJobs = inspections.filter((row) => row.status === 'draft').length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
      <View style={styles.header}>
        <Text style={styles.title}>Technician Profile</Text>
        <Text style={styles.subtitle}>Workshop credentials and display settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>🔧</Text>
          </View>
          <Text style={styles.name}>{user?.name || 'Technician'}</Text>
          <Text style={styles.specialization}>{user?.email || 'Mechanic account'}</Text>

          <View style={styles.idPill}>
            <Text style={styles.idLabel}>ACCOUNT ID</Text>
            <Text style={styles.idValue}>#{mechanicId}</Text>
          </View>
        </View>

        {/* Display & App Theme Switcher */}
        <ThemeSegmentedCard subtitle="Light Mode improves readability in bright garage bays; Dark Mode suits low-light work." />

        {/* Workload Statistics */}
        <View style={styles.card}>
          <Text style={styles.cardSection}>INSPECTION RECORDS</Text>
          {loading ? <Text style={styles.statLabel}>Loading inspection records…</Text> : null}
          {error ? <Text style={styles.statLabel}>{error}</Text> : null}
          <View style={styles.statsGrid}>
            <View style={styles.statCol}>
              <Text style={styles.statNum}>{loading || error ? '—' : inspections.length}</Text>
              <Text style={styles.statLabel}>Total Inspections</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.warningText }]}>{loading || error ? '—' : inProgressJobs}</Text>
              <Text style={styles.statLabel}>In Progress</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.successText }]}>{loading || error ? '—' : completedJobs}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
        </View>

        {/* Workshop Environment Info */}
        <View style={styles.card}>
          <Text style={styles.cardSection}>WORKSHOP ENVIRONMENT</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Facility Hub:</Text>
            <Text style={styles.infoVal}>AutoCare Diagnostic Center #01</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Location:</Text>
            <Text style={styles.infoVal}>Ahmedabad, Gujarat</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Diagnostic Engine:</Text>
            <Text style={styles.infoVal}>Deterministic v1.0.2</Text>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoKey}>Client Build:</Text>
            <Text style={styles.infoVal}>v2.0 (Admin Workflow)</Text>
          </View>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.8}
          onPress={logout}
        >
          <Text style={styles.logoutText}>Sign Out from Workshop</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    title: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: -0.3,
    },
    subtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    scroll: {
      padding: 16,
      paddingBottom: 90,
    },
    profileCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 20,
      alignItems: 'center',
      marginBottom: 16,
    },
    avatarCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.primarySoft,
      borderWidth: 2,
      borderColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    avatarText: {
      fontSize: 28,
    },
    name: {
      fontSize: 18,
      fontWeight: '900',
      color: colors.text,
    },
    specialization: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 3,
      textAlign: 'center',
    },
    idPill: {
      marginTop: 14,
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    idLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.5,
    },
    idValue: {
      fontSize: 14,
      fontWeight: '900',
      color: colors.primaryLight,
      fontFamily: 'monospace',
      marginTop: 2,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 16,
      marginBottom: 16,
    },
    cardSection: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.5,
      marginBottom: 12,
    },
    statsGrid: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    statCol: {
      alignItems: 'center',
      flex: 1,
    },
    statNum: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      fontFamily: 'monospace',
    },
    statLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
      marginTop: 3,
    },
    statDivider: {
      width: 1,
      height: 26,
      backgroundColor: colors.cardBorder,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    infoKey: {
      fontSize: 12,
      color: colors.textMuted,
    },
    infoVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    logoutBtn: {
      minHeight: 52,
      backgroundColor: colors.dangerSoft,
      borderWidth: 1.5,
      borderColor: colors.dangerBorder,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 8,
    },
    logoutText: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.dangerText,
      letterSpacing: 0.3,
    },
  });
