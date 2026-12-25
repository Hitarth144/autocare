import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeSegmentedCard } from '../../components/ThemeToggle';
import { useOwnerData } from '../../hooks/useOwnerData';

export default function GarageAccountScreen() {
  const { user, updateProfile, logout } = useAuth();
  const { vehicles, currentVehicleId, switchVehicle, vehicle: activeCar, loading, error, refresh } = useOwnerData();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Form State
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    address: user?.address || '',
  });

  const [notificationPrefs, setNotificationPrefs] = useState(
    user?.notificationPreferences || {
      criticalAlerts: true,
      serviceReminders: true,
      inspectionReports: true,
    }
  );

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        address: user.address || '',
      });
      if (user.notificationPreferences) {
        setNotificationPrefs(user.notificationPreferences);
      }
    }
  }, [user]);

  const handleSaveProfile = async () => {
    if (!profileForm.name.trim()) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile({ name: profileForm.name.trim() });
      Alert.alert('Profile Saved', 'Your full name has been updated. Email, address, and notification preferences are not stored by the current database schema.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePref = (key) => {
    setNotificationPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
      {loading ? <Text style={{ color: colors.textMuted, textAlign: 'center', padding: 10 }}>Loading vehicle data…</Text> : null}
      {error ? <TouchableOpacity onPress={refresh}><Text style={{ color: colors.danger, textAlign: 'center', padding: 10 }}>{error} · Retry</Text></TouchableOpacity> : null}

      {/* Screen Header */}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ACCOUNT & PREFERENCES</Text>
        <Text style={styles.title}>Garage & Profile Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ==================================================== */}
        {/* SECTION 1: MY REGISTERED VEHICLES (GARAGE)           */}
        {/* ==================================================== */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>My Registered Vehicles</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{vehicles.length} in garage</Text>
            </View>
          </View>
          <Text style={styles.sectionSubtitle}>
            Vehicles linked to your account ({user?.email || 'email unavailable'}).
          </Text>

          <View style={styles.vehiclesList}>
            {vehicles.map((v) => {
              const isActive = v.id === currentVehicleId;
              return (
                <View
                  key={v.id}
                  style={[styles.garageCarCard, isActive && styles.garageCarCardActive]}
                >
                  <View style={styles.garageCarHeader}>
                    <View style={styles.garagePlateBadge}>
                      <Text style={styles.garagePlateText}>{v.regNumber}</Text>
                    </View>
                    {isActive ? (
                      <View style={styles.activeIndicator}>
                        <Text style={styles.activeIndicatorText}>● ACTIVE VEHICLE</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.switchBtn}
                        onPress={() => switchVehicle(v.id)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.switchBtnText}>Switch to this car</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <Text style={styles.garageModelText}>
                    {v.manufacturer} {v.model} {v.variant ? `• ${v.variant}` : ''}
                  </Text>

                  <View style={styles.garageMetaRow}>
                    <Text style={styles.garageMetaText}>
                      ⏱ {v.odometerKm ? `${v.odometerKm.toLocaleString()} km` : 'N/A'}
                    </Text>
                    <Text style={styles.garageMetaText}>
                      Year {v.year ?? 'not recorded'}
                    </Text>
                    <Text
                      style={[
                        styles.garageHealthText,
                        v.latestHealthScore >= 80
                          ? { color: colors.success }
                          : v.latestHealthScore >= 60
                          ? { color: colors.warning }
                          : { color: colors.danger },
                      ]}
                    >
                      {v.latestHealthScore != null ? `${v.latestHealthScore}% Health` : 'Unchecked'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.infoNoticeBox}>
            <Text style={styles.infoNoticeIcon}>ℹ️</Text>
            <Text style={styles.infoNoticeText}>
              Vehicle registrations and ownership transfers are verified and managed by your workshop reception.
            </Text>
          </View>
        </View>

        {/* ==================================================== */}
        {/* DISPLAY & APP THEME SWITCHER                         */}
        {/* ==================================================== */}
        <ThemeSegmentedCard subtitle="Switch anytime between clean Light Mode (default) and Dark Mode." />

        {/* ==================================================== */}
        {/* SECTION 2: ACTIVE VEHICLE SPECIFICATIONS             */}
        {/* ==================================================== */}
        {activeCar && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Active Vehicle Specifications</Text>
            <Text style={styles.sectionSubtitle}>
              Technical identity for {activeCar.regNumber}
            </Text>

            <View style={styles.specsGrid}>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Manufacturer:</Text>
                <Text style={styles.specVal}>{activeCar.manufacturer}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Model & Trim:</Text>
                <Text style={styles.specVal}>
                  {activeCar.model} {activeCar.variant ? `(${activeCar.variant})` : ''}
                </Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Model Year:</Text>
                <Text style={styles.specVal}>{activeCar.year}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Fuel Type:</Text>
                <Text style={styles.specVal}>Not stored</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Recorded Odometer:</Text>
                <Text style={[styles.specVal, { color: '#38bdf8' }]}>
                  {activeCar.odometerKm ? `${activeCar.odometerKm.toLocaleString()} km` : 'N/A'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ==================================================== */}
        {/* SECTION 3: CUSTOMER PROFILE DETAILS                  */}
        {/* ==================================================== */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Customer Profile</Text>
          <Text style={styles.sectionSubtitle}>
            Your full name is stored in your profile. Email and address are managed by account/workshop systems and are not editable here.
          </Text>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.textInput}
              value={profileForm.name}
              onChangeText={(t) => setProfileForm((p) => ({ ...p, name: t }))}
              placeholder="Your full name"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Mobile Phone (Login Identifier)</Text>
            <View style={styles.readOnlyInput}>
              <Text style={styles.readOnlyText}>{user?.phone || 'Not recorded in profile'}</Text>
              <Text style={styles.lockedBadge}>LOCKED</Text>
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <TextInput
              style={styles.textInput}
              value={profileForm.email}
              editable={false}
              onChangeText={(t) => setProfileForm((p) => ({ ...p, email: t }))}
              placeholder="your.email@example.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Registered Address</Text>
            <TextInput
              style={[styles.textInput, { height: 64, textAlignVertical: 'top' }]}
              value={profileForm.address}
              editable={false}
              onChangeText={(t) => setProfileForm((p) => ({ ...p, address: t }))}
              placeholder="City, State, Area"
              placeholderTextColor={colors.textMuted}
              multiline
            />
          </View>
        </View>

        {/* ==================================================== */}
        {/* SECTION 4: NOTIFICATION PREFERENCES                  */}
        {/* ==================================================== */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Notification Preferences</Text>
          <Text style={styles.sectionSubtitle}>
            Notification preferences are not stored by the current database schema.
          </Text>

          <View style={styles.prefRow}>
            <View style={styles.prefTextCol}>
              <Text style={styles.prefTitle}>Critical Safety Hazards</Text>
              <Text style={styles.prefSub}>
                Immediate alerts when brake pads or safety systems breach safe limits.
              </Text>
            </View>
            <Switch
              disabled
              value={notificationPrefs.criticalAlerts}
              onValueChange={() => handleTogglePref('criticalAlerts')}
              trackColor={{ false: colors.switchTrackOff, true: colors.primary }}
              thumbColor={notificationPrefs.criticalAlerts ? '#ffffff' : colors.switchThumbOff}
            />
          </View>

          <View style={styles.prefRow}>
            <View style={styles.prefTextCol}>
              <Text style={styles.prefTitle}>Maintenance Reminders</Text>
              <Text style={styles.prefSub}>
                Timely notices when mileage intervals or service due dates approach.
              </Text>
            </View>
            <Switch
              disabled
              value={notificationPrefs.serviceReminders}
              onValueChange={() => handleTogglePref('serviceReminders')}
              trackColor={{ false: colors.switchTrackOff, true: colors.primary }}
              thumbColor={notificationPrefs.serviceReminders ? '#ffffff' : colors.switchThumbOff}
            />
          </View>

          <View style={[styles.prefRow, { borderBottomWidth: 0 }]}>
            <View style={styles.prefTextCol}>
              <Text style={styles.prefTitle}>Certified Inspection Reports</Text>
              <Text style={styles.prefSub}>
                Updates when your vehicle completes a multi-point workshop inspection.
              </Text>
            </View>
            <Switch
              disabled
              value={notificationPrefs.inspectionReports}
              onValueChange={() => handleTogglePref('inspectionReports')}
              trackColor={{ false: colors.switchTrackOff, true: colors.primary }}
              thumbColor={notificationPrefs.inspectionReports ? '#ffffff' : colors.switchThumbOff}
            />
          </View>

          <TouchableOpacity
            style={styles.saveProfileBtn}
            onPress={handleSaveProfile}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            <Text style={styles.saveProfileBtnText}>
              {isSaving ? 'Saving Changes...' : 'Save Full Name'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ==================================================== */}
        {/* SECTION 5: WORKSHOP SUPPORT & SIGN OUT               */}
        {/* ==================================================== */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Authorized Workshop Assistance</Text>
          <View style={styles.workshopBox}>
            <Text style={styles.workshopName}>AutoCare Intelligence Certified Hub</Text>
            <Text style={styles.workshopDetails}>
              Multi-Point Diagnostic Center & Periodic Maintenance Workshop
            </Text>
            <Text style={styles.workshopMeta}>
              Service Hours: Mon - Sat (8:30 AM - 7:00 PM)
            </Text>
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.8}>
            <Text style={styles.logoutBtnText}>Sign Out of My Account</Text>
          </TouchableOpacity>
        </View>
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
      paddingBottom: 8,
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    eyebrow: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.primaryLight,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
      marginTop: 2,
    },
    scroll: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      paddingBottom: 32,
      gap: 12,
    },
    sectionCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 16,
      padding: 16,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
    },
    countBadge: {
      backgroundColor: colors.primarySoft,
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    countBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.primaryLight,
    },
    sectionSubtitle: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
      marginBottom: 12,
    },
    vehiclesList: {
      gap: 10,
    },
    garageCarCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    garageCarCardActive: {
      borderColor: colors.primary,
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    garageCarHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    garagePlateBadge: {
      backgroundColor: colors.primary,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    garagePlateText: {
      fontSize: 11,
      fontWeight: '900',
      color: '#ffffff',
      letterSpacing: 0.6,
    },
    activeIndicator: {
      backgroundColor: colors.successSoft,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    activeIndicatorText: {
      fontSize: 9,
      fontWeight: '900',
      color: colors.successText,
      letterSpacing: 0.5,
    },
    switchBtn: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
    },
    switchBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primaryLight,
    },
    garageModelText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 4,
    },
    garageMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    garageMetaText: {
      fontSize: 11,
      color: colors.textMuted,
    },
    garageHealthText: {
      fontSize: 11,
      fontWeight: '800',
    },
    infoNoticeBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 12,
      padding: 10,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 8,
    },
    infoNoticeIcon: {
      fontSize: 14,
    },
    infoNoticeText: {
      fontSize: 10,
      color: colors.textMuted,
      flex: 1,
      lineHeight: 14,
    },
    specsGrid: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      gap: 8,
    },
    specRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    specKey: {
      fontSize: 11,
      color: colors.textMuted,
    },
    specVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    formGroup: {
      marginBottom: 10,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginBottom: 4,
    },
    textInput: {
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 12,
    },
    readOnlyInput: {
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    readOnlyText: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
    },
    lockedBadge: {
      fontSize: 9,
      fontWeight: '900',
      color: colors.textSubtle,
      letterSpacing: 0.8,
    },
    prefRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
      gap: 12,
    },
    prefTextCol: {
      flex: 1,
    },
    prefTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    prefSub: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 2,
      lineHeight: 14,
    },
    saveProfileBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 14,
    },
    saveProfileBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.onPrimary,
    },
    workshopBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      marginBottom: 14,
    },
    workshopName: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
    },
    workshopDetails: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
    },
    workshopMeta: {
      fontSize: 10,
      color: colors.primaryLight,
      marginTop: 6,
    },
    logoutBtn: {
      backgroundColor: colors.dangerSoft,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoutBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.dangerText,
    },
  });
