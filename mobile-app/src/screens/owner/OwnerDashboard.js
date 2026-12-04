import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Switch,
  Alert,
  Share,
  Platform,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';
import { theme } from '../../theme';
import { AlertCard, AppIcon, Button, EmptyState, Header, IconButton } from '../../components/ui';

const COMPONENT_ICONS = {
  Engine: 'engine',
  Battery: 'car-battery',
  Brakes: 'car-brake-alert',
  Tyres: 'tire',
  Suspension: 'car-shock-absorber',
  Transmission: 'car-shift-pattern',
  'Cooling System': 'coolant-temperature',
  'Electrical System': 'lightning-bolt',
};

export default function OwnerDashboard({ navigation }) {
  const { user, selectedVehicleId, switchVehicle, updateProfile, logout } = useAuth();
  const [, setRefreshKey] = useState(0);

  // Modals
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Profile Form State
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

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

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

  const vehicles = user?.phone ? dataStore.getOwnerVehicles(user.phone) : [];
  const currentVehicleId = selectedVehicleId || (vehicles[0]?.id ?? null);
  const dashboard = currentVehicleId ? dataStore.getOwnerVehicleDashboard(currentVehicleId) : null;
  const car = dashboard?.vehicle || null;

  const handleSaveProfile = async () => {
    try {
      if (!profileForm.name.trim()) {
        Alert.alert('Required', 'Please enter your name.');
        return;
      }
      await updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        address: profileForm.address.trim(),
        notificationPreferences: notificationPrefs,
      });
      setShowProfileModal(false);
      Alert.alert('Saved', 'Your profile details and preferences have been updated.');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleShareReport = async () => {
    if (!dashboard?.latestInspection) return;
    const insp = dashboard.latestInspection;
    const msg = `AutoCare Inspection Summary for ${car.regNumber} (${car.manufacturer} ${car.model}):\nOverall Health Score: ${insp.overallHealth != null ? `${insp.overallHealth}/100` : 'Coverage Incomplete'}\nCoverage: ${insp.coverage}% (8 Systems)\nDate: ${new Date(insp.date).toLocaleDateString('en-IN')}\nStatus: Verified by Workshop Mechanic ${insp.mechanicName}`;

    try {
      if (Platform.OS === 'web') {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(msg);
          Alert.alert('Copied', 'Inspection summary report copied to clipboard.');
        } else {
          Alert.alert('Inspection Report', msg);
        }
      } else {
        await Share.share({ message: msg });
      }
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  const confirmLogout = () => Alert.alert('Sign out?', 'Are you sure you want to sign out of your account?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign Out', style: 'destructive', onPress: logout },
  ]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Top Header */}
        <Header
          eyebrow="MY GARAGE"
          title={user?.name || 'Customer'}
          subtitle="Your vehicle health, at a glance"
          right={<Button title="Profile" variant="secondary" icon="account-outline" onPress={() => setShowProfileModal(true)} />}
        />

        {/* Vehicle Switcher Bar (Handles multiple customer vehicles) */}
        {vehicles.length > 0 && (
          <View style={styles.selectorContainer}>
            <View style={styles.selectorHeader}>
              <Text style={styles.sectionLabel}>Your Vehicles ({vehicles.length})</Text>
              <Text style={styles.selectedIndicator}>
                Active: <Text style={{ color: colors.primaryLight, fontWeight: '800' }}>{car?.regNumber}</Text>
              </Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.selectorScroll}>
              {vehicles.map((v) => {
                const isActive = v.id === currentVehicleId;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.carPill, isActive && styles.carPillActive]}
                    onPress={() => switchVehicle(v.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.pillTop}>
                      <Text style={[styles.carPillReg, isActive && styles.carPillRegActive]}>
                        {v.regNumber}
                      </Text>
                      {v.hasCriticalAlert && (
                        <AppIcon name="alert-circle-outline" size={14} color={colors.danger} />
                      )}
                    </View>
                    <Text
                      style={[styles.carPillModel, isActive && styles.carPillModelActive]}
                      numberOfLines={1}
                    >
                      {v.manufacturer} {v.model}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {car && dashboard ? (
          <>
            {/* Vehicle Identity Card */}
            <View style={styles.vehicleCard}>
              <View style={styles.vehicleHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.regBadge}>
                    <Text style={styles.regBadgeText}>{car.regNumber}</Text>
                  </View>
                  <Text style={styles.vehicleModel}>
                    {car.manufacturer} {car.model} {car.variant ? `• ${car.variant}` : ''}
                  </Text>
                  <Text style={styles.vehicleYear}>
                    Model Year {car.year} • {car.fuelType}
                  </Text>
                </View>

                <View style={styles.fuelBadge}>
                  <Text style={styles.fuelText}>{car.fuelType}</Text>
                </View>
              </View>

              <View style={styles.vehicleStatsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Current Odometer</Text>
                  <Text style={styles.statValue}>
                    {car.odometerKm ? `${car.odometerKm.toLocaleString()} km` : 'N/A'}
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Last Inspected</Text>
                  <Text style={styles.statValue}>
                    {dashboard.latestInspection
                      ? new Date(dashboard.latestInspection.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : 'None'}
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Coverage</Text>
                  <Text style={styles.statValue}>
                    {dashboard.latestInspection ? `${dashboard.latestInspection.coverage}%` : '0%'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Critical Safety Hazard Warning Banner */}
            {dashboard.criticalAlerts.map((al, idx) => (
              <AlertCard
                key={`${al.component}-${idx}`}
                title={`Safety alert · ${al.component}`}
                description={`${al.title}${al.description ? ` — ${al.description}` : ''}`}
                action={`Required action: ${al.actionRequired}`}
              />
            ))}

            {/* Overall Health Score Card */}
            <View style={styles.healthCard}>
              <View style={styles.healthGaugeRow}>
                <View
                  style={[
                    styles.gaugeCircle,
                    dashboard.healthState === 'HEALTHY'
                      ? styles.gaugeCircleGood
                      : dashboard.healthState === 'NEEDS_ATTENTION'
                      ? styles.gaugeCircleFair
                      : styles.gaugeCircleCrit,
                  ]}
                >
                  <Text style={styles.healthPercentage}>
                    {dashboard.latestInspection?.overallHealth != null
                      ? `${dashboard.latestInspection.overallHealth}%`
                      : 'N/A'}
                  </Text>
                  <Text style={styles.healthGrade}>
                    {dashboard.healthState === 'HEALTHY'
                      ? 'HEALTHY'
                      : dashboard.healthState === 'NEEDS_ATTENTION'
                      ? 'ATTENTION'
                      : dashboard.healthState === 'CRITICAL_HAZARD'
                      ? 'HAZARD'
                      : dashboard.healthState === 'INCOMPLETE'
                      ? 'PARTIAL'
                      : 'UNTESTED'}
                  </Text>
                </View>

                <View style={styles.gaugeInfo}>
                  <Text style={styles.gaugeTitle}>{dashboard.healthLabel}</Text>
                  <Text style={styles.gaugeDesc}>{dashboard.healthSub}</Text>
                  <Text style={styles.disclaimerText}>
                    * Empirically evaluated from latest physical measurements. Not a manufacturer guarantee of roadworthiness.
                  </Text>
                </View>
              </View>

              {dashboard.latestInspection && (
                <TouchableOpacity
                  style={styles.viewFullReportBtn}
                  onPress={() => setShowReportModal(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.viewFullReportText}>View Complete Certified Inspection Report ›</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Upcoming Maintenance Due Status Card */}
            {dashboard.maintenanceDue && (
              <View
                style={[
                  styles.maintenanceCard,
                  dashboard.maintenanceDue.isOverdue && styles.maintenanceCardOverdue,
                ]}
              >
                <View style={styles.maintHeaderRow}>
                  <AppIcon name={dashboard.maintenanceDue.isOverdue ? 'alert' : 'clock-outline'} size={22} color={dashboard.maintenanceDue.isOverdue ? theme.colors.danger : theme.colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.maintTitle,
                        dashboard.maintenanceDue.isOverdue && { color: colors.danger },
                      ]}
                    >
                      {dashboard.maintenanceDue.isOverdue
                        ? 'Maintenance Overdue'
                        : 'Upcoming Maintenance Service'}
                    </Text>
                    <Text style={styles.maintServiceType}>
                      {dashboard.maintenanceDue.serviceType}
                    </Text>
                  </View>
                </View>

                <View style={styles.maintDetailsRow}>
                  {dashboard.maintenanceDue.dueDate && (
                    <Text style={styles.maintSub}>
                      Target Date:{' '}
                      <Text style={styles.whiteBold}>
                        {new Date(dashboard.maintenanceDue.dueDate).toLocaleDateString('en-IN')}
                      </Text>{' '}
                      ({dashboard.maintenanceDue.daysRemaining < 0
                        ? `${Math.abs(dashboard.maintenanceDue.daysRemaining)} days ago`
                        : `${dashboard.maintenanceDue.daysRemaining} days left`})
                    </Text>
                  )}
                  {dashboard.maintenanceDue.dueOdometerKm && (
                    <Text style={styles.maintSub}>
                      Target Odo:{' '}
                      <Text style={styles.whiteBold}>
                        {dashboard.maintenanceDue.dueOdometerKm.toLocaleString()} km
                      </Text>
                    </Text>
                  )}
                </View>
              </View>
            )}

            {/* Component Health Breakdown Header */}
            <View style={styles.componentsHeader}>
              <View>
                <Text style={styles.sectionTitle}>System Health Analysis</Text>
                <Text style={styles.sectionSubtitle}>
                  All 8 Subsystems (Tap any component for inspection findings)
                </Text>
              </View>
              <View style={styles.coverageBadge}>
                <Text style={styles.coverageBadgeText}>
                  {dashboard.componentsAnalysis.filter((c) => c.inspected).length}/8 Inspected
                </Text>
              </View>
            </View>

            {/* Component Cards Grid */}
            <View style={styles.componentsGrid}>
              {dashboard.componentsAnalysis.map((comp, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.compCard,
                    comp.status === 'CRITICAL' && styles.compCardCritical,
                    comp.status === 'WARNING' && styles.compCardWarning,
                    comp.status === 'NOT_INSPECTED' && styles.compCardNotInspected,
                  ]}
                  onPress={() => setSelectedComponent(comp)}
                  activeOpacity={0.8}
                >
                  <View style={styles.compCardTop}>
                    <View style={styles.compNameRow}>
                      <AppIcon name={COMPONENT_ICONS[comp.name] || 'wrench-outline'} size={19} color={theme.colors.primary} style={styles.compIcon} />
                      <Text style={styles.compName}>{comp.name}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusTag,
                        comp.status === 'GOOD' && styles.statusTagGood,
                        comp.status === 'WARNING' && styles.statusTagWarning,
                        comp.status === 'CRITICAL' && styles.statusTagCritical,
                        comp.status === 'NOT_INSPECTED' && styles.statusTagUninspected,
                      ]}
                    >
                      <Text style={styles.statusTagText}>
                        {comp.score !== null ? `${comp.score}%` : 'Not Inspected'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.compExplanation} numberOfLines={2}>
                    {comp.explanation}
                  </Text>

                  <View style={styles.compTapRow}>
                    <Text style={styles.compTapText}>Inspect measurements ›</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : (
          <EmptyState
            icon="car-off"
            title="No vehicle linked yet"
            description={`Ask your workshop to link a vehicle to mobile ${user?.phone || 'not available'}. You can explore maintenance tips in the meantime.`}
            action="View maintenance tips"
            onAction={() => navigation.navigate('Recs')}
            style={styles.customerEmpty}
          />
        )}
      </ScrollView>

      {/* MODAL 1: COMPONENT INSPECTION DETAIL */}
      {selectedComponent && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <AppIcon name={COMPONENT_ICONS[selectedComponent.name] || 'wrench-outline'} size={24} color={theme.colors.primary} />
                  <View>
                    <Text style={styles.modalTitle}>{selectedComponent.name} System</Text>
                    <Text style={styles.modalSub}>
                      Status: {selectedComponent.status} {selectedComponent.score != null ? `(${selectedComponent.score}%)` : ''}
                    </Text>
                  </View>
                </View>
                <IconButton name="close" accessibilityLabel="Close details" onPress={() => setSelectedComponent(null)} />
              </View>

              <ScrollView style={{ marginTop: 12, maxHeight: 350 }}>
                <Text style={styles.modalSectionLabel}>Technician Assessment</Text>
                <View style={styles.explanationBox}>
                  <Text style={styles.explanationText}>{selectedComponent.explanation}</Text>
                </View>

                {selectedComponent.readings ? (
                  <>
                    <Text style={[styles.modalSectionLabel, { marginTop: 14 }]}>
                      Recorded Physical Measurements
                    </Text>
                    <View style={styles.readingsBox}>
                      {Object.entries(selectedComponent.readings).map(([k, v], idx) => (
                        <View key={idx} style={styles.readingRow}>
                          <Text style={styles.readingKey}>{k.replace(/([A-Z])/g, ' $1')}:</Text>
                          <Text style={styles.readingVal}>{String(v)}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <View style={styles.uninspectedNotice}>
                    <Text style={styles.uninspectedNoticeText}>
                      This component was not tested during the physical inspection session. It is explicitly labeled uninspected and not assumed healthy.
                    </Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedComponent(null)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* MODAL 2: COMPLETE CERTIFIED INSPECTION REPORT */}
      {showReportModal && dashboard?.latestInspection && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '90%' }]}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Certified Inspection Report</Text>
                  <Text style={styles.modalSub}>
                    Session #{dashboard.latestInspection.id} • Rule {dashboard.latestInspection.ruleVersion}
                  </Text>
                </View>
                <IconButton name="close" accessibilityLabel="Close report" onPress={() => setShowReportModal(false)} />
              </View>

              <ScrollView style={{ marginTop: 10 }}>
                {/* Vehicle & Inspector Summary */}
                <View style={styles.reportSummaryBox}>
                  <View style={styles.reportSummaryRow}>
                    <Text style={styles.reportSummaryLabel}>Vehicle:</Text>
                    <Text style={styles.reportSummaryVal}>
                      {car.regNumber} ({car.manufacturer} {car.model})
                    </Text>
                  </View>
                  <View style={styles.reportSummaryRow}>
                    <Text style={styles.reportSummaryLabel}>Inspector:</Text>
                    <Text style={styles.reportSummaryVal}>
                      {dashboard.latestInspection.mechanicName} (#{dashboard.latestInspection.mechanicId})
                    </Text>
                  </View>
                  <View style={styles.reportSummaryRow}>
                    <Text style={styles.reportSummaryLabel}>Odometer:</Text>
                    <Text style={styles.reportSummaryVal}>
                      {dashboard.latestInspection.odometerKm?.toLocaleString()} km
                    </Text>
                  </View>
                  <View style={styles.reportSummaryRow}>
                    <Text style={styles.reportSummaryLabel}>Health Score:</Text>
                    <Text
                      style={[
                        styles.reportSummaryVal,
                        {
                          color:
                            dashboard.latestInspection.overallHealth >= 80
                              ? colors.success
                              : colors.warning,
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {dashboard.latestInspection.overallHealth != null
                        ? `${dashboard.latestInspection.overallHealth}/100`
                        : 'Incomplete'}
                    </Text>
                  </View>
                  <View style={styles.reportSummaryRow}>
                    <Text style={styles.reportSummaryLabel}>Coverage:</Text>
                    <Text style={styles.reportSummaryVal}>{dashboard.latestInspection.coverage}% (8 Systems)</Text>
                  </View>
                </View>

                {/* Mechanic Observation Notes */}
                {dashboard.latestInspection.notes ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.modalSectionLabel}>Inspector Observations:</Text>
                    <Text style={styles.observationBox}>"{dashboard.latestInspection.notes}"</Text>
                  </View>
                ) : null}

                {/* 8 Components Table */}
                <Text style={[styles.modalSectionLabel, { marginTop: 14, marginBottom: 8 }]}>
                  System Condition Breakdown
                </Text>
                {dashboard.latestInspection.components?.map((c, i) => (
                  <View key={i} style={styles.reportCompRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reportCompName}>{c.name}</Text>
                      {c.readings ? (
                        <Text style={styles.reportCompSub} numberOfLines={1}>
                          {JSON.stringify(c.readings).replace(/["{}]/g, ' ')}
                        </Text>
                      ) : (
                        <Text style={styles.reportCompSub}>Not Tested</Text>
                      )}
                    </View>
                    <Text
                      style={{
                        fontWeight: '700',
                        fontSize: 12,
                        color:
                          c.status === 'GOOD'
                            ? colors.success
                            : c.status === 'WARNING'
                            ? colors.warning
                            : c.status === 'CRITICAL'
                            ? colors.danger
                            : colors.textMuted,
                      }}
                    >
                      {c.status} {c.score != null ? `(${c.score}%)` : ''}
                    </Text>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.modalBtnRow}>
                <Button title="Share summary" variant="secondary" icon="share-variant-outline" onPress={handleShareReport} style={styles.shareBtn} />
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setShowReportModal(false)}
                >
                  <Text style={styles.modalCloseBtnText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* MODAL 3: CUSTOMER PROFILE & SETTINGS */}
      <Modal visible={showProfileModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Customer Account & Settings</Text>
              <IconButton name="close" accessibilityLabel="Close profile" onPress={() => setShowProfileModal(false)} />
            </View>

            <ScrollView style={{ marginTop: 10, maxHeight: 420 }}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={profileForm.name}
                onChangeText={(t) => setProfileForm((f) => ({ ...f, name: t }))}
                placeholder="Full Name"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Registered Mobile (Account ID)</Text>
              <TextInput
                style={[styles.input, { opacity: 0.7 }]}
                value={user?.phone}
                editable={false}
              />

              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                value={profileForm.email}
                onChangeText={(t) => setProfileForm((f) => ({ ...f, email: t }))}
                placeholder="email@example.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Residential / Billing Address</Text>
              <TextInput
                style={styles.input}
                value={profileForm.address}
                onChangeText={(t) => setProfileForm((f) => ({ ...f, address: t }))}
                placeholder="City, State"
                placeholderTextColor={colors.textMuted}
              />

              {/* Notification Preferences */}
              <Text style={[styles.modalSectionLabel, { marginTop: 16 }]}>
                Notification Preferences
              </Text>

              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Critical Safety Hazard Alerts</Text>
                <Switch
                  value={notificationPrefs.criticalAlerts}
                  onValueChange={(val) =>
                    setNotificationPrefs((p) => ({ ...p, criticalAlerts: val }))
                  }
                  trackColor={{ true: colors.primary, false: '#cbd5e1' }}
                />
              </View>

              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Scheduled Service Reminders</Text>
                <Switch
                  value={notificationPrefs.serviceReminders}
                  onValueChange={(val) =>
                    setNotificationPrefs((p) => ({ ...p, serviceReminders: val }))
                  }
                  trackColor={{ true: colors.primary, false: '#cbd5e1' }}
                />
              </View>

              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Inspection Report Notices</Text>
                <Switch
                  value={notificationPrefs.inspectionReports}
                  onValueChange={(val) =>
                    setNotificationPrefs((p) => ({ ...p, inspectionReports: val }))
                  }
                  trackColor={{ true: colors.primary, false: '#cbd5e1' }}
                />
              </View>
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowProfileModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveProfileBtn} onPress={handleSaveProfile}>
                <Text style={styles.saveProfileText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
            <Button title="Sign out" variant="danger" icon="logout" onPress={confirmLogout} style={styles.signOutButton} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingTop: 4,
  },
  welcomeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1d4ed8',
    letterSpacing: 1,
  },
  ownerName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
  },
  headerBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  profileBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  profileBtnText: {
    fontSize: 11,
    color: '#1d4ed8',
    fontWeight: '700',
  },
  logoutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  logoutText: {
    fontSize: 11,
    color: '#f43f5e',
    fontWeight: '700',
  },
  selectorContainer: {
    marginBottom: 16,
  },
  selectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectedIndicator: {
    fontSize: 11,
    color: '#64748b',
  },
  selectorScroll: {
    flexDirection: 'row',
  },
  carPill: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    minWidth: 120,
  },
  carPillActive: {
    borderColor: '#1d4ed8',
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
  },
  pillTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  carPillReg: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748b',
  },
  carPillRegActive: {
    color: '#1d4ed8',
  },
  pillAlertDot: {
    fontSize: 10,
  },
  carPillModel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  carPillModelActive: {
    color: '#0f172a',
  },
  vehicleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  regBadge: {
    backgroundColor: '#e2e8f0',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 4,
  },
  regBadgeText: {
    color: '#1d4ed8',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  vehicleModel: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  vehicleYear: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  fuelBadge: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  fuelText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
  },
  vehicleStatsRow: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 10,
    color: '#64748b',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#e2e8f0',
  },
  alertBanner: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  alertHeader: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  alertIcon: {
    fontSize: 22,
  },
  alertTitle: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '800',
  },
  alertNotice: {
    color: '#0f172a',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  alertBody: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(244, 63, 94, 0.2)',
  },
  alertProblem: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  alertDesc: {
    color: '#334155',
    fontSize: 11,
    marginTop: 2,
  },
  alertAction: {
    color: '#0f172a',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  healthCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  healthGaugeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  gaugeCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeCircleGood: {
    borderColor: colors.success,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  gaugeCircleFair: {
    borderColor: colors.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
  },
  gaugeCircleCrit: {
    borderColor: colors.danger,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
  },
  healthPercentage: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  healthGrade: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  gaugeInfo: {
    flex: 1,
  },
  gaugeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  gaugeDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    lineHeight: 15,
  },
  disclaimerText: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 6,
    fontStyle: 'italic',
  },
  viewFullReportBtn: {
    marginTop: 14,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  viewFullReportText: {
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '700',
  },
  maintenanceCard: {
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  maintenanceCardOverdue: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderColor: colors.danger,
  },
  maintHeaderRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  maintIcon: {
    fontSize: 20,
  },
  maintTitle: {
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  maintServiceType: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '700',
  },
  maintDetailsRow: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  maintSub: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  whiteBold: {
    color: '#0f172a',
    fontWeight: '700',
  },
  componentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  coverageBadge: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  coverageBadgeText: {
    fontSize: 11,
    color: '#1d4ed8',
    fontWeight: '700',
  },
  componentsGrid: {
    gap: 10,
  },
  compCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  compCardCritical: {
    borderColor: 'rgba(244, 63, 94, 0.4)',
    backgroundColor: 'rgba(244, 63, 94, 0.06)',
  },
  compCardWarning: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  compCardNotInspected: {
    opacity: 0.65,
  },
  compCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compIcon: {
    fontSize: 16,
  },
  compName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusTagGood: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusTagWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  statusTagCritical: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
  },
  statusTagUninspected: {
    backgroundColor: '#e2e8f0',
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  compExplanation: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 6,
    lineHeight: 16,
  },
  compTapRow: {
    marginTop: 6,
    alignItems: 'flex-end',
  },
  compTapText: {
    fontSize: 10,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  emptyContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 30,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  closeModalText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#64748b',
    padding: 4,
  },
  modalSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  explanationBox: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  explanationText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
  },
  readingsBox: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  readingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  readingKey: {
    color: '#64748b',
    fontSize: 11,
    textTransform: 'capitalize',
  },
  readingVal: {
    color: '#0f172a',
    fontSize: 11,
    fontWeight: '700',
  },
  uninspectedNotice: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  uninspectedNoticeText: {
    color: '#64748b',
    fontSize: 11,
    lineHeight: 16,
  },
  modalCloseBtn: {
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalCloseBtnText: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '700',
  },
  reportSummaryBox: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reportSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  reportSummaryLabel: {
    color: '#64748b',
    fontSize: 12,
  },
  reportSummaryVal: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '600',
  },
  observationBox: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    color: '#cbd5e1',
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reportCompRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  reportCompName: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '700',
  },
  reportCompSub: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 1,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  shareBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  inputLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#0f172a',
    fontSize: 13,
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  prefLabel: {
    color: '#0f172a',
    fontSize: 12,
    flex: 1,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
  },
  saveProfileBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveProfileText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
});
