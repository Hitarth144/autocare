import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  StatusBar,
  Share,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useOwnerData } from '../../hooks/useOwnerData';
import { useTheme } from '../../context/ThemeContext';

// Components
import OwnerHeader from '../../components/owner/OwnerHeader';
import CriticalAlertBanner from '../../components/owner/CriticalAlertBanner';
import HealthGaugeCard from '../../components/owner/HealthGaugeCard';
import MaintenanceDueCard from '../../components/owner/MaintenanceDueCard';
import SystemHealthCard from '../../components/owner/SystemHealthCard';

const SYSTEM_ICONS = {
  Engine: '⚙️',
  Battery: '🔋',
  Brakes: '🛑',
  Tyres: '🛞',
  Suspension: '🏎️',
  Transmission: '🕹️',
  'Cooling System': '❄️',
  'Electrical System': '⚡',
};

export default function MyVehicleScreen({ navigation }) {
  const { user } = useAuth();
  const { vehicles, currentVehicleId, switchVehicle, snapshot: dashboard, vehicle: car, loading, error, refresh, markAllRead, markRead } = useOwnerData();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Modals
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showTrendsModal, setShowTrendsModal] = useState(false);
  const [showTipsModal, setShowTipsModal] = useState(false);

  // Filter state for trends
  const [trendRange, setTrendRange] = useState('all');

  // Live alert unread count
  const allAlerts = dashboard?.alerts || [];
  const unreadAlerts = allAlerts.filter((a) => !a.read);
  const unreadCount = unreadAlerts.length;

  // Trends & Tips data
  const trendCutoff = trendRange === '3m' ? Date.now() - 90 * 86400000 : trendRange === '6m' ? Date.now() - 180 * 86400000 : trendRange === '1y' ? Date.now() - 365 * 86400000 : null;
  const dataPoints = (dashboard?.inspections || []).filter((item) => !trendCutoff || new Date(item.date).getTime() >= trendCutoff)
    .slice().reverse().map((item, index, rows) => ({ ...item, formattedDate: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }), scoreDiff: index ? (item.overallHealth ?? 0) - (rows[index - 1].overallHealth ?? 0) : null }));
  const trendsResult = { dataPoints, vehicle: car };
  const tips = dashboard?.tips || [];

  const handleMarkAllRead = async () => {
    if (currentVehicleId) {
      try {
        await markAllRead();
        Alert.alert('Updated', 'All notifications marked as read.');
      } catch (readError) {
        Alert.alert('Error', readError.message || 'Could not mark notifications read.');
      }
    }
  };

  const handleShareReport = async () => {
    if (!dashboard?.latestInspection || !car) return;
    const insp = dashboard.latestInspection;
    const msg = `AutoCare Certified Inspection for ${car.regNumber} (${car.manufacturer} ${car.model}):\n` +
      `Health Score: ${insp.overallHealth != null ? `${insp.overallHealth}/100` : 'Coverage Incomplete'}\n` +
      `Coverage: ${insp.coverage}% (8 Systems Verified)\n` +
      `Date: ${new Date(insp.date).toLocaleDateString('en-IN')}\n` +
      `Technician: ${insp.mechanicName}`;

    try {
      if (Platform.OS === 'web') {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(msg);
          Alert.alert('Copied', 'Inspection summary copied to clipboard.');
        } else {
          Alert.alert('Inspection Summary', msg);
        }
      } else {
        await Share.share({ message: msg });
      }
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />

      {/* Header with Greeting, Vehicle Switcher (if >1), and Bell */}
      <OwnerHeader
        userName={user?.name || 'Customer'}
        vehicles={vehicles}
        currentVehicleId={currentVehicleId}
        onSelectVehicle={(id) => switchVehicle(id)}
        unreadCount={unreadCount}
        onOpenNotifications={() => setShowNotificationsModal(true)}
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.emptyAlertsBox}><Text style={styles.emptyTitle}>Loading vehicle data…</Text></View>
        ) : error ? (
          <View style={styles.emptyAlertsBox}><Text style={styles.emptyTitle}>Could not load vehicle data</Text><Text style={styles.emptySub}>{error}</Text><TouchableOpacity onPress={refresh}><Text style={styles.emptyTitle}>Retry</Text></TouchableOpacity></View>
        ) : !vehicles.length ? (
          <View style={styles.emptyAlertsBox}><Text style={styles.emptyTitle}>No vehicle registered yet</Text><Text style={styles.emptySub}>A mechanic can link a vehicle to your customer account.</Text></View>
        ) : car && dashboard ? (
          <>
            {/* 1. Vehicle Identity Card */}
            <View style={styles.identityCard}>
              <View style={styles.identityHeader}>
                <View style={styles.regBadge}>
                  <Text style={styles.regBadgeText}>{car.regNumber}</Text>
                </View>
                <View style={styles.fuelBadge}>
                  <Text style={styles.fuelBadgeText}>{car.fuelType || 'Fuel not recorded'}</Text>
                </View>
              </View>

              <Text style={styles.carModel}>
                {car.manufacturer} {car.model}
                {car.variant ? ` • ${car.variant}` : ''}
              </Text>
              <Text style={styles.carYear}>
                Year {car.year} • Odometer:{' '}
                <Text style={styles.odoText}>
                  {car.odometerKm ? `${car.odometerKm.toLocaleString()} km` : 'N/A'}
                </Text>
              </Text>
            </View>

            {/* 2. Critical Safety Hazard Banner (Highest visual priority) */}
            <CriticalAlertBanner alerts={dashboard.criticalAlerts} />

            {/* 3. Overall Health Score Gauge Card */}
            <HealthGaugeCard
              healthScore={dashboard.latestInspection?.overallHealth}
              healthState={dashboard.healthState}
              healthLabel={dashboard.healthLabel}
              healthSub={dashboard.healthSub}
              coverage={dashboard.latestInspection?.coverage ?? 0}
              lastInspectedDate={dashboard.latestInspection?.date}
              onViewReport={
                dashboard.latestInspection ? () => setShowReportModal(true) : null
              }
            />

            {/* 4. Maintenance Due Summary Card */}
            {dashboard.maintenanceDue && (
              <MaintenanceDueCard maintenanceDue={dashboard.maintenanceDue} />
            )}

            {/* 5. Quick Insights & Actions Row */}
            <View style={styles.insightsRow}>
              <TouchableOpacity
                style={styles.insightBtn}
                onPress={() => setShowTrendsModal(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.insightIcon}>📈</Text>
                <View style={styles.insightTextWrap}>
                  <Text style={styles.insightTitle}>Health Trends</Text>
                  <Text style={styles.insightSub}>Score history</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.insightBtn}
                onPress={() => setShowTipsModal(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.insightIcon}>💡</Text>
                <View style={styles.insightTextWrap}>
                  <Text style={styles.insightTitle}>Recommendations</Text>
                  <Text style={styles.insightSub}>{tips.length} items</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* 6. 8-System Vehicle Health Overview */}
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>8-System Health Analysis</Text>
                <Text style={styles.sectionSub}>
                  Tap any subsystem for physical measurements
                </Text>
              </View>
              <View style={styles.coverageChip}>
                <Text style={styles.coverageChipText}>
                  {dashboard.componentsAnalysis.filter((c) => c.inspected).length}/8 Inspected
                </Text>
              </View>
            </View>

            <View style={styles.systemsContainer}>
              {dashboard.componentsAnalysis.map((comp, idx) => (
                <SystemHealthCard
                  key={idx}
                  component={comp}
                  onPress={() => setSelectedComponent(comp)}
                />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🚗</Text>
            <Text style={styles.emptyTitle}>No Active Vehicle Found</Text>
            <Text style={styles.emptySub}>
              Please contact your workshop admin or mechanic to register your vehicle under mobile{' '}
              {user?.phone || 'number'}.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ========================================================= */}
      {/* MODAL 1: PHYSICAL MEASUREMENTS DETAIL                     */}
      {/* ========================================================= */}
      {selectedComponent && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalTitleRow}>
                  <Text style={{ fontSize: 24 }}>
                    {SYSTEM_ICONS[selectedComponent.name] || '🔧'}
                  </Text>
                  <View>
                    <Text style={styles.modalTitle}>{selectedComponent.name} System</Text>
                    <Text style={styles.modalSub}>
                      Status: {selectedComponent.status}{' '}
                      {selectedComponent.score != null ? `(${selectedComponent.score}%)` : ''}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedComponent(null)}
                  style={styles.modalCloseIconBtn}
                >
                  <Text style={styles.modalCloseIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                <Text style={styles.modalSectionLabel}>Technician Assessment</Text>
                <View style={styles.explanationBox}>
                  <Text style={styles.explanationText}>
                    {selectedComponent.explanation}
                  </Text>
                </View>

                {selectedComponent.readings ? (
                  <>
                    <Text style={[styles.modalSectionLabel, { marginTop: 14 }]}>
                      Recorded Physical Measurements
                    </Text>
                    <View style={styles.readingsBox}>
                      {Object.entries(selectedComponent.readings).map(([k, v], idx) => (
                        <View key={idx} style={styles.readingRow}>
                          <Text style={styles.readingKey}>
                            {k.replace(/([A-Z])/g, ' $1')}:
                          </Text>
                          <Text style={styles.readingVal}>{String(v)}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <View style={styles.uninspectedBox}>
                    <Text style={styles.uninspectedText}>
                      This component was not tested during the physical inspection session. It is explicitly labeled uninspected and not assumed healthy.
                    </Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setSelectedComponent(null)}
              >
                <Text style={styles.modalPrimaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: CERTIFIED INSPECTION CERTIFICATE                 */}
      {/* ========================================================= */}
      {showReportModal && dashboard?.latestInspection && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '88%' }]}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Certified Inspection Report</Text>
                  <Text style={styles.modalSub}>
                    {car?.regNumber} • {new Date(dashboard.latestInspection.date).toLocaleDateString('en-IN')}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowReportModal(false)}
                  style={styles.modalCloseIconBtn}
                >
                  <Text style={styles.modalCloseIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                <View style={styles.certSummaryCard}>
                  <Text style={styles.certTitle}>Multi-Point Physical Assessment</Text>
                  <Text style={styles.certScore}>
                    Health Score:{' '}
                    <Text style={{ color: '#10b981', fontWeight: '900' }}>
                      {dashboard.latestInspection.overallHealth != null
                        ? `${dashboard.latestInspection.overallHealth}/100`
                        : 'Partial'}
                    </Text>
                  </Text>
                  <Text style={styles.certMeta}>
                    Verified by: {dashboard.latestInspection.mechanicName || 'Certified Technician'}
                  </Text>
                  {dashboard.latestInspection.notes ? (
                    <Text style={styles.certNotes}>
                      "{dashboard.latestInspection.notes}"
                    </Text>
                  ) : null}
                </View>

                <Text style={[styles.modalSectionLabel, { marginTop: 14 }]}>
                  All 8 Subsystem Evaluations
                </Text>
                {dashboard.latestInspection.components?.map((c, i) => (
                  <View key={i} style={styles.certCompRow}>
                    <Text style={styles.certCompName}>{c.name}</Text>
                    <View style={styles.certCompRight}>
                      <Text
                        style={[
                          styles.certCompStatus,
                          c.status === 'GOOD'
                            ? { color: colors.success }
                            : c.status === 'CRITICAL'
                            ? { color: colors.danger }
                            : { color: colors.warning },
                        ]}
                      >
                        {c.status}
                      </Text>
                      <Text style={styles.certCompScore}>
                        {c.score !== null ? `${c.score}%` : 'Unchecked'}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, { flex: 1, backgroundColor: colors.primary }]}
                  onPress={handleShareReport}
                >
                  <Text style={styles.modalPrimaryBtnText}>Share Summary</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSecondaryBtn, { flex: 1 }]}
                  onPress={() => setShowReportModal(false)}
                >
                  <Text style={styles.modalSecondaryBtnText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: NOTIFICATIONS & ALERTS (From Top Header Bell)    */}
      {/* ========================================================= */}
      {showNotificationsModal && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.modalHeaderRow}>
                <View>
                  <Text style={styles.modalTitle}>Safety & Service Alerts</Text>
                  <Text style={styles.modalSub}>
                    {unreadCount} unread alert{unreadCount !== 1 ? 's' : ''}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {unreadCount > 0 && (
                    <TouchableOpacity onPress={handleMarkAllRead}>
                      <Text style={styles.markReadAction}>Mark all read</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => setShowNotificationsModal(false)}
                    style={styles.modalCloseIconBtn}
                  >
                    <Text style={styles.modalCloseIcon}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView style={styles.modalBody}>
                {allAlerts.length > 0 ? (
                  allAlerts.map((alt) => (
                    <TouchableOpacity
                      key={alt.id}
                      style={[
                        styles.alertCard,
                        alt.severity === 'CRITICAL' && styles.alertCardCritical,
                        !alt.read && styles.alertCardUnread,
                      ]}
                      onPress={() => alt.isNotification && markRead(alt.id).catch((readError) => Alert.alert('Error', readError.message || 'Could not mark notification read.'))}
                      activeOpacity={0.8}
                    >
                      <View style={styles.alertTopRow}>
                        <View style={styles.alertTagRow}>
                        <View
                          style={[
                            styles.alertSeverityBadge,
                            alt.severity === 'CRITICAL'
                              ? { backgroundColor: colors.dangerSoft }
                              : { backgroundColor: colors.primarySoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.alertSeverityText,
                              alt.severity === 'CRITICAL'
                                ? { color: colors.dangerText }
                                : { color: colors.primaryLight },
                            ]}
                          >
                              {alt.severity || 'NOTICE'}
                            </Text>
                          </View>
                          {!alt.read && <View style={styles.unreadDot} />}
                        </View>
                        <Text style={styles.alertTime}>{alt.time || 'Recent'}</Text>
                      </View>

                      <Text style={styles.alertCardTitle}>{alt.title}</Text>
                      <Text style={styles.alertCardBody}>{alt.body}</Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <View style={styles.emptyAlertsBox}>
                    <Text style={{ fontSize: 32 }}>🔔</Text>
                    <Text style={styles.emptyTitle}>No Alerts</Text>
                    <Text style={styles.emptySub}>
                      Your vehicle has no active safety or service notices.
                    </Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setShowNotificationsModal(false)}
              >
                <Text style={styles.modalPrimaryBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: HEALTH TRENDS TIMELINE                           */}
      {/* ========================================================= */}
      {showTrendsModal && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.modalHeaderRow}>
                <View>
                  <Text style={styles.modalTitle}>Health Score Trends</Text>
                  <Text style={styles.modalSub}>
                    Tracking physical inspection history for {car?.regNumber}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowTrendsModal(false)}
                  style={styles.modalCloseIconBtn}
                >
                  <Text style={styles.modalCloseIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Range Filters */}
              <View style={styles.rangeFilterRow}>
                {['3m', '6m', '1y', 'all'].map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.rangePill,
                      trendRange === r && styles.rangePillActive,
                    ]}
                    onPress={() => setTrendRange(r)}
                  >
                    <Text
                      style={[
                        styles.rangePillText,
                        trendRange === r && styles.rangePillTextActive,
                      ]}
                    >
                      {r === 'all' ? 'All Time' : r.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ScrollView style={styles.modalBody}>
                {trendsResult.dataPoints.length > 0 ? (
                  trendsResult.dataPoints.map((pt, idx) => (
                    <View key={idx} style={styles.trendRowCard}>
                      <View style={styles.trendDateCol}>
                        <Text style={styles.trendDateText}>{pt.formattedDate}</Text>
                        <Text style={styles.trendOdoText}>
                          {pt.odometerKm ? `${pt.odometerKm.toLocaleString()} km` : ''}
                        </Text>
                      </View>

                      <View style={styles.trendScoreCol}>
                        <Text style={styles.trendScoreVal}>
                          {pt.overallHealth != null ? `${pt.overallHealth}%` : 'Partial'}
                        </Text>
                        <Text style={styles.trendInspectorText}>
                          By: {pt.mechanicName || 'Technician'}
                        </Text>
                      </View>

                      {pt.scoreDiff !== null && (
                        <View
                          style={[
                            styles.diffBadge,
                            pt.scoreDiff >= 0
                              ? { backgroundColor: 'rgba(16, 185, 129, 0.15)' }
                              : { backgroundColor: 'rgba(239, 68, 68, 0.15)' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.diffText,
                              pt.scoreDiff >= 0
                                ? { color: colors.success }
                                : { color: colors.danger },
                            ]}
                          >
                            {pt.scoreDiff >= 0 ? `+${pt.scoreDiff}` : pt.scoreDiff}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyAlertsBox}>
                    <Text style={{ fontSize: 32 }}>📈</Text>
                    <Text style={styles.emptyTitle}>No Trend Data</Text>
                    <Text style={styles.emptySub}>
                      Health trends will appear after multiple physical inspections.
                    </Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setShowTrendsModal(false)}
              >
                <Text style={styles.modalPrimaryBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: MAINTENANCE TIPS & RECOMMENDATIONS              */}
      {/* ========================================================= */}
      {showTipsModal && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.modalHeaderRow}>
                <View>
                  <Text style={styles.modalTitle}>Maintenance Recommendations</Text>
                  <Text style={styles.modalSub}>
                    Rule-derived guidance for {car?.regNumber}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowTipsModal(false)}
                  style={styles.modalCloseIconBtn}
                >
                  <Text style={styles.modalCloseIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                {tips.length > 0 ? (
                  tips.map((t, idx) => (
                    <View key={idx} style={styles.tipCard}>
                      <View style={styles.tipHeader}>
                        <View
                          style={[
                            styles.tipPriorityBadge,
                            t.priority === 'CRITICAL'
                              ? { backgroundColor: colors.dangerSoft }
                              : t.priority === 'HIGH'
                              ? { backgroundColor: colors.warningSoft }
                              : { backgroundColor: colors.primarySoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tipPriorityText,
                              t.priority === 'CRITICAL'
                                ? { color: colors.dangerText }
                                : t.priority === 'HIGH'
                                ? { color: colors.warningText }
                                : { color: colors.primaryLight },
                            ]}
                          >
                            {t.priority}
                          </Text>
                        </View>
                        <Text style={styles.tipTimeframe}>
                          Target: {t.timeframe || 'Next scheduled visit'}
                        </Text>
                      </View>

                      <Text style={styles.tipTitle}>{t.title}</Text>
                      <Text style={styles.tipExplanation}>
                        {t.simpleExplanation || t.detectedFinding}
                      </Text>

                      {t.recommendedAction ? (
                        <View style={styles.tipActionBox}>
                          <Text style={styles.tipActionLabel}>Recommended Action:</Text>
                          <Text style={styles.tipActionText}>{t.recommendedAction}</Text>
                        </View>
                      ) : null}
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyAlertsBox}>
                    <Text style={{ fontSize: 32 }}>💡</Text>
                    <Text style={styles.emptyTitle}>No Pending Actions</Text>
                    <Text style={styles.emptySub}>
                      All checked systems are within normal operational parameters.
                    </Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setShowTipsModal(false)}
              >
                <Text style={styles.modalPrimaryBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      paddingBottom: 24,
    },
    identityCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 14,
      marginHorizontal: 16,
      marginTop: 12,
      marginBottom: 6,
      padding: 14,
    },
    identityHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    regBadge: {
      backgroundColor: colors.primary,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    regBadgeText: {
      fontSize: 12,
      fontWeight: '900',
      color: '#ffffff',
      letterSpacing: 0.8,
    },
    fuelBadge: {
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    fuelBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    carModel: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    carYear: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    odoText: {
      color: colors.primaryLight,
      fontWeight: '700',
    },
    insightsRow: {
      flexDirection: 'row',
      gap: 10,
      marginHorizontal: 16,
      marginVertical: 6,
    },
    insightBtn: {
      flex: 1,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 12,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    insightIcon: {
      fontSize: 20,
    },
    insightTextWrap: {
      flex: 1,
    },
    insightTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    insightSub: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 1,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginHorizontal: 16,
      marginTop: 14,
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
    },
    sectionSub: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 1,
    },
    coverageChip: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryBorder,
      borderWidth: 1,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    coverageChipText: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.primaryLight,
    },
    systemsContainer: {
      marginHorizontal: 16,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 40,
      marginTop: 60,
    },
    emptyIcon: {
      fontSize: 48,
      marginBottom: 12,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 6,
    },
    emptySub: {
      fontSize: 12,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 18,
    },

    // Modals Styling
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.modalOverlay,
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 20,
      maxHeight: '80%',
    },
    modalHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    modalTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    modalSub: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
    },
    modalCloseIconBtn: {
      padding: 6,
    },
    modalCloseIcon: {
      fontSize: 16,
      color: colors.textMuted,
      fontWeight: '800',
    },
    modalBody: {
      marginVertical: 14,
    },
    modalSectionLabel: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.primaryLight,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    explanationBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    explanationText: {
      fontSize: 12,
      color: colors.textSecondary,
      lineHeight: 18,
    },
    readingsBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      gap: 8,
    },
    readingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    readingKey: {
      fontSize: 12,
      color: colors.textMuted,
      textTransform: 'capitalize',
    },
    readingVal: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    uninspectedBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
    },
    uninspectedText: {
      fontSize: 11,
      color: colors.textMuted,
      lineHeight: 16,
    },
    modalPrimaryBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalPrimaryBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.onPrimary,
    },
    modalSecondaryBtn: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    modalSecondaryBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.textSecondary,
    },
    modalActionsRow: {
      flexDirection: 'row',
      gap: 10,
    },

    // Certified Report Modal specifics
    certSummaryCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    certTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
    },
    certScore: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: 4,
    },
    certMeta: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
    },
    certNotes: {
      fontSize: 11,
      fontStyle: 'italic',
      color: colors.textMuted,
      marginTop: 6,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    certCompRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    certCompName: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    certCompRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    certCompStatus: {
      fontSize: 10,
      fontWeight: '800',
    },
    certCompScore: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.textSecondary,
    },

    // Notifications Modal specifics
    markReadAction: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primaryLight,
    },
    alertCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    alertCardCritical: {
      borderColor: colors.dangerBorder,
      backgroundColor: colors.dangerSoft,
    },
    alertCardUnread: {
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    alertTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    alertTagRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    alertSeverityBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    alertSeverityText: {
      fontSize: 9,
      fontWeight: '900',
    },
    unreadDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.primary,
    },
    alertTime: {
      fontSize: 10,
      color: colors.textMuted,
    },
    alertCardTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 2,
    },
    alertCardBody: {
      fontSize: 11,
      color: colors.textMuted,
      lineHeight: 15,
    },
    emptyAlertsBox: {
      alignItems: 'center',
      padding: 24,
    },

    // Trends Modal specifics
    rangeFilterRow: {
      flexDirection: 'row',
      gap: 8,
      paddingVertical: 10,
    },
    rangePill: {
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: 8,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    rangePillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    rangePillText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
    },
    rangePillTextActive: {
      color: '#ffffff',
    },
    trendRowCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    trendDateCol: {
      flex: 1,
    },
    trendDateText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.text,
    },
    trendOdoText: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 2,
    },
    trendScoreCol: {
      alignItems: 'flex-end',
      marginRight: 10,
    },
    trendScoreVal: {
      fontSize: 13,
      fontWeight: '900',
      color: colors.primaryLight,
    },
    trendInspectorText: {
      fontSize: 9,
      color: colors.textMuted,
    },
    diffBadge: {
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 6,
    },
    diffText: {
      fontSize: 10,
      fontWeight: '900',
    },

    // Tips Modal specifics
    tipCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    tipHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    tipPriorityBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    tipPriorityText: {
      fontSize: 9,
      fontWeight: '900',
    },
    tipTimeframe: {
      fontSize: 10,
      color: colors.textMuted,
    },
    tipTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 3,
    },
    tipExplanation: {
      fontSize: 11,
      color: colors.textMuted,
      lineHeight: 15,
    },
    tipActionBox: {
      marginTop: 8,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    tipActionLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.primaryLight,
      textTransform: 'uppercase',
    },
    tipActionText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textSecondary,
      marginTop: 1,
    },
  });
