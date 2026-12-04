import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';
import { AppIcon, Header } from '../../components/ui';

const PRIORITY_TABS = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export default function RecommendationsScreen() {
  const { user, selectedVehicleId, switchVehicle } = useAuth();
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const vehicles = user?.phone ? dataStore.getOwnerVehicles(user.phone) : [];
  const currentVehicleId = selectedVehicleId || (vehicles[0]?.id ?? null);
  const car = currentVehicleId ? dataStore.getVehicleById(currentVehicleId) : null;
  const tips = currentVehicleId ? dataStore.getOwnerVehicleTips(currentVehicleId, priorityFilter) : [];

  const handleToggleCompleted = (tip) => {
    dataStore.toggleTipCompleted(tip.id);
    Alert.alert(
      tip.status === 'COMPLETED' ? 'Marked as Pending' : 'Action Completed',
      `"${tip.title}" updated.`
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <Header eyebrow="PERSONALIZED TIPS" title="Maintenance tips" subtitle={`Actions based on ${car?.regNumber || 'your vehicle'}'s inspection results and service schedule.`} />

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

        {/* Priority Filter Bar */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {PRIORITY_TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.filterPill, priorityFilter === tab && styles.filterPillActive]}
              onPress={() => setPriorityFilter(tab)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  priorityFilter === tab && styles.filterPillTextActive,
                ]}
              >
                {tab === 'ALL' ? 'All Tips' : `${tab} Priority`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Recommendations List */}
        {tips.length > 0 ? (
          tips.map((rec) => {
            const isCompleted = rec.status === 'COMPLETED';
            const isCritical = rec.priority === 'CRITICAL';
            const isHigh = rec.priority === 'HIGH';

            return (
              <View
                key={rec.id}
                style={[
                  styles.card,
                  isCritical && styles.cardCritical,
                  isHigh && styles.cardHigh,
                  isCompleted && styles.cardCompleted,
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.sourceTagRow}>
                      <Text style={styles.componentTag}>{rec.component}</Text>
                      <Text style={styles.sourceTag}>• {rec.sourceLabel}</Text>
                    </View>
                    <Text
                      style={[
                        styles.cardTitle,
                        isCompleted && styles.textCompleted,
                      ]}
                    >
                      {rec.title}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.priorityBadge,
                      isCritical
                        ? styles.priorityCritical
                        : isHigh
                        ? styles.priorityHigh
                        : styles.priorityMedium,
                    ]}
                  >
                    <Text
                      style={[
                        styles.priorityText,
                        isCritical
                          ? { color: colors.danger }
                          : isHigh
                          ? { color: colors.warning }
                          : { color: colors.primaryLight },
                      ]}
                    >
                      {rec.priority}
                    </Text>
                  </View>
                </View>

                {/* Explanation */}
                <Text style={styles.explanationText}>{rec.simpleExplanation}</Text>

                {/* Why It Matters Callout */}
                <View style={styles.whyMattersBox}>
                  <Text style={styles.whyMattersLabel}>Why this matters:</Text>
                  <Text style={styles.whyMattersText}>{rec.whyItMatters}</Text>
                </View>

                {/* Recommended Action */}
                <View style={styles.actionBox}>
                  <Text style={styles.actionLabel}>Recommended Workshop Action:</Text>
                  <Text style={styles.actionText}>{rec.recommendedAction}</Text>
                </View>

                {/* Timeframe & Status Toggle */}
                <View style={styles.bottomRow}>
                  <View style={styles.timeframeBox}>
                    <AppIcon name="timer-outline" size={17} color={colors.textMuted} />
                    <Text style={styles.timeframeText}>Timeframe: {rec.timeframe}</Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.statusToggleBtn, isCompleted && styles.statusToggleBtnDone]}
                    onPress={() => handleToggleCompleted(rec)}
                  >
                    <Text
                      style={[
                        styles.statusToggleText,
                        isCompleted && styles.statusToggleTextDone,
                      ]}
                    >
                      {isCompleted ? 'Completed' : 'Mark Done'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.empty}>
            <AppIcon name="shield-check-outline" size={27} color={colors.primary} />
            <Text style={styles.emptyTitle}>No Recommendations Matching "{priorityFilter}"</Text>
            <Text style={styles.emptyText}>
              All scheduled maintenance and verified physical components for {car?.regNumber} are in good standing.
            </Text>
          </View>
        )}

        {/* Disclaimer Note */}
        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerText}>
            * Recommendations are derived empirically from physical inspection readings and general periodic service intervals. They are intended as preventative advisory guidelines and do not replace personalized manufacturer service bulletin checks.
          </Text>
        </View>
      </ScrollView>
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
  filterScroll: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  filterPill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: '#1d4ed8',
  },
  filterPillText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#fff',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  cardCritical: {
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    backgroundColor: 'rgba(244, 63, 94, 0.06)',
  },
  cardHigh: {
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  cardCompleted: {
    opacity: 0.6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  sourceTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  componentTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1d4ed8',
    textTransform: 'uppercase',
  },
  sourceTag: {
    fontSize: 10,
    color: '#64748b',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  textCompleted: {
    textDecorationLine: 'line-through',
    color: '#64748b',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityCritical: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderColor: colors.danger,
  },
  priorityHigh: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: colors.warning,
  },
  priorityMedium: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderColor: colors.primary,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  explanationText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
  },
  whyMattersBox: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  whyMattersLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  whyMattersText: {
    fontSize: 11,
    color: '#cbd5e1',
    lineHeight: 15,
  },
  actionBox: {
    marginTop: 8,
  },
  actionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1d4ed8',
    textTransform: 'uppercase',
  },
  actionText: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  timeframeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clockIcon: {
    fontSize: 12,
  },
  timeframeText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  statusToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#e2e8f0',
  },
  statusToggleBtnDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  statusToggleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  statusToggleTextDone: {
    color: colors.success,
  },
  empty: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 16,
  },
  disclaimerBox: {
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 10,
  },
  disclaimerText: {
    fontSize: 9,
    color: '#64748b',
    lineHeight: 14,
    fontStyle: 'italic',
  },
});
