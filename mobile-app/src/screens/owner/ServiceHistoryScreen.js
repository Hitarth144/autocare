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

const FILTER_TABS = [
  { id: 'ALL', label: 'All Events' },
  { id: 'INSPECTIONS', label: 'Inspections' },
  { id: 'SERVICES', label: 'Services' },
];

export default function ServiceHistoryScreen() {
  const { user, selectedVehicleId, switchVehicle } = useAuth();
  const [filter, setFilter] = useState('ALL');
  const [, setRefreshKey] = useState(0);

  // Selected Detail Modals
  const [selectedInspection, setSelectedInspection] = useState(null);
  const [selectedService, setSelectedService] = useState(null);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const vehicles = user?.phone ? dataStore.getOwnerVehicles(user.phone) : [];
  const currentVehicleId = selectedVehicleId || (vehicles[0]?.id ?? null);
  const car = currentVehicleId ? dataStore.getVehicleById(currentVehicleId) : null;
  const timeline = currentVehicleId ? dataStore.getOwnerVehicleHistory(currentVehicleId, filter) : [];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Vehicle Service Passport</Text>
          <Text style={styles.subtitle}>
            Certified chronological timeline of physical inspections, workshop services, and repair invoices for {car?.regNumber || 'your car'}.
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

        {/* Filter Bar */}
        <View style={styles.filterBar}>
          {FILTER_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.filterPill, filter === tab.id && styles.filterPillActive]}
              onPress={() => setFilter(tab.id)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  filter === tab.id && styles.filterPillTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Timeline Events List */}
        {timeline.length > 0 ? (
          timeline.map((item, idx) => {
            const isInspection = item.type === 'INSPECTION';

            return (
              <TouchableOpacity
                key={`${item.type}-${item.id}`}
                style={[styles.card, isInspection ? styles.cardInsp : styles.cardSrv]}
                onPress={() => {
                  if (isInspection) setSelectedInspection(item);
                  else setSelectedService(item);
                }}
                activeOpacity={0.8}
              >
                {/* Card Header */}
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.tagRow}>
                      <Text
                        style={[
                          styles.typeTag,
                          isInspection ? styles.typeTagInsp : styles.typeTagSrv,
                        ]}
                      >
                        {isInspection ? '📋 Physical Inspection' : '🛠️ Workshop Service'}
                      </Text>
                      <Text style={styles.dateTag}>
                        {new Date(item.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                  </View>

                  {isInspection ? (
                    <View
                      style={[
                        styles.metricBadge,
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
                          styles.metricBadgeText,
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
                      <Text style={styles.metricBadgeSub}>Health</Text>
                    </View>
                  ) : (
                    <View style={styles.costBadge}>
                      <Text style={styles.costBadgeText}>
                        ₹{item.totalCost?.toLocaleString()}
                      </Text>
                      <Text style={styles.costBadgeSub}>Invoiced</Text>
                    </View>
                  )}
                </View>

                {/* Sub details */}
                <View style={styles.subDetailsRow}>
                  <Text style={styles.odoText}>
                    Odometer: {item.odometerKm ? `${item.odometerKm.toLocaleString()} km` : 'N/A'}
                  </Text>
                  <Text style={styles.mechanicText}>Serviced by: {item.mechanicName}</Text>
                </View>

                {/* Work / Notes snippet */}
                {isInspection && item.notes ? (
                  <Text style={styles.snippetText} numberOfLines={2}>
                    "{item.notes}"
                  </Text>
                ) : !isInspection && item.workPerformed ? (
                  <Text style={styles.snippetText} numberOfLines={2}>
                    {item.workPerformed}
                  </Text>
                ) : null}

                {/* Next due snippet for service */}
                {!isInspection && item.nextServiceDueDate && (
                  <View style={styles.nextDueBar}>
                    <Text style={styles.nextDueText}>
                      Next Service Due:{' '}
                      <Text style={{ color: '#f8fafc', fontWeight: '700' }}>
                        {new Date(item.nextServiceDueDate).toLocaleDateString('en-IN')}
                      </Text>
                      {item.nextServiceDueOdometerKm
                        ? ` or ${item.nextServiceDueOdometerKm.toLocaleString()} km`
                        : ''}
                    </Text>
                  </View>
                )}

                <View style={styles.tapToViewRow}>
                  <Text style={styles.tapToViewText}>
                    {isInspection ? 'View Certified Report ›' : 'View Itemized Invoice ›'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📜</Text>
            <Text style={styles.emptyTitle}>No Records Found</Text>
            <Text style={styles.emptyText}>
              No verified {filter === 'ALL' ? 'events' : filter.toLowerCase()} recorded for {car?.regNumber} yet.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* MODAL 1: INSPECTION REPORT DETAIL */}
      {selectedInspection && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Inspection Report</Text>
                  <Text style={styles.modalSub}>
                    {new Date(selectedInspection.date).toLocaleDateString('en-IN')} • Inspector {selectedInspection.mechanicName}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedInspection(null)}>
                  <Text style={styles.closeModalText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ marginTop: 10 }}>
                <View style={styles.metricSummaryBox}>
                  <View style={styles.metricSummaryCol}>
                    <Text style={styles.metricSummaryLabel}>Health Score</Text>
                    <Text style={styles.metricSummaryVal}>
                      {selectedInspection.overallHealth != null ? `${selectedInspection.overallHealth}/100` : 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.metricSummaryCol}>
                    <Text style={styles.metricSummaryLabel}>Coverage</Text>
                    <Text style={styles.metricSummaryVal}>{selectedInspection.coverage}%</Text>
                  </View>
                  <View style={styles.metricSummaryCol}>
                    <Text style={styles.metricSummaryLabel}>Odometer</Text>
                    <Text style={styles.metricSummaryVal}>{selectedInspection.odometerKm} km</Text>
                  </View>
                </View>

                {selectedInspection.notes ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.sectionLabel}>Mechanic Notes:</Text>
                    <Text style={styles.notesBox}>"{selectedInspection.notes}"</Text>
                  </View>
                ) : null}

                <Text style={[styles.sectionLabel, { marginTop: 14, marginBottom: 6 }]}>
                  8 Subsystem Inspection Results:
                </Text>
                {selectedInspection.components?.map((c, i) => (
                  <View key={i} style={styles.compRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.compRowName}>{c.name}</Text>
                      {c.readings ? (
                        <Text style={styles.compRowReadings} numberOfLines={1}>
                          {JSON.stringify(c.readings).replace(/["{}]/g, ' ')}
                        </Text>
                      ) : (
                        <Text style={styles.compRowReadings}>Not Tested</Text>
                      )}
                    </View>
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
                onPress={() => setSelectedInspection(null)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* MODAL 2: SERVICE RECORD DETAIL */}
      {selectedService && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedService.title}</Text>
                  <Text style={styles.modalSub}>
                    {new Date(selectedService.date).toLocaleDateString('en-IN')} • {selectedService.mechanicName}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedService(null)}>
                  <Text style={styles.closeModalText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ marginTop: 10 }}>
                <Text style={styles.sectionLabel}>Work Performed:</Text>
                <Text style={styles.notesBox}>{selectedService.workPerformed}</Text>

                <Text style={[styles.sectionLabel, { marginTop: 14, marginBottom: 6 }]}>
                  Parts Replaced ({selectedService.parts?.length || 0}):
                </Text>

                {selectedService.parts?.map((p, idx) => (
                  <View key={idx} style={styles.partItemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.partItemName}>{p.partName}</Text>
                      {p.partNumber ? (
                        <Text style={styles.partItemPN}>PN: {p.partNumber}</Text>
                      ) : null}
                      <Text style={styles.partItemQty}>
                        Qty: {p.quantity} × ₹{p.unitCost}
                      </Text>
                    </View>
                    <Text style={styles.partItemTotal}>₹{p.lineTotal?.toLocaleString()}</Text>
                  </View>
                ))}

                {/* Financial Summary */}
                <View style={styles.costBox}>
                  <View style={styles.costRow}>
                    <Text style={styles.costLabel}>Parts Subtotal:</Text>
                    <Text style={styles.costVal}>₹{selectedService.partsCost?.toLocaleString()}</Text>
                  </View>
                  <View style={styles.costRow}>
                    <Text style={styles.costLabel}>Labour Charges:</Text>
                    <Text style={styles.costVal}>₹{selectedService.labourCost?.toLocaleString()}</Text>
                  </View>
                  <View style={styles.costDivider} />
                  <View style={styles.costRow}>
                    <Text style={styles.grandCostLabel}>Total Invoice Amount:</Text>
                    <Text style={styles.grandCostVal}>
                      ₹{selectedService.totalCost?.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {selectedService.remarks ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.sectionLabel}>Mechanic Remarks:</Text>
                    <Text style={styles.notesBox}>{selectedService.remarks}</Text>
                  </View>
                ) : null}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedService(null)}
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
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  cardInsp: {
    borderLeftWidth: 3,
    borderLeftColor: '#38bdf8',
  },
  cardSrv: {
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  typeTag: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  typeTagInsp: {
    color: '#38bdf8',
  },
  typeTagSrv: {
    color: colors.accent,
  },
  dateTag: {
    fontSize: 10,
    color: '#64748b',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
  },
  metricBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    backgroundColor: '#090d16',
  },
  metricBadgeText: {
    fontSize: 13,
    fontWeight: '900',
  },
  metricBadgeSub: {
    fontSize: 8,
    color: '#64748b',
    textTransform: 'uppercase',
  },
  costBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  costBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.success,
  },
  costBadgeSub: {
    fontSize: 8,
    color: '#64748b',
    textTransform: 'uppercase',
  },
  subDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  odoText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  mechanicText: {
    fontSize: 11,
    color: '#64748b',
  },
  snippetText: {
    fontSize: 11,
    color: '#cbd5e1',
    marginTop: 6,
    lineHeight: 16,
  },
  nextDueBar: {
    backgroundColor: '#090d16',
    padding: 6,
    borderRadius: 6,
    marginTop: 8,
  },
  nextDueText: {
    fontSize: 10,
    color: '#94a3b8',
  },
  tapToViewRow: {
    marginTop: 8,
    alignItems: 'flex-end',
  },
  tapToViewText: {
    fontSize: 10,
    color: '#38bdf8',
    fontWeight: '700',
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
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f8fafc',
  },
  modalSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  closeModalText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#94a3b8',
  },
  metricSummaryBox: {
    flexDirection: 'row',
    backgroundColor: '#090d16',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    justifyContent: 'space-around',
  },
  metricSummaryCol: {
    alignItems: 'center',
  },
  metricSummaryLabel: {
    fontSize: 10,
    color: '#64748b',
  },
  metricSummaryVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#38bdf8',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
    textTransform: 'uppercase',
  },
  notesBox: {
    backgroundColor: '#090d16',
    padding: 10,
    borderRadius: 8,
    fontSize: 12,
    color: '#cbd5e1',
    marginTop: 4,
    lineHeight: 16,
  },
  compRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  compRowName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f8fafc',
  },
  compRowReadings: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1,
  },
  partItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  partItemName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f8fafc',
  },
  partItemPN: {
    fontSize: 10,
    color: '#64748b',
  },
  partItemQty: {
    fontSize: 10,
    color: '#38bdf8',
    marginTop: 2,
  },
  partItemTotal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f8fafc',
  },
  costBox: {
    backgroundColor: '#090d16',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  costLabel: {
    fontSize: 11,
    color: '#94a3b8',
  },
  costVal: {
    fontSize: 12,
    color: '#f8fafc',
    fontWeight: '600',
  },
  costDivider: {
    height: 1,
    backgroundColor: '#1e293b',
    marginVertical: 4,
  },
  grandCostLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#f8fafc',
  },
  grandCostVal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.accent,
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
