import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';

const ALERT_FILTERS = [
  { id: 'ALL', label: 'All Alerts' },
  { id: 'UNREAD', label: 'Unread' },
  { id: 'CRITICAL', label: 'Critical' },
];

export default function NotificationsScreen() {
  const { user, selectedVehicleId, switchVehicle } = useAuth();
  const [filter, setFilter] = useState('ALL');
  const [, setRefreshKey] = useState(0);

  // Selected Detail Modal
  const [selectedAlert, setSelectedAlert] = useState(null);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const vehicles = user?.phone ? dataStore.getOwnerVehicles(user.phone) : [];
  const currentVehicleId = selectedVehicleId || (vehicles[0]?.id ?? null);
  const car = currentVehicleId ? dataStore.getVehicleById(currentVehicleId) : null;
  const alerts = currentVehicleId ? dataStore.getOwnerVehicleAlerts(currentVehicleId, filter) : [];

  const handleMarkAllRead = () => {
    if (currentVehicleId) {
      dataStore.markAllAlertsRead(currentVehicleId);
      Alert.alert('Updated', 'All notifications marked as read.');
    }
  };

  const handleOpenAlert = (alert) => {
    dataStore.markAlertRead(alert.id);
    setSelectedAlert(alert);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Safety & Service Alerts</Text>
            <Text style={styles.subtitle}>
              Real-time notices and critical advisories for {car?.regNumber || 'your vehicle'}.
            </Text>
          </View>
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markRead}>Mark all read</Text>
          </TouchableOpacity>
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

        {/* Filter Bar */}
        <View style={styles.filterBar}>
          {ALERT_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.filterPill, filter === f.id && styles.filterPillActive]}
              onPress={() => setFilter(f.id)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  filter === f.id && styles.filterPillTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Alerts List */}
        {alerts.length > 0 ? (
          alerts.map((n) => {
            const isCrit = n.severity === 'CRITICAL';
            const isWarn = n.severity === 'WARNING';

            return (
              <TouchableOpacity
                key={n.id}
                style={[
                  styles.card,
                  isCrit && styles.cardCritical,
                  isWarn && styles.cardWarning,
                  !n.read && styles.cardUnread,
                ]}
                onPress={() => handleOpenAlert(n)}
                activeOpacity={0.8}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.tagRow}>
                      <View
                        style={[
                          styles.severityBadge,
                          isCrit
                            ? styles.badgeCrit
                            : isWarn
                            ? styles.badgeWarn
                            : styles.badgeInfo,
                        ]}
                      >
                        <Text
                          style={[
                            styles.severityText,
                            isCrit
                              ? { color: colors.danger }
                              : isWarn
                              ? { color: colors.warning }
                              : { color: colors.primaryLight },
                          ]}
                        >
                          {n.severity}
                        </Text>
                      </View>
                      <Text style={styles.timeText}>{n.time || 'Recent'}</Text>
                    </View>
                    <Text style={styles.cardTitle}>{n.title}</Text>
                  </View>

                  {!n.read && <View style={styles.unreadDot} />}
                </View>

                <Text style={styles.cardBody} numberOfLines={2}>
                  {n.body}
                </Text>

                <View style={styles.tapDetailsRow}>
                  <Text style={styles.tapDetailsText}>Tap to view advisory & action ›</Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyTitle}>No {filter === 'ALL' ? '' : filter.toLowerCase()} alerts</Text>
            <Text style={styles.emptyText}>
              All mechanical systems and scheduled service notifications for {car?.regNumber} are clear.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ALERT ADVISORY DETAIL MODAL */}
      {selectedAlert && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.modalSeverity,
                      selectedAlert.severity === 'CRITICAL' && { color: colors.danger },
                    ]}
                  >
                    {selectedAlert.severity} ALERT
                  </Text>
                  <Text style={styles.modalTitle}>{selectedAlert.title}</Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedAlert(null)}>
                  <Text style={styles.closeModalText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ marginTop: 10, maxHeight: 340 }}>
                <Text style={styles.sectionLabel}>Advisory Description:</Text>
                <View style={styles.descBox}>
                  <Text style={styles.descText}>{selectedAlert.body}</Text>
                </View>

                {selectedAlert.actionRequired && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={[styles.sectionLabel, { color: colors.danger }]}>
                      Recommended Action:
                    </Text>
                    <View style={styles.actionBox}>
                      <Text style={styles.actionText}>{selectedAlert.actionRequired}</Text>
                    </View>
                  </View>
                )}

                <View style={styles.metaBox}>
                  <Text style={styles.metaText}>
                    Target Vehicle: {car?.regNumber} ({car?.manufacturer} {car?.model})
                  </Text>
                  <Text style={styles.metaText}>
                    Date Flagged: {new Date(selectedAlert.date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedAlert(null)}
              >
                <Text style={styles.modalCloseBtnText}>Acknowledge & Close</Text>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  markRead: {
    fontSize: 11,
    color: '#38bdf8',
    fontWeight: '700',
    paddingTop: 4,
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
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 10,
  },
  cardCritical: {
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
  },
  cardWarning: {
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  cardUnread: {
    backgroundColor: '#131e36',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  severityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeCrit: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderColor: colors.danger,
  },
  badgeWarn: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: colors.warning,
  },
  badgeInfo: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderColor: colors.primary,
  },
  severityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  timeText: {
    fontSize: 10,
    color: '#64748b',
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#f8fafc',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#38bdf8',
    marginTop: 4,
  },
  cardBody: {
    fontSize: 11,
    color: '#cbd5e1',
    lineHeight: 16,
    marginTop: 2,
  },
  tapDetailsRow: {
    marginTop: 6,
    alignItems: 'flex-end',
  },
  tapDetailsText: {
    fontSize: 10,
    color: '#38bdf8',
    fontWeight: '600',
  },
  empty: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
  },
  emptyText: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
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
    alignItems: 'flex-start',
  },
  modalSeverity: {
    fontSize: 10,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 0.5,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#f8fafc',
    marginTop: 2,
  },
  closeModalText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#94a3b8',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  descBox: {
    backgroundColor: '#090d16',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  descText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
  },
  actionBox: {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  actionText: {
    fontSize: 12,
    color: '#f8fafc',
    fontWeight: '600',
    lineHeight: 17,
  },
  metaBox: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  metaText: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  modalCloseBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalCloseBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
