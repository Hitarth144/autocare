import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Platform,
  StatusBar,
} from 'react-native';
import { colors } from '../../theme/colors';
import { useOwnerData } from '../../hooks/useOwnerData';
import { AppIcon, Header, IconButton } from '../../components/ui';

const RANGE_OPTIONS = [
  { id: '3m', label: '3 Months' },
  { id: '6m', label: '6 Months' },
  { id: '1y', label: '1 Year' },
  { id: 'all', label: 'All Time' },
];

export default function HealthTrendsScreen() {
  const { vehicles, currentVehicleId, switchVehicle, vehicle: car, snapshot, loading, error, refresh } = useOwnerData();
  const [range, setRange] = useState('all');

  // Selected session detail modal
  const [selectedSession, setSelectedSession] = useState(null);

  const cutoff = range === '3m' ? Date.now() - 90 * 86400000 : range === '6m' ? Date.now() - 180 * 86400000 : range === '1y' ? Date.now() - 365 * 86400000 : null;
  const dataPoints = (snapshot?.inspections || []).filter((item) => !cutoff || new Date(item.date).getTime() >= cutoff)
    .slice().reverse().map((item, index, rows) => ({ ...item, formattedDate: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }), scoreDiff: index ? (item.overallHealth ?? 0) - (rows[index - 1].overallHealth ?? 0) : null }));

  // Latest vs Initial progression
  const latestPoint = dataPoints[dataPoints.length - 1] || null;
  const initialPoint = dataPoints[0] || null;
  const totalChange =
    latestPoint && initialPoint && dataPoints.length > 1 && latestPoint.overallHealth != null && initialPoint.overallHealth != null
      ? Math.round((latestPoint.overallHealth - initialPoint.overallHealth) * 10) / 10
      : 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {loading ? <Text style={styles.emptySub}>Loading inspection history…</Text> : null}
        {error ? <View><Text style={styles.emptyTitle}>Could not load inspection history</Text><Text style={styles.emptySub}>{error}</Text><TouchableOpacity onPress={refresh}><Text style={styles.emptyTitle}>Retry</Text></TouchableOpacity></View> : null}
        {/* Header */}
        <Header eyebrow="VEHICLE HEALTH" title="Health trends" subtitle={`Inspection progress over time for ${car?.regNumber || 'your vehicle'}.`} />

        {/* Vehicle Switcher Bar (if customer owns multiple cars) */}
        {vehicles.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.vehicleScroll}>
            {vehicles.map((v) => {
              const active = v.id === currentVehicleId;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.vehPill, active && styles.vehPillActive]}
                  onPress={() => switchVehicle(v.id)}
                >
                  <Text style={[styles.vehPillReg, active && styles.vehPillRegActive]}>
                    {v.regNumber}
                  </Text>
                  <Text style={[styles.vehPillModel, active && styles.vehPillModelActive]}>
                    {v.manufacturer} {v.model}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Range Filter Buttons */}
        <View style={styles.filterBar}>
          {RANGE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.id}
              style={[styles.filterPill, range === opt.id && styles.filterPillActive]}
              onPress={() => setRange(opt.id)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  range === opt.id && styles.filterPillTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Trend Progression Visualizer */}
        {dataPoints.length >= 2 ? (
          <View style={styles.chartCard}>
            <View style={styles.chartHeaderRow}>
              <View>
                <Text style={styles.chartHeader}>Condition Progression</Text>
                <Text style={styles.chartSub}>
                  {dataPoints.length} certified sessions recorded
                </Text>
              </View>
              <View
                style={[
                  styles.changeBadge,
                  totalChange >= 0 ? styles.changeBadgePos : styles.changeBadgeNeg,
                ]}
              >
                <Text
                  style={[
                    styles.changeBadgeText,
                    totalChange >= 0 ? { color: colors.success } : { color: colors.danger },
                  ]}
                >
                  {totalChange >= 0 ? `+${totalChange}%` : `${totalChange}%`}
                </Text>
              </View>
            </View>

            {/* Vertical Bar Tracks */}
            <View style={styles.barsContainer}>
              {dataPoints.map((item, idx) => {
                const score = item.overallHealth != null ? item.overallHealth : 0;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.barCol}
                    onPress={() => setSelectedSession(item)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.barValue}>{score > 0 ? `${score}%` : 'Draft'}</Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${Math.max(score, 6)}%`,
                            backgroundColor:
                              score >= 80
                                ? colors.success
                                : score >= 60
                                ? colors.warning
                                : colors.danger,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.barLabel}>{item.formattedDate}</Text>
                    <Text style={styles.barOdo}>{item.odometerKm?.toLocaleString()} km</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.tapNotice}>* Tap any bar to view the certified session breakdown</Text>
          </View>
        ) : dataPoints.length === 1 ? (
          <View style={styles.baselineCard}>
            <AppIcon name="map-marker-check-outline" size={26} color={colors.primary} />
            <Text style={styles.baselineTitle}>Baseline Physical Inspection Recorded</Text>
            <Text style={styles.baselineSub}>
              First certified session completed on {dataPoints[0].formattedDate} with a health score of{' '}
              <Text style={{ color: colors.primaryLight, fontWeight: '800' }}>
                {dataPoints[0].overallHealth}%
              </Text>{' '}
              across {dataPoints[0].coverage}% of subsystems.
            </Text>
            <Text style={styles.baselineNotice}>
              After your vehicle undergoes its next scheduled physical inspection, comparative progression trends and rate of mechanical change will automatically chart here.
            </Text>
            <TouchableOpacity
              style={styles.viewBaselineBtn}
              onPress={() => setSelectedSession(dataPoints[0])}
            >
              <Text style={styles.viewBaselineText}>View Baseline Session Details ›</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <AppIcon name="chart-line" size={26} color={colors.primary} />
            <Text style={styles.emptyTitle}>No Historical Inspections in this Period</Text>
            <Text style={styles.emptySub}>
              No verified multi-point inspections found for {car?.regNumber} within the selected "{range}" date window.
            </Text>
          </View>
        )}

        {/* Chronological Session Breakdown Cards */}
        {dataPoints.length > 0 && (
          <View style={{ marginTop: 14 }}>
            <Text style={styles.sectionHeading}>Inspection History Timeline</Text>
            {dataPoints.slice().reverse().map((item, idx) => (
              <TouchableOpacity
                key={item.id}
                style={styles.sessionCard}
                onPress={() => setSelectedSession(item)}
                activeOpacity={0.8}
              >
                <View style={styles.sessionTopRow}>
                  <View>
                    <Text style={styles.sessionDate}>{item.formattedDate}</Text>
                    <Text style={styles.sessionOdo}>
                      Odometer: {item.odometerKm?.toLocaleString()} km • Inspector: {item.mechanicName}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.sessionScoreBadge,
                      {
                        borderColor:
                          item.overallHealth >= 80
                            ? colors.success
                            : item.overallHealth >= 60
                            ? colors.warning
                            : colors.danger,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionScoreText,
                        {
                          color:
                            item.overallHealth >= 80
                              ? colors.success
                              : item.overallHealth >= 60
                              ? colors.warning
                              : colors.danger,
                        },
                      ]}
                    >
                      {item.overallHealth != null ? `${item.overallHealth}%` : 'Draft'}
                    </Text>
                  </View>
                </View>

                {item.scoreDiff !== null && (
                  <View style={styles.scoreDiffRow}>
                    <Text style={styles.scoreDiffLabel}>Progression vs Previous Session:</Text>
                    <Text
                      style={[
                        styles.scoreDiffVal,
                        item.scoreDiff >= 0 ? { color: colors.success } : { color: colors.danger },
                      ]}
                    >
                      {item.scoreDiff >= 0 ? `+${item.scoreDiff} pts` : `${item.scoreDiff} pts`}
                    </Text>
                  </View>
                )}

                <Text style={styles.sessionCoverage}>
                  Coverage: {item.coverage}% of 8 subsystems tested • Rule Engine {item.ruleVersion}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Calculation Consistency Principle Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Calculation Consistency Principle</Text>
          <Text style={styles.infoText}>
            Historical health scores are permanently archived alongside the exact scoring rule version (v1.0.2) active at the time of inspection. Scores are never recalculated retroactively, guaranteeing tamper-proof, transparent health audit trails for your vehicle's entire ownership lifecycle.
          </Text>
        </View>
      </ScrollView>

      {/* DETAIL MODAL FOR HISTORICAL INSPECTION */}
      {selectedSession && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Inspection Session Detail</Text>
                  <Text style={styles.modalSub}>
                    {new Date(selectedSession.date).toLocaleDateString('en-IN')} • Inspector {selectedSession.mechanicName}
                  </Text>
                </View>
                <IconButton name="close" accessibilityLabel="Close inspection details" onPress={() => setSelectedSession(null)} />
              </View>

              <ScrollView style={{ marginTop: 10, maxHeight: 360 }}>
                <View style={styles.modalSummaryBox}>
                  <View style={styles.modalSummaryCol}>
                    <Text style={styles.modalSummaryLabel}>Overall Health</Text>
                    <Text style={styles.modalSummaryVal}>{selectedSession.overallHealth}%</Text>
                  </View>
                  <View style={styles.modalSummaryCol}>
                    <Text style={styles.modalSummaryLabel}>Coverage</Text>
                    <Text style={styles.modalSummaryVal}>{selectedSession.coverage}%</Text>
                  </View>
                  <View style={styles.modalSummaryCol}>
                    <Text style={styles.modalSummaryLabel}>Odometer</Text>
                    <Text style={styles.modalSummaryVal}>{selectedSession.odometerKm} km</Text>
                  </View>
                </View>

                {selectedSession.notes ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.modalSectionLabel}>Mechanic Observations:</Text>
                    <Text style={styles.modalNotes}>"{selectedSession.notes}"</Text>
                  </View>
                ) : null}

                <Text style={[styles.modalSectionLabel, { marginTop: 12, marginBottom: 6 }]}>
                  Tested Components:
                </Text>

                {selectedSession.components?.map((c, idx) => (
                  <View key={idx} style={styles.compDetailRow}>
                    <Text style={styles.compDetailName}>{c.name}</Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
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

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedSession(null)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    lineHeight: 16,
  },
  vehicleScroll: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  vehPill: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  vehPillActive: {
    borderColor: '#1d4ed8',
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
  },
  vehPillReg: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
  },
  vehPillRegActive: {
    color: '#1d4ed8',
  },
  vehPillModel: {
    fontSize: 10,
    color: '#64748b',
  },
  vehPillModelActive: {
    color: '#0f172a',
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPill: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
  },
  filterPillText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  chartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  chartSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  changeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  changeBadgePos: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  changeBadgeNeg: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
  },
  changeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 180,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1d4ed8',
    marginBottom: 6,
  },
  barTrack: {
    width: 28,
    height: 120,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 8,
    fontWeight: '600',
  },
  barOdo: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 1,
  },
  tapNotice: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 10,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  baselineCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  baselineIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  baselineTitle: {
    color: '#0f172a',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  baselineSub: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  baselineNotice: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 16,
  },
  viewBaselineBtn: {
    marginTop: 14,
    backgroundColor: '#f8fafc',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  viewBaselineText: {
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '800',
  },
  emptySub: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  sessionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  sessionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionDate: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '800',
  },
  sessionOdo: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  sessionScoreBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#f8fafc',
  },
  sessionScoreText: {
    fontSize: 13,
    fontWeight: '800',
  },
  scoreDiffRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  scoreDiffLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  scoreDiffVal: {
    fontSize: 11,
    fontWeight: '700',
  },
  sessionCoverage: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 6,
  },
  infoCard: {
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.25)',
    borderRadius: 16,
    padding: 16,
    marginTop: 10,
  },
  infoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1d4ed8',
  },
  infoText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 16,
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
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '800',
  },
  modalSub: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  closeModalText: {
    color: '#64748b',
    fontSize: 18,
    fontWeight: '700',
  },
  modalSummaryBox: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    justifyContent: 'space-around',
  },
  modalSummaryCol: {
    alignItems: 'center',
  },
  modalSummaryLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  modalSummaryVal: {
    color: '#1d4ed8',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  modalSectionLabel: {
    color: '#1d4ed8',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  modalNotes: {
    color: '#cbd5e1',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  compDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  compDetailName: {
    color: '#0f172a',
    fontSize: 12,
  },
  modalCloseBtn: {
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  modalCloseBtnText: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '700',
  },
});
