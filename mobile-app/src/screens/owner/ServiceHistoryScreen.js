import React, { useState, useEffect } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';
import { AppIcon, Header, IconButton } from '../../components/ui';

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
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <Header eyebrow="SERVICE HISTORY" title="Vehicle history" subtitle={`Inspections, workshop services, and repairs for ${car?.regNumber || 'your car'}.`} />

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
                      <View style={[styles.typeTag, isInspection ? styles.typeTagInsp : styles.typeTagSrv, styles.typeTagRow]}>
                        <AppIcon name={isInspection ? 'clipboard-check-outline' : 'wrench-outline'} size={14} color={isInspection ? colors.primary : colors.textMuted} />
                        <Text style={styles.typeTagText}>{isInspection ? 'Physical Inspection' : 'Workshop Service'}</Text>
                      </View>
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
                      <Text style={{ color: '#0f172a', fontWeight: '700' }}>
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
            <AppIcon name="clipboard-text-clock-outline" size={26} color={colors.primary} />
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
                <IconButton name="close" accessibilityLabel="Close inspection record" onPress={() => setSelectedInspection(null)} />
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
                <IconButton name="close" accessibilityLabel="Close service record" onPress={() => setSelectedService(null)} />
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
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  cardInsp: {
    borderLeftWidth: 3,
    borderLeftColor: '#1d4ed8',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  typeTagInsp: {
    backgroundColor: '#EFF6FF',
  },
  typeTagSrv: {
    backgroundColor: '#F1F5F9',
  },
  typeTagText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    color: colors.text,
  },
  dateTag: {
    fontSize: 10,
    color: '#64748b',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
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
    borderTopColor: '#e2e8f0',
  },
  odoText: {
    fontSize: 11,
    color: '#64748b',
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
    backgroundColor: '#f8fafc',
    padding: 6,
    borderRadius: 6,
    marginTop: 8,
  },
  nextDueText: {
    fontSize: 10,
    color: '#64748b',
  },
  tapToViewRow: {
    marginTop: 8,
    alignItems: 'flex-end',
  },
  tapToViewText: {
    fontSize: 10,
    color: '#1d4ed8',
    fontWeight: '700',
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
  },
  metricSummaryBox: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    color: '#1d4ed8',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
    textTransform: 'uppercase',
  },
  notesBox: {
    backgroundColor: '#f8fafc',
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
    borderBottomColor: '#e2e8f0',
  },
  compRowName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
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
    borderBottomColor: '#e2e8f0',
  },
  partItemName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  partItemPN: {
    fontSize: 10,
    color: '#64748b',
  },
  partItemQty: {
    fontSize: 10,
    color: '#1d4ed8',
    marginTop: 2,
  },
  partItemTotal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  costBox: {
    backgroundColor: '#f8fafc',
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
    color: '#64748b',
  },
  costVal: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
  },
  costDivider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 4,
  },
  grandCostLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  grandCostVal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.accent,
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
