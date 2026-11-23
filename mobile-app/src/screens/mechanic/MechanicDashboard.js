import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';

export default function MechanicDashboard({ navigation }) {
  const { user, logout } = useAuth();
  const mechanicCode = user?.mechanicId || user?.code || '1001';
  const [, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const stats = dataStore.getDashboardStats();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header with 4-Digit Mechanic Code */}
        <View style={styles.header}>
          <View>
            <Text style={styles.badgeLabel}>CERTIFIED TECHNICIAN</Text>
            <Text style={styles.mechanicName}>{user?.name || 'Technician'}</Text>
            <View style={styles.idPill}>
              <Text style={styles.idText}>Technician Code: #{mechanicCode}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {/* Live Workshop KPI Metrics Grid */}
        <View style={styles.statsCard}>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={styles.statNum}>{stats.todayCompleted}</Text>
              <Text style={styles.statLabel}>Completed Today</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.warning }]}>
                {stats.inProgressCount}
              </Text>
              <Text style={styles.statLabel}>Drafts In Progress</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.danger }]}>
                {stats.criticalAlertsCount}
              </Text>
              <Text style={styles.statLabel}>Critical Hazards</Text>
            </View>
          </View>
        </View>

        {/* Critical Safety Hazard Notice (if any) */}
        {stats.criticalAlerts.length > 0 && (
          <View style={styles.hazardBanner}>
            <View style={styles.hazardHeader}>
              <Text style={styles.hazardIcon}>⚠️</Text>
              <Text style={styles.hazardTitle}>
                {stats.criticalAlerts.length} Urgent Safety {stats.criticalAlerts.length === 1 ? 'Alert' : 'Alerts'}
              </Text>
            </View>
            {stats.criticalAlerts.slice(0, 2).map((alt, idx) => (
              <View key={idx} style={styles.hazardItem}>
                <Text style={styles.hazardRegText}>
                  {alt.regNumber} ({alt.component})
                </Text>
                <Text style={styles.hazardDescText}>{alt.title}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Quick Operations Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <View style={styles.quickActionGrid}>
          <TouchableOpacity
            style={[styles.quickBtn, styles.quickBtnPrimary]}
            onPress={() => navigation.navigate('InspectionWizard')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickIcon}>📋</Text>
            <Text style={styles.quickTitle}>Start Inspection</Text>
            <Text style={styles.quickSub}>8 System Check</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation.navigate('VehicleSearch')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickIcon}>🔍</Text>
            <Text style={styles.quickTitle}>Search Vehicle</Text>
            <Text style={styles.quickSub}>Registry & Passports</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.quickActionGrid, { marginTop: 10 }]}>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation.navigate('RegisterVehicle')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickIcon}>🚗</Text>
            <Text style={styles.quickTitle}>Register Car</Text>
            <Text style={styles.quickSub}>Add to Registry</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation.navigate('AddService')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickIcon}>🛠️</Text>
            <Text style={styles.quickTitle}>Add Service</Text>
            <Text style={styles.quickSub}>Parts & Labour Log</Text>
          </TouchableOpacity>
        </View>

        {/* Pending Drafts (Resume capability) */}
        {stats.pendingDrafts.length > 0 && (
          <View style={{ marginTop: 20 }}>
            <Text style={styles.sectionTitle}>
              Pending Drafts ({stats.pendingDrafts.length})
            </Text>
            {stats.pendingDrafts.map((draft) => (
              <TouchableOpacity
                key={draft.id}
                style={styles.draftCard}
                onPress={() => {
                  if (draft.type === 'INSPECTION') {
                    navigation.navigate('InspectionWizard', {
                      vehicleId: draft.vehicleId,
                      draftId: draft.id,
                    });
                  } else {
                    navigation.navigate('AddService', {
                      vehicleId: draft.vehicleId,
                    });
                  }
                }}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.draftTopRow}>
                    <Text style={styles.draftTypeBadge}>
                      {draft.type === 'INSPECTION' ? 'INSPECTION DRAFT' : 'SERVICE DRAFT'}
                    </Text>
                    <Text style={styles.draftTime}>
                      {new Date(draft.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <Text style={styles.draftRegText}>{draft.regNumber}</Text>
                  <Text style={styles.draftSub}>
                    {draft.type === 'INSPECTION'
                      ? `Coverage: ${draft.coverage || 0}% completed`
                      : draft.serviceType}
                  </Text>
                </View>
                <Text style={styles.resumeArrow}>Resume →</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Vehicles (Direct Profile access) */}
        <View style={{ marginTop: 20 }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Recent Vehicles</Text>
            <TouchableOpacity onPress={() => navigation.navigate('VehicleSearch')}>
              <Text style={styles.viewAllText}>View All ({stats.recentVehicles.length}) ›</Text>
            </TouchableOpacity>
          </View>

          {stats.recentVehicles.map((car) => {
            const inspections = dataStore.getInspections({ vehicleId: car.id });
            const latest = inspections[0];

            return (
              <TouchableOpacity
                key={car.id}
                style={styles.vehicleRowCard}
                onPress={() =>
                  navigation.navigate('VehicleProfile', { vehicleId: car.id })
                }
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.vehReg}>{car.regNumber}</Text>
                  <Text style={styles.vehModel}>
                    {car.manufacturer} {car.model} • {car.ownerName}
                  </Text>
                  <Text style={styles.vehOdo}>{car.odometerKm.toLocaleString()} km</Text>
                </View>
                <View style={styles.vehRight}>
                  {latest?.overallHealth != null ? (
                    <Text
                      style={[
                        styles.healthText,
                        {
                          color:
                            latest.overallHealth >= 80
                              ? colors.success
                              : latest.overallHealth >= 50
                              ? colors.warning
                              : colors.danger,
                        },
                      ]}
                    >
                      {latest.overallHealth}%
                    </Text>
                  ) : (
                    <Text style={styles.uninspectedText}>Uninspected</Text>
                  )}
                  <Text style={styles.profileLinkText}>Open Hub ›</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Recent Audit Trail Activity */}
        <View style={{ marginTop: 20 }}>
          <Text style={styles.sectionTitle}>Recent Workshop Activity</Text>
          <View style={styles.activityBox}>
            {stats.recentActivity.map((log) => (
              <View key={log.id} style={styles.activityRow}>
                <View style={styles.activityDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.activityDesc}>{log.description}</Text>
                  <Text style={styles.activityTime}>
                    {new Date(log.createdAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    • By {log.actorName}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingTop: 4,
  },
  badgeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 1,
  },
  mechanicName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f8fafc',
    marginTop: 2,
  },
  idPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#0284c718',
    borderWidth: 1,
    borderColor: '#0284c740',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 6,
  },
  idText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38bdf8',
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  logoutText: {
    fontSize: 11,
    color: '#f43f5e',
    fontWeight: '700',
  },
  statsCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#1e293b',
  },
  statNum: {
    fontSize: 22,
    fontWeight: '900',
    color: '#38bdf8',
  },
  statLabel: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
    textAlign: 'center',
  },
  hazardBanner: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  hazardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  hazardIcon: {
    fontSize: 18,
  },
  hazardTitle: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '800',
  },
  hazardItem: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(244, 63, 94, 0.2)',
    marginTop: 4,
  },
  hazardRegText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '700',
  },
  hazardDescText: {
    color: '#cbd5e1',
    fontSize: 11,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  viewAllText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '600',
  },
  quickActionGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  quickBtnPrimary: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderColor: '#0284c7',
  },
  quickIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  quickTitle: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '800',
  },
  quickSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  draftCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  draftTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  draftTypeBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    color: colors.accent,
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  draftTime: {
    color: '#64748b',
    fontSize: 10,
  },
  draftRegText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  draftSub: {
    color: '#94a3b8',
    fontSize: 11,
  },
  resumeArrow: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 8,
  },
  vehicleRowCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehReg: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  vehModel: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  vehOdo: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 1,
  },
  vehRight: {
    alignItems: 'flex-end',
  },
  healthText: {
    fontSize: 14,
    fontWeight: '800',
  },
  uninspectedText: {
    fontSize: 11,
    color: '#64748b',
  },
  profileLinkText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  activityBox: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 6,
    gap: 8,
  },
  activityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#38bdf8',
    marginTop: 5,
  },
  activityDesc: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '500',
  },
  activityTime: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 1,
  },
});
