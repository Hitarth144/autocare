import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Modal,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { dataStore } from '../../services/dataStore';

const FILTER_TABS = [
  { id: 'ALL', label: 'All Records' },
  { id: 'SERVICES', label: 'Services' },
  { id: 'INSPECTIONS', label: 'Inspections' },
];

export default function ServicePassportScreen() {
  const { user, selectedVehicleId } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [filter, setFilter] = useState('ALL');
  const [, setRefreshKey] = useState(0);

  // Selected Detail Modals
  const [selectedService, setSelectedService] = useState(null);
  const [selectedInspection, setSelectedInspection] = useState(null);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const vehicles = user?.phone ? dataStore.getOwnerVehicles(user.phone) : [];
  const currentVehicleId = selectedVehicleId || (vehicles[0]?.id ?? null);
  const car = currentVehicleId ? dataStore.getVehicleById(currentVehicleId) : null;
  const timeline = currentVehicleId
    ? dataStore.getOwnerVehicleHistory(currentVehicleId, filter)
    : [];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.eyebrow}>DIGITAL SERVICE PASSPORT</Text>
          <Text style={styles.title}>Service & Inspection History</Text>
        </View>
        {car && (
          <View style={styles.vehicleBadge}>
            <Text style={styles.vehicleBadgeReg}>{car.regNumber}</Text>
            <Text style={styles.vehicleBadgeModel} numberOfLines={1}>
              {car.model}
            </Text>
          </View>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.filterPill, filter === tab.id && styles.filterPillActive]}
            onPress={() => setFilter(tab.id)}
            activeOpacity={0.8}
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

      {/* Timeline List */}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {timeline.length > 0 ? (
          timeline.map((item) => {
            const isInspection = item.type === 'INSPECTION';
            const formattedDate = new Date(item.date).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.eventCard,
                  isInspection ? styles.inspectionCard : styles.serviceCard,
                ]}
                onPress={() => {
                  if (isInspection) setSelectedInspection(item);
                  else setSelectedService(item);
                }}
                activeOpacity={0.75}
              >
                {/* Event Card Header */}
                <View style={styles.eventCardHeader}>
                  <View style={styles.typeBadgeRow}>
                    <View
                      style={[
                        styles.eventTypeTag,
                        isInspection ? styles.inspectionTag : styles.serviceTag,
                      ]}
                    >
                        <Text
                          style={[
                            styles.eventTypeTagText,
                            isInspection
                              ? { color: colors.primaryLight }
                              : { color: colors.successText },
                          ]}
                        >
                        {isInspection ? '📋 INSPECTION' : '🔧 WORKSHOP SERVICE'}
                      </Text>
                    </View>
                    {item.status && item.status !== 'FINALIZED' && (
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillText}>{item.status}</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.eventDate}>{formattedDate}</Text>
                </View>

                {/* Event Title & Subtitle */}
                <Text style={styles.eventTitle}>{item.title}</Text>

                {/* Cost or Health Metric Callout */}
                <View style={styles.metricCalloutRow}>
                  {isInspection ? (
                    <View style={styles.scoreRow}>
                      <Text style={styles.scoreLabel}>Health Score:</Text>
                      <Text
                        style={[
                          styles.scoreVal,
                          item.overallHealth >= 80
                            ? { color: colors.success }
                            : item.overallHealth >= 60
                            ? { color: colors.warning }
                            : { color: colors.danger },
                        ]}
                      >
                        {item.overallHealth != null ? `${item.overallHealth}%` : 'Partial'}
                      </Text>
                      <Text style={styles.coverageText}>({item.coverage}% Verified)</Text>
                    </View>
                  ) : (
                    <View style={styles.costRow}>
                      <Text style={styles.costLabel}>Total Invoiced Bill:</Text>
                      <Text style={styles.costVal}>
                        ₹{(item.totalCost ?? 0).toLocaleString()}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Sub details: Odometer & Technician */}
                <View style={styles.subMetaRow}>
                  <Text style={styles.subMetaText}>
                    ⏱ {item.odometerKm ? `${item.odometerKm.toLocaleString()} km` : 'N/A'}
                  </Text>
                  <Text style={styles.subMetaText}>
                    👤 {item.mechanicName || 'Technician'}
                  </Text>
                </View>

                {/* Preview note / parts replaced */}
                {isInspection && item.notes ? (
                  <Text style={styles.previewNote} numberOfLines={2}>
                    "{item.notes}"
                  </Text>
                ) : !isInspection && item.parts && item.parts.length > 0 ? (
                  <View style={styles.partsSnippetBox}>
                    <Text style={styles.partsSnippetTitle}>
                      {item.parts.length} part{item.parts.length !== 1 ? 's' : ''} replaced:
                    </Text>
                    <Text style={styles.partsSnippetList} numberOfLines={1}>
                      {item.parts.map((p) => p.partName).join(', ')}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.tapDetailsText}>
                    {isInspection ? 'View inspection certificate ›' : 'View itemized invoice breakdown ›'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📜</Text>
            <Text style={styles.emptyTitle}>No Records Found</Text>
            <Text style={styles.emptySub}>
              Certified multi-point inspections and workshop repair invoices for this vehicle will appear here in chronological order.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ========================================================= */}
      {/* MODAL 1: ITEMIZED SERVICE INVOICE & PARTS BREAKDOWN       */}
      {/* ========================================================= */}
      {selectedService && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '88%' }]}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedService.title}</Text>
                  <Text style={styles.modalSub}>
                    {new Date(selectedService.date).toLocaleDateString('en-IN')} • By{' '}
                    {selectedService.mechanicName || 'Technician'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedService(null)}
                  style={styles.modalCloseBtn}
                >
                  <Text style={styles.modalCloseIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                {/* Work Summary */}
                <View style={styles.workBox}>
                  <Text style={styles.boxLabel}>WORK PERFORMED</Text>
                  <Text style={styles.boxText}>
                    {selectedService.workPerformed || 'Standard maintenance performed.'}
                  </Text>
                  {selectedService.remarks ? (
                    <Text style={styles.remarksText}>
                      Remarks: {selectedService.remarks}
                    </Text>
                  ) : null}
                </View>

                {/* Itemized Parts Replaced Table */}
                <Text style={[styles.modalSectionLabel, { marginTop: 14 }]}>
                  Itemized Parts Replaced
                </Text>
                {selectedService.parts && selectedService.parts.length > 0 ? (
                  <View style={styles.partsTable}>
                    {selectedService.parts.map((p, idx) => (
                      <View key={idx} style={styles.partTableRow}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={styles.partNameText}>{p.partName}</Text>
                          {p.partNumber ? (
                            <Text style={styles.partNumText}>#{p.partNumber}</Text>
                          ) : null}
                          <Text style={styles.partQtyText}>
                            Qty: {p.quantity} × ₹{(p.unitCost ?? 0).toLocaleString()}
                          </Text>
                        </View>
                        <Text style={styles.partLineTotal}>
                          ₹{(p.lineTotal ?? (p.quantity * (p.unitCost || 0))).toLocaleString()}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.noPartsBox}>
                    <Text style={styles.noPartsText}>
                      No replacement parts billed for this service.
                    </Text>
                  </View>
                )}

                {/* Invoiced Billing Totals Breakdown */}
                <Text style={[styles.modalSectionLabel, { marginTop: 14 }]}>
                  Billing Summary (INR)
                </Text>
                <View style={styles.billingCard}>
                  <View style={styles.billRow}>
                    <Text style={styles.billKey}>Parts Subtotal:</Text>
                    <Text style={styles.billVal}>
                      ₹{(selectedService.partsCost ?? 0).toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.billRow}>
                    <Text style={styles.billKey}>Labour Charges:</Text>
                    <Text style={styles.billVal}>
                      ₹{(selectedService.labourCost ?? 0).toLocaleString()}
                    </Text>
                  </View>
                  <View style={[styles.billRow, styles.grandTotalRow]}>
                    <Text style={styles.grandTotalKey}>GRAND TOTAL INVOICED:</Text>
                    <Text style={styles.grandTotalVal}>
                      ₹{(selectedService.totalCost ?? 0).toLocaleString()}
                    </Text>
                  </View>
                </View>

                {/* Next Service Due Target */}
                {selectedService.nextServiceDueDate || selectedService.nextServiceDueOdometerKm ? (
                  <View style={styles.nextDueCard}>
                    <Text style={styles.boxLabel}>NEXT SERVICE TARGET</Text>
                    {selectedService.nextServiceDueDate ? (
                      <Text style={styles.nextDueText}>
                        📅 Date: {new Date(selectedService.nextServiceDueDate).toLocaleDateString('en-IN')}
                      </Text>
                    ) : null}
                    {selectedService.nextServiceDueOdometerKm ? (
                      <Text style={styles.nextDueText}>
                        ⏱ Mileage: {selectedService.nextServiceDueOdometerKm.toLocaleString()} km
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalDoneBtn}
                onPress={() => setSelectedService(null)}
              >
                <Text style={styles.modalDoneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: INSPECTION CERTIFICATE BREAKDOWN                 */}
      {/* ========================================================= */}
      {selectedInspection && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '88%' }]}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Certified Inspection Report</Text>
                  <Text style={styles.modalSub}>
                    {new Date(selectedInspection.date).toLocaleDateString('en-IN')} • By{' '}
                    {selectedInspection.mechanicName || 'Technician'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedInspection(null)}
                  style={styles.modalCloseBtn}
                >
                  <Text style={styles.modalCloseIcon}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                <View style={styles.certSummaryCard}>
                  <Text style={styles.certTitle}>Multi-Point Physical Assessment</Text>
                  <Text style={styles.certScore}>
                    Health Score:{' '}
                    <Text style={{ color: colors.successText, fontWeight: '900' }}>
                      {selectedInspection.overallHealth != null
                        ? `${selectedInspection.overallHealth}/100`
                        : 'Partial'}
                    </Text>
                  </Text>
                  <Text style={styles.certMeta}>
                    Odometer: {selectedInspection.odometerKm ? `${selectedInspection.odometerKm.toLocaleString()} km` : 'N/A'} • Coverage: {selectedInspection.coverage}%
                  </Text>
                  {selectedInspection.notes ? (
                    <Text style={styles.certNotes}>
                      "{selectedInspection.notes}"
                    </Text>
                  ) : null}
                </View>

                <Text style={[styles.modalSectionLabel, { marginTop: 14 }]}>
                  All 8 Subsystem Evaluations
                </Text>
                {selectedInspection.components?.map((c, i) => (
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

              <TouchableOpacity
                style={styles.modalDoneBtn}
                onPress={() => setSelectedInspection(null)}
              >
                <Text style={styles.modalDoneBtnText}>Done</Text>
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
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 8,
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    headerLeft: {
      flex: 1,
      paddingRight: 10,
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
    vehicleBadge: {
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
      alignItems: 'flex-end',
    },
    vehicleBadgeReg: {
      fontSize: 11,
      fontWeight: '900',
      color: colors.primaryLight,
    },
    vehicleBadgeModel: {
      fontSize: 10,
      color: colors.textMuted,
      maxWidth: 90,
    },
    filterBar: {
      flexDirection: 'row',
      paddingHorizontal: 16,
      paddingVertical: 10,
      gap: 8,
    },
    filterPill: {
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    filterPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterPillText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textMuted,
    },
    filterPillTextActive: {
      color: '#ffffff',
    },
    scroll: {
      paddingHorizontal: 16,
      paddingBottom: 24,
    },
    eventCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
    },
    inspectionCard: {
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    serviceCard: {
      borderLeftWidth: 3,
      borderLeftColor: colors.success,
    },
    eventCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    typeBadgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    eventTypeTag: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 4,
    },
    inspectionTag: {
      backgroundColor: colors.primarySoft,
    },
    serviceTag: {
      backgroundColor: colors.successSoft,
    },
    eventTypeTagText: {
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.5,
    },
    statusPill: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    statusPillText: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.textMuted,
    },
    eventDate: {
      fontSize: 11,
      color: colors.textMuted,
    },
    eventTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 6,
    },
    metricCalloutRow: {
      marginVertical: 4,
    },
    scoreRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    scoreLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    scoreVal: {
      fontSize: 14,
      fontWeight: '900',
    },
    coverageText: {
      fontSize: 11,
      color: colors.textMuted,
    },
    costRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    costLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    costVal: {
      fontSize: 16,
      fontWeight: '900',
      color: colors.successText,
    },
    subMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      marginTop: 6,
    },
    subMetaText: {
      fontSize: 11,
      color: colors.textMuted,
    },
    previewNote: {
      fontSize: 11,
      fontStyle: 'italic',
      color: colors.textMuted,
      marginTop: 6,
      lineHeight: 15,
    },
    partsSnippetBox: {
      marginTop: 6,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 6,
      padding: 6,
    },
    partsSnippetTitle: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    partsSnippetList: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 1,
    },
    cardFooter: {
      marginTop: 10,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    tapDetailsText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primaryLight,
    },
    emptyContainer: {
      alignItems: 'center',
      padding: 40,
      marginTop: 60,
    },
    emptyIcon: {
      fontSize: 44,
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

    // Modal common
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
    },
    modalHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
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
    modalCloseBtn: {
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
    workBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    boxLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.6,
      marginBottom: 4,
    },
    boxText: {
      fontSize: 12,
      color: colors.text,
      lineHeight: 18,
    },
    remarksText: {
      fontSize: 11,
      fontStyle: 'italic',
      color: colors.textMuted,
      marginTop: 6,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    partsTable: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      overflow: 'hidden',
    },
    partTableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    partNameText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    partNumText: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 1,
    },
    partQtyText: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
    },
    partLineTotal: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.primaryLight,
    },
    noPartsBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
    },
    noPartsText: {
      fontSize: 11,
      color: colors.textMuted,
    },
    billingCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      gap: 8,
    },
    billRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    billKey: {
      fontSize: 12,
      color: colors.textMuted,
    },
    billVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    grandTotalRow: {
      marginTop: 4,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.cardBorder,
    },
    grandTotalKey: {
      fontSize: 12,
      fontWeight: '900',
      color: colors.text,
    },
    grandTotalVal: {
      fontSize: 16,
      fontWeight: '900',
      color: colors.successText,
    },
    nextDueCard: {
      marginTop: 14,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    nextDueText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: 2,
    },
    modalDoneBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalDoneBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.onPrimary,
    },

    // Cert modal specifics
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
  });
