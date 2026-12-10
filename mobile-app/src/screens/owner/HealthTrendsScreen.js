import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  Platform,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';

const RANGE_OPTIONS = [
  { id: '3m', label: '3 Months' },
  { id: '6m', label: '6 Months' },
  { id: '1y', label: '1 Year' },
  { id: 'all', label: 'All Time' },
];

export default function HealthTrendsScreen() {
  const { user, selectedVehicleId, switchVehicle } = useAuth();
  const [range, setRange] = useState('all');
  const [, setRefreshKey] = useState(0);

  // Selected session detail modal
  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const vehicles = user?.phone ? dataStore.getOwnerVehicles(user.phone) : [];
  const currentVehicleId = selectedVehicleId || (vehicles[0]?.id ?? null);
  const trendsResult = currentVehicleId
    ? dataStore.getOwnerVehicleTrends(currentVehicleId, range)
    : { dataPoints: [], vehicle: null };

  const car = trendsResult.vehicle;
  const dataPoints = trendsResult.dataPoints || [];

  // Latest vs Initial progression
  const latestPoint = dataPoints[dataPoints.length - 1] || null;
  const initialPoint = dataPoints[0] || null;
  const totalChange =
    latestPoint && initialPoint && dataPoints.length > 1 && latestPoint.overallHealth != null && initialPoint.overallHealth != null
      ? Math.round((latestPoint.overallHealth - initialPoint.overallHealth) * 10) / 10
      : 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Health Trends Timeline</Text>
          <Text style={styles.subtitle}>
            Tracking verifiable physical inspection sessions over time for {car?.regNumber || 'your vehicle'}.
          </Text>
        </View>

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
            <Text style={styles.baselineIcon}>📍</Text>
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
            <Text style={styles.emptyIcon}>📊</Text>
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
                <TouchableOpacity onPress={() => setSelectedSession(null)}>
                  <Text style={styles.closeModalText}>✕</Text>
                </TouchableOpacity>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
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
    color: '#f8fafc',
  },
  subtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
    lineHeight: 16,
  },
  vehicleScroll: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  vehPill: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  vehPillActive: {
    borderColor: '#38bdf8',
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
  },
  vehPillReg: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
  },
  vehPillRegActive: {
    color: '#38bdf8',
  },
  vehPillModel: {
    fontSize: 10,
    color: '#64748b',
  },
  vehPillModelActive: {
    color: '#f8fafc',
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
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
    color: '#94a3b8',
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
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
    color: '#f8fafc',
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
    borderBottomColor: '#1e293b',
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '800',
    color: '#38bdf8',
    marginBottom: 6,
  },
  barTrack: {
    width: 28,
    height: 120,
    backgroundColor: '#090d16',
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barLabel: {
    fontSize: 10,
    color: '#94a3b8',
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
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 14,
  },
  baselineIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  baselineTitle: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  baselineSub: {
    color: '#94a3b8',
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
    backgroundColor: '#090d16',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  viewBaselineText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 14,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    color: '#f8fafc',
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
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  sessionCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 10,
  },
  sessionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionDate: {
    color: '#f8fafc',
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
    backgroundColor: '#090d16',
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
    borderTopColor: '#1e293b',
  },
  scoreDiffLabel: {
    color: '#94a3b8',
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
    color: '#38bdf8',
  },
  infoText: {
    fontSize: 11,
    color: '#94a3b8',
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
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '800',
  },
  modalSub: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  closeModalText: {
    color: '#94a3b8',
    fontSize: 18,
    fontWeight: '700',
  },
  modalSummaryBox: {
    flexDirection: 'row',
    backgroundColor: '#090d16',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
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
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  modalSectionLabel: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  modalNotes: {
    color: '#cbd5e1',
    backgroundColor: '#090d16',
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
    borderBottomColor: '#1e293b',
  },
  compDetailName: {
    color: '#f8fafc',
    fontSize: 12,
  },
  modalCloseBtn: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  modalCloseBtnText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
  },
});
