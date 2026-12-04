import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { colors } from '../../theme/colors';
import { dataStore, calculateServiceTotals } from '../../services/dataStore';
import { useAuth } from '../../context/AuthContext';
import { AppIcon } from '../../components/ui';

const SERVICE_TYPE_PRESETS = [
  'Periodic Scheduled Service',
  'Brake Overhaul & Fluid Flush',
  'Engine Oil & Filter Change',
  'Suspension Overhaul & Bushing',
  'Cooling System Flush & Hose Replacement',
  'Battery & Electrical Repair',
  'Transmission Fluid Service',
  'General Diagnosis & Repair',
];

export default function AddServiceScreen({ route, navigation }) {
  const { user } = useAuth();
  const initialVehicleId = route?.params?.vehicleId;
  const correctedFromId = route?.params?.correctedFromId;

  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(initialVehicleId || '');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [odometerKm, setOdometerKm] = useState('');
  const [serviceType, setServiceType] = useState('Periodic Scheduled Service');
  const [component, setComponent] = useState('General');
  const [workPerformed, setWorkPerformed] = useState('');
  const [remarks, setRemarks] = useState('');
  const [labourCost, setLabourCost] = useState('1200');

  // Next Service Reminders
  const [nextServiceDueDate, setNextServiceDueDate] = useState('');
  const [nextServiceDueOdo, setNextServiceDueOdo] = useState('');

  // Correction Mode
  const [correctionReason, setCorrectionReason] = useState('');

  // Itemized Parts
  const [parts, setParts] = useState([
    { id: '1', partName: 'Engine Oil 5W-30 (3.5L)', partNumber: 'OIL-SYN-5W30', quantity: '1', unitCost: '2200' },
    { id: '2', partName: 'Oil Filter Cartridge', partNumber: 'FLT-091', quantity: '1', unitCost: '350' },
  ]);

  useEffect(() => {
    const list = dataStore.getVehicles();
    setVehicles(list);
    if (!selectedVehicleId && list.length > 0) {
      setSelectedVehicleId(list[0].id);
      setOdometerKm(String(list[0].odometerKm || ''));
    } else if (selectedVehicleId) {
      const v = list.find((x) => x.id === selectedVehicleId);
      if (v) setOdometerKm(String(v.odometerKm || ''));
    }
  }, [selectedVehicleId]);

  // If correcting an existing record, pre-fill its data
  useEffect(() => {
    if (correctedFromId) {
      const orig = dataStore.getServiceById(correctedFromId);
      if (orig) {
        setSelectedVehicleId(orig.vehicleId);
        setServiceType(orig.serviceType);
        setComponent(orig.component);
        setWorkPerformed(orig.workPerformed);
        setRemarks(orig.remarks || '');
        setLabourCost(String(orig.labourCost || 0));
        setOdometerKm(String(orig.odometerKm || ''));
        if (orig.parts && orig.parts.length > 0) {
          setParts(
            orig.parts.map((p, i) => ({
              id: String(i + 1),
              partName: p.partName,
              partNumber: p.partNumber || '',
              quantity: String(p.quantity),
              unitCost: String(p.unitCost),
            }))
          );
        }
      }
    }
  }, [correctedFromId]);

  // Handle Parts Array Manipulation
  const handleAddPart = () => {
    setParts((prev) => [
      ...prev,
      { id: String(Date.now()), partName: '', partNumber: '', quantity: '1', unitCost: '0' },
    ]);
  };

  const handleRemovePart = (id) => {
    if (parts.length === 1) {
      Alert.alert('Notice', 'At least one line item is kept. You can set unit cost to 0 if no parts were used.');
      return;
    }
    setParts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdatePart = (id, field, value) => {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  // Real-time calculation
  const calculatedTotals = calculateServiceTotals(parts, labourCost);

  // Submission handler
  const handleSave = (status = 'FINALIZED') => {
    if (!selectedVehicleId) {
      Alert.alert('Vehicle Required', 'Please select a vehicle.');
      return;
    }

    if (status === 'FINALIZED') {
      if (!serviceType.trim() || !workPerformed.trim()) {
        Alert.alert('Missing Info', 'Service type and work performed details are required to finalize.');
        return;
      }
      if (correctedFromId && !correctionReason.trim()) {
        Alert.alert('Correction Reason', 'Please enter a reason for this service correction.');
        return;
      }
    }

    try {
      const servicePayload = {
        vehicleId: selectedVehicleId,
        serviceDate,
        odometerKm: odometerKm ? parseInt(odometerKm, 10) : undefined,
        serviceType: serviceType.trim(),
        component: component.trim(),
        workPerformed: workPerformed.trim() || 'Draft service record',
        remarks: remarks.trim(),
        labourCost: Number(labourCost) || 0,
        parts: parts.map((p) => ({
          partName: p.partName.trim() || 'Miscellaneous Part',
          partNumber: p.partNumber.trim() || null,
          quantity: Number(p.quantity) || 1,
          unitCost: Number(p.unitCost) || 0,
        })),
        nextServiceDueDate: nextServiceDueDate || null,
        nextServiceDueOdometerKm: nextServiceDueOdo ? parseInt(nextServiceDueOdo, 10) : null,
      };

      const actor = {
        id: user?.mechanicId || '1001',
        name: user?.name || 'Mechanic',
      };

      if (status === 'DRAFT') {
        const draft = dataStore.saveServiceDraft(servicePayload, actor);
        Alert.alert('Draft Saved', `Service draft #${draft.id} saved successfully.`, [
          {
            text: 'Go to Profile',
            onPress: () => navigation.navigate('VehicleProfile', { vehicleId: selectedVehicleId }),
          },
        ]);
      } else if (correctedFromId) {
        dataStore.correctService(
          correctedFromId,
          {
            reason: correctionReason,
            updates: servicePayload,
          },
          actor
        );
        Alert.alert('Correction Finalized', 'Service record corrected with full audit logging.', [
          {
            text: 'View Profile',
            onPress: () => navigation.navigate('VehicleProfile', { vehicleId: selectedVehicleId }),
          },
        ]);
      } else {
        dataStore.finalizeService(servicePayload, actor);
        Alert.alert('Service Finalized', 'Official service entry recorded into vehicle passport.', [
          {
            text: 'View Vehicle Profile',
            onPress: () => navigation.navigate('VehicleProfile', { vehicleId: selectedVehicleId }),
          },
        ]);
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backTouch}
          onPress={() => {
            if (selectedVehicleId) {
              navigation.navigate('VehicleProfile', { vehicleId: selectedVehicleId });
            } else {
              navigation.navigate('MechanicHome');
            }
          }}
        >
          <Text style={styles.backTouchText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>
          {correctedFromId ? 'Correct Service Record' : 'Log Workshop Service'}
        </Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {correctedFromId && (
          <View style={styles.correctionNotice}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><AppIcon name="alert-outline" size={17} color={colors.warning} /><Text style={styles.correctionNoticeTitle}>Correction Mode</Text></View>
            <Text style={styles.correctionNoticeSub}>
              You are issuing an audited correction for record #{correctedFromId}. The original will be retained in history as CORRECTED.
            </Text>
            <Text style={[styles.label, { marginTop: 8 }]}>Reason for Correction *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Corrected spare part part-number and updated labour rate"
              placeholderTextColor={colors.textMuted}
              value={correctionReason}
              onChangeText={setCorrectionReason}
            />
          </View>
        )}

        <View style={styles.card}>
          {/* Vehicle Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Selected Vehicle *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.vehPillsScroll}>
              {vehicles.map((v) => (
                <TouchableOpacity
                  key={v.id}
                  style={[
                    styles.vehPill,
                    selectedVehicleId === v.id && styles.vehPillActive,
                  ]}
                  onPress={() => {
                    setSelectedVehicleId(v.id);
                    setOdometerKm(String(v.odometerKm || ''));
                  }}
                >
                  <Text
                    style={[
                      styles.vehPillReg,
                      selectedVehicleId === v.id && styles.vehPillRegActive,
                    ]}
                  >
                    {v.regNumber}
                  </Text>
                  <Text style={styles.vehPillModel}>{v.model}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {selectedVehicle && (
            <View style={styles.vehSummaryBar}>
              <Text style={styles.vehSummaryText}>
                {selectedVehicle.manufacturer} {selectedVehicle.model} ({selectedVehicle.year}) •{' '}
                {selectedVehicle.ownerName}
              </Text>
            </View>
          )}

          {/* Service Details */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Service Date *</Text>
              <TextInput
                style={styles.input}
                value={serviceDate}
                onChangeText={setServiceDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Odometer (km) *</Text>
              <TextInput
                style={styles.input}
                value={odometerKm}
                onChangeText={setOdometerKm}
                keyboardType="numeric"
                placeholder="e.g. 35000"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {/* Service Type Presets */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Service Type *</Text>
            <TextInput
              style={styles.input}
              value={serviceType}
              onChangeText={setServiceType}
              placeholder="e.g. Brake Service"
              placeholderTextColor={colors.textMuted}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
              {SERVICE_TYPE_PRESETS.map((pst) => (
                <TouchableOpacity
                  key={pst}
                  style={[
                    styles.presetPill,
                    serviceType === pst && styles.presetPillActive,
                  ]}
                  onPress={() => setServiceType(pst)}
                >
                  <Text
                    style={[
                      styles.presetPillText,
                      serviceType === pst && styles.presetPillTextActive,
                    ]}
                  >
                    {pst}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Primary Component / Category</Text>
            <TextInput
              style={styles.input}
              value={component}
              onChangeText={setComponent}
              placeholder="e.g. Brakes / Engine / Suspension"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Work Performed *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={workPerformed}
              onChangeText={setWorkPerformed}
              placeholder="Describe work completed, technical inspections, fluid flushes, diagnostics..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Itemized Parts Section */}
          <View style={styles.sectionDivider} />
          <View style={styles.partsHeaderRow}>
            <Text style={styles.sectionHeading}>
              Itemized Spare Parts ({parts.length})
            </Text>
            <TouchableOpacity style={styles.addPartBtn} onPress={handleAddPart}>
              <Text style={styles.addPartBtnText}>+ Add Part</Text>
            </TouchableOpacity>
          </View>

          {parts.map((p, index) => {
            const lineTotal = Math.round((Number(p.quantity) || 0) * (Number(p.unitCost) || 0) * 100) / 100;

            return (
              <View key={p.id} style={styles.partCard}>
                <View style={styles.partTopRow}>
                  <Text style={styles.partIndexLabel}>Part #{index + 1}</Text>
                  <TouchableOpacity onPress={() => handleRemovePart(p.id)}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><AppIcon name="close" size={15} color={colors.danger} /><Text style={styles.removePartText}>Remove</Text></View>
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={[styles.input, { marginBottom: 6 }]}
                  placeholder="Part Name (e.g. Brake Pad Set)"
                  placeholderTextColor={colors.textMuted}
                  value={p.partName}
                  onChangeText={(val) => handleUpdatePart(p.id, 'partName', val)}
                />

                <TextInput
                  style={[styles.input, { marginBottom: 6 }]}
                  placeholder="Part Number / SKU (Optional)"
                  placeholderTextColor={colors.textMuted}
                  value={p.partNumber}
                  onChangeText={(val) => handleUpdatePart(p.id, 'partNumber', val)}
                />

                <View style={styles.row}>
                  <View style={[styles.flex1, { marginRight: 6 }]}>
                    <Text style={styles.miniLabel}>Qty</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={String(p.quantity)}
                      onChangeText={(val) => handleUpdatePart(p.id, 'quantity', val)}
                    />
                  </View>
                  <View style={[styles.flex1, { marginHorizontal: 6 }]}>
                    <Text style={styles.miniLabel}>Unit Price (₹)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={String(p.unitCost)}
                      onChangeText={(val) => handleUpdatePart(p.id, 'unitCost', val)}
                    />
                  </View>
                  <View style={[styles.flex1, { marginLeft: 6, justifyContent: 'center' }]}>
                    <Text style={styles.miniLabel}>Line Total</Text>
                    <Text style={styles.lineTotalText}>₹{lineTotal.toLocaleString()}</Text>
                  </View>
                </View>
              </View>
            );
          })}

          {/* Labour & Grand Total Calculation Box */}
          <View style={styles.calculationCard}>
            <View style={styles.calcRow}>
              <Text style={styles.calcLabel}>Parts Subtotal:</Text>
              <Text style={styles.calcValue}>₹{calculatedTotals.partsCost.toLocaleString()}</Text>
            </View>

            <View style={styles.calcRow}>
              <Text style={styles.calcLabel}>Labour Charges (₹):</Text>
              <TextInput
                style={styles.labourInput}
                keyboardType="numeric"
                value={labourCost}
                onChangeText={setLabourCost}
              />
            </View>

            <View style={styles.calcDivider} />

            <View style={styles.calcRow}>
              <Text style={styles.grandLabel}>Total Invoiced Amount:</Text>
              <Text style={styles.grandValue}>₹{calculatedTotals.totalCost.toLocaleString()}</Text>
            </View>
          </View>

          {/* Next Service Due Reminders */}
          <View style={styles.sectionDivider} />
          <Text style={styles.sectionHeading}>Next Maintenance Due</Text>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Next Due Date</Text>
              <TextInput
                style={styles.input}
                value={nextServiceDueDate}
                onChangeText={setNextServiceDueDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Next Due Odo (km)</Text>
              <TextInput
                style={styles.input}
                value={nextServiceDueOdo}
                onChangeText={setNextServiceDueOdo}
                placeholder="e.g. 45000"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Technician Remarks</Text>
            <TextInput
              style={styles.input}
              value={remarks}
              onChangeText={setRemarks}
              placeholder="e.g. Road-tested successfully. Recommended coolant flush next service."
              placeholderTextColor={colors.textMuted}
            />
          </View>

          {/* Action Buttons: Save Draft & Finalize */}
          <View style={styles.actionBtnRow}>
            <TouchableOpacity
              style={styles.draftBtn}
              onPress={() => handleSave('DRAFT')}
            >
              <Text style={styles.draftBtnText}>Save Draft</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.finalizeBtn}
              onPress={() => handleSave('FINALIZED')}
            >
              <Text style={styles.finalizeBtnText}>
                {correctedFromId ? 'Finalize Correction' : 'Finalize Service'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backTouch: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backTouchText: {
    color: colors.primaryLight,
    fontSize: 15,
    fontWeight: '600',
  },
  topBarTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  correctionNotice: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  correctionNoticeTitle: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  correctionNoticeSub: {
    color: colors.text,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  vehPillsScroll: {
    marginTop: 6,
    marginBottom: 6,
  },
  vehPill: {
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  vehPillActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderColor: colors.primaryLight,
  },
  vehPillReg: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  vehPillRegActive: {
    color: colors.primaryLight,
  },
  vehPillModel: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  vehSummaryBar: {
    backgroundColor: '#ffffff',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  vehSummaryText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 4,
  },
  miniLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 2,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.text,
  },
  textArea: {
    height: 75,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  presetScroll: {
    marginTop: 6,
  },
  presetPill: {
    backgroundColor: '#e2e8f0',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
  },
  presetPillActive: {
    backgroundColor: colors.primary,
  },
  presetPillText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  presetPillTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginVertical: 14,
  },
  partsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryLight,
    textTransform: 'uppercase',
  },
  addPartBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  addPartBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  partCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  partTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  partIndexLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  removePartText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  lineTotalText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },
  calculationCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  calcLabel: {
    color: colors.textMuted,
    fontSize: 13,
  },
  calcValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  labourInput: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    width: 100,
    textAlign: 'right',
  },
  calcDivider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginVertical: 8,
  },
  grandLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  grandValue: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '800',
  },
  actionBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  draftBtn: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  draftBtnText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  finalizeBtn: {
    flex: 1.5,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  finalizeBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
});
