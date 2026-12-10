import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Modal,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { dataStore, calculateServiceTotals } from '../../services/dataStore';
import { classifyDamagePhoto } from '../../services/damagePredictionClient';
import ConditionSelector from '../../components/ConditionSelector';
import MeasurementInput from '../../components/MeasurementInput';
import ProgressBar from '../../components/ProgressBar';
import InspectionSystemCard from '../../components/InspectionSystemCard';

const SYSTEMS = [
  { id: 'ENGINE', name: 'Engine', icon: '⚙️' },
  { id: 'BATTERY', name: 'Battery', icon: '🔋' },
  { id: 'BRAKES', name: 'Brakes', icon: '🛑' },
  { id: 'TYRES', name: 'Tyres', icon: '🛞' },
  { id: 'SUSPENSION', name: 'Suspension', icon: '🏎️' },
  { id: 'TRANSMISSION', name: 'Transmission', icon: '🕹️' },
  { id: 'COOLING', name: 'Cooling System', icon: '❄️' },
  { id: 'ELECTRICAL', name: 'Electrical System', icon: '⚡' },
];

const ANGLE_SUGGESTIONS = ['Front', 'Rear', 'Left Side', 'Right Side', 'Roof / Other'];

// Human-readable damage message instead of exposing the raw model confidence
// score on the form (e.g. "Dent detected on Front" instead of "dent (97%)").
const describeDamage = (label, angle) => {
  const niceLabel = (label || '').replace('_', ' ');
  const capLabel = niceLabel ? niceLabel.charAt(0).toUpperCase() + niceLabel.slice(1) : 'Damage';
  if (!angle || angle === 'Unspecified') return `${capLabel} detected on this part`;
  return `${capLabel} detected on the ${angle}`;
};

export default function JobWorkflowScreen({ route, navigation }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const vehicleId = route?.params?.vehicleId;
  const vehicle = dataStore.getVehicleById(vehicleId);

  // Workflow Steps: 1: Vehicle, 2: Photo & Damage Scan, 3: Inspection, 4: Review, 5: Service, 6: Complete
  const [currentStep, setCurrentStep] = useState(1);

  // ----------------------------------------------------
  // STEP 2: PHOTO & DAMAGE SCAN STATE
  // ----------------------------------------------------
  const [photos, setPhotos] = useState([]); // { uri, angle, status, label, confidence }
  const [damageChecklist, setDamageChecklist] = useState([]); // { id, angle, label, confidence, repairStatus }

  // Classifies one photo against the backend DL model and folds any detected
  // damage into the checklist that carries forward into the Service step.
  const classifyAndUpdatePhoto = async (entry) => {
    const classifyResult = await classifyDamagePhoto(entry.uri);
    setPhotos((prev) =>
      prev.map((p) =>
        p.uri === entry.uri
          ? { ...p, status: classifyResult.status, label: classifyResult.label, confidence: classifyResult.confidence }
          : p
      )
    );
    if (classifyResult.status === 'done' && classifyResult.label && classifyResult.label !== 'normal') {
      setDamageChecklist((prev) => {
        if (prev.some((f) => f.id === entry.uri)) return prev;
        return [
          ...prev,
          {
            id: entry.uri,
            angle: entry.angle || 'Unspecified',
            label: classifyResult.label,
            confidence: classifyResult.confidence,
            repairStatus: 'PENDING',
          },
        ];
      });
    }
  };

  const addVehiclePhoto = async (fromCamera) => {
    try {
      const permission = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Permission needed', 'Camera/photo access is required to attach vehicle photos.');
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.7, allowsMultipleSelection: true });

      if (result.canceled) return;

      // Angle is NOT auto-detected — the DL model only classifies damage type
      // (dent/scratch/crack/etc.), not which side of the car a photo shows.
      // The mechanic tags each photo's angle manually via the chips below it.
      setPhotos((prev) => {
        const newEntries = result.assets.map((asset) => ({
          uri: asset.uri,
          angle: null,
          status: 'classifying',
          label: null,
          confidence: null,
        }));
        newEntries.forEach(classifyAndUpdatePhoto);
        return [...prev, ...newEntries];
      });
    } catch (err) {
      Alert.alert('Camera Error', err?.message || 'Could not open camera/gallery. Please try again.');
    }
  };

  const setPhotoAngle = (uri, angle) => {
    setPhotos((prev) => prev.map((p) => (p.uri === uri ? { ...p, angle } : p)));
    setDamageChecklist((prev) => prev.map((f) => (f.id === uri ? { ...f, angle } : f)));
  };

  const removeVehiclePhoto = (uri) => {
    setPhotos((prev) => prev.filter((p) => p.uri !== uri));
    setDamageChecklist((prev) => prev.filter((f) => f.id !== uri));
  };

  const toggleDamageRepairStatus = (id) => {
    setDamageChecklist((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, repairStatus: f.repairStatus === 'REPAIRED' ? 'PENDING' : 'REPAIRED' } : f
      )
    );
  };

  // ----------------------------------------------------
  // STEP 3: 8-SYSTEM INSPECTION STATE
  // ----------------------------------------------------
  const [activeSystemModal, setActiveSystemModal] = useState(null);
  const [inspectionState, setInspectionState] = useState({
    ENGINE: { checked: true, condition: 'GOOD', oilCondition: 'Clean Golden', leaks: 'None', noise: 'Smooth', obd: '0 Trouble Codes', notes: '' },
    BATTERY: { checked: true, condition: 'GOOD', voltage: '12.6', loadTest: 'Passed', terminals: 'Clean & Greased', notes: '' },
    BRAKES: { checked: true, condition: 'GOOD', padThicknessMm: '6.5', rearPadMm: '6.0', discCondition: 'Smooth / Good', notes: '' },
    TYRES: { checked: true, condition: 'GOOD', treadDepthMm: '4.2', pressurePsi: '33', hasBulge: false, notes: '' },
    SUSPENSION: { checked: true, condition: 'GOOD', shockLeak: 'None (Dry)', bushingPlay: 'Intact', notes: '' },
    TRANSMISSION: { checked: true, condition: 'GOOD', shiftQuality: 'Smooth', fluidCondition: 'Clean', notes: '' },
    COOLING: { checked: true, condition: 'GOOD', coolantLevel: 'Full', leaks: 'None', fanOp: 'Operational', notes: '' },
    ELECTRICAL: { checked: true, condition: 'GOOD', lights: 'Functional', chargingVolts: '14.2', notes: '' },
  });

  // Finalized inspection telemetry
  const [finalizedInspection, setFinalizedInspection] = useState(null);

  // Reported symptoms — self-reported by mechanic/customer, kept separate from
  // the measured 8-system readings above (see ml-health-engine-design.md, 16.8).
  const [vibrationReported, setVibrationReported] = useState(false);
  const [unusualNoiseReported, setUnusualNoiseReported] = useState(false);

  // ----------------------------------------------------
  // STEP 5: SERVICE STATE
  // ----------------------------------------------------
  const [serviceRecorded, setServiceRecorded] = useState(false);
  const [component, setComponent] = useState('General');
  const [workPerformed, setWorkPerformed] = useState('');
  const [parts, setParts] = useState([
    { id: '1', partName: 'Fully Synthetic Engine Oil 5W-30 (3.5L)', partNumber: 'OIL-5W30-SYN', quantity: '1', unitCost: '2200' },
    { id: '2', partName: 'Engine Oil Filter Cartridge', partNumber: 'FLT-OEM-091', quantity: '1', unitCost: '350' },
  ]);
  const [labourCost, setLabourCost] = useState('1200');
  const [nextServiceDueDate, setNextServiceDueDate] = useState('');
  const [nextServiceDueOdo, setNextServiceDueOdo] = useState('');
  const [serviceTotals, setServiceTotals] = useState({ partsTotal: 2550, labourTotal: 1200, grandTotal: 3750 });

  // Update service totals when parts or labor change
  useEffect(() => {
    const calc = calculateServiceTotals(parts, labourCost);
    setServiceTotals({
      partsTotal: calc?.partsCost ?? 0,
      labourTotal: calc?.labourCost ?? 0,
      grandTotal: calc?.totalCost ?? 0,
    });
  }, [parts, labourCost]);

  if (!vehicle) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>Vehicle Not Found</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Return to Today's Jobs</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Count inspected systems
  const checkedCount = SYSTEMS.filter((s) => inspectionState[s.id]?.checked).length;

  // ----------------------------------------------------
  // QUICK ACTIONS & INSPECTION HANDLERS
  // ----------------------------------------------------
  const handleMarkRemainingGood = () => {
    setInspectionState((prev) => {
      const updated = { ...prev };
      SYSTEMS.forEach((s) => {
        if (!updated[s.id]?.checked) {
          updated[s.id] = { ...updated[s.id], checked: true, condition: 'GOOD' };
        }
      });
      return updated;
    });
  };

  const handleUpdateSystemState = (sysId, updates) => {
    setInspectionState((prev) => ({
      ...prev,
      [sysId]: { ...prev[sysId], ...updates, checked: true },
    }));
  };

  const handleFinishInspection = () => {
    // Build inspection payload using existing scoring format
    const componentsPayload = SYSTEMS.map((s) => {
      const state = inspectionState[s.id] || { checked: false, condition: 'GOOD' };
      if (!state.checked) {
        return { name: s.name, inspected: false, score: null, status: 'NOT_INSPECTED' };
      }

      let score = 88;
      if (state.condition === 'CRITICAL') score = 40;
      else if (state.condition === 'WARNING' || state.condition === 'ATTENTION') score = 68;

      let readings = {};
      if (s.id === 'BRAKES') {
        readings.padThicknessMm = parseFloat(state.padThicknessMm) || 6.5;
        if (readings.padThicknessMm < 2.0) score = 35;
      } else if (s.id === 'TYRES') {
        readings.treadDepthMm = parseFloat(state.treadDepthMm) || 4.2;
        readings.pressurePsi = parseFloat(state.pressurePsi) || 33;
        if (readings.treadDepthMm < 1.6) score = 35;
      } else if (s.id === 'BATTERY') {
        readings.voltage = parseFloat(state.voltage) || 12.6;
      }

      return {
        name: s.name,
        inspected: true,
        score,
        status: state.condition === 'CRITICAL' ? 'CRITICAL' : state.condition === 'WARNING' ? 'WARNING' : 'GOOD',
        readings,
      };
    });

    try {
      const finalized = dataStore.finalizeInspection(
        {
          vehicleId: vehicle.id,
          odometerKm: vehicle.odometerKm,
          notes: 'Multi-point vehicle inspection completed via mechanic workflow.',
          components: componentsPayload,
          generalCondition: { vibrationReported, unusualNoiseReported },
        },
        { id: user?.mechanicId || user?.code || '1001', name: user?.name || 'Technician' }
      );

      setFinalizedInspection(finalized);
      setCurrentStep(4); // Move to Step 4: Review
    } catch (err) {
      Alert.alert('Inspection Error', err.message || 'Failed to finalize inspection.');
    }
  };

  const handleSaveInspectionDraft = () => {
    try {
      const componentsPayload = SYSTEMS.map((s) => ({
        name: s.name,
        inspected: Boolean(inspectionState[s.id]?.checked),
        score: 80,
        status: inspectionState[s.id]?.condition || 'GOOD',
      }));

      dataStore.saveInspectionDraft(
        {
          vehicleId: vehicle.id,
          odometerKm: vehicle.odometerKm,
          notes: 'Draft inspection saved by technician.',
          components: componentsPayload,
          generalCondition: { vibrationReported, unusualNoiseReported },
        },
        { id: user?.mechanicId || user?.code || '1001', name: user?.name || 'Technician' }
      );

      Alert.alert('Draft Saved', 'Inspection draft saved. You can resume this anytime from your dashboard.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Save Failed', e.message);
    }
  };

  // ----------------------------------------------------
  // STEP 5: SERVICE SUBMIT HANDLERS
  // ----------------------------------------------------
  const handleAddPart = () => {
    setParts((prev) => [
      ...prev,
      { id: String(Date.now()), partName: '', partNumber: '', quantity: '1', unitCost: '0' },
    ]);
  };

  const handleRemovePart = (id) => {
    setParts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdatePart = (id, field, value) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const handleCompleteService = () => {
    try {
      dataStore.finalizeService(
        {
          vehicleId: vehicle.id,
          serviceDate: new Date().toISOString().split('T')[0],
          odometerKm: vehicle.odometerKm,
          serviceType: 'Assigned Maintenance & Inspection Service',
          component: component.trim() || 'General',
          workPerformed: workPerformed.trim() || 'Completed recommended inspection items and service.',
          remarks: 'Work verified and road tested.',
          labourCost: parseFloat(labourCost) || 0,
          parts: parts.map((p) => ({
            partName: p.partName.trim() || 'Service Part',
            partNumber: p.partNumber.trim() || null,
            quantity: parseFloat(p.quantity) || 1,
            unitCost: parseFloat(p.unitCost) || 0,
          })),
          nextServiceDueDate: nextServiceDueDate || undefined,
          nextServiceDueOdometerKm: nextServiceDueOdo ? parseInt(nextServiceDueOdo, 10) : undefined,
          damageFindings: damageChecklist,
        },
        { id: user?.mechanicId || user?.code || '1001', name: user?.name || 'Technician' }
      );

      setServiceRecorded(true);
      dataStore.updateJobStatus(vehicle.id, 'COMPLETED');
      setCurrentStep(6); // Move to Complete
    } catch (err) {
      Alert.alert('Service Error', err.message || 'Failed to save service.');
    }
  };

  const handleSkipService = () => {
    setServiceRecorded(false);
    dataStore.updateJobStatus(vehicle.id, 'COMPLETED');
    setCurrentStep(6); // Move to Complete
  };

  // ----------------------------------------------------
  // RENDER STEP CONTENT
  // ----------------------------------------------------
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />

      {/* Workflow Header with Progress Breadcrumbs */}
      <View style={styles.workflowHeader}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backTouch} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>‹ Exit</Text>
          </TouchableOpacity>
          <View style={styles.headerCarInfo}>
            <Text style={styles.headerReg}>{vehicle.regNumber}</Text>
            <Text style={styles.headerModel}>{vehicle.manufacturer} {vehicle.model}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* 5-Step Horizontal Breadcrumb */}
        <View style={styles.stepTrack}>
          {['1. Vehicle', '2. Photos', '3. Inspect', '4. Review', '5. Service', '6. Done'].map((stepTitle, idx) => {
            const stepNum = idx + 1;
            const isActive = currentStep === stepNum;
            const isDone = currentStep > stepNum;
            return (
              <View key={stepTitle} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    isActive && styles.stepCircleActive,
                    isDone && styles.stepCircleDone,
                  ]}
                >
                  <Text style={[styles.stepNumText, (isActive || isDone) && styles.stepNumTextDone]}>
                    {isDone ? '✓' : stepNum}
                  </Text>
                </View>
                <Text style={[styles.stepLabel, isActive && styles.stepLabelActive]}>
                  {stepTitle.split('. ')[1]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ==================================================== */}
        {/* STEP 1: VEHICLE & CUSTOMER COMPLAINT CONFIRMATION     */}
        {/* ==================================================== */}
        {currentStep === 1 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepTitleBox}>
              <Text style={styles.stepNumberBadge}>STEP 1 OF 6</Text>
              <Text style={styles.stepHeading}>Vehicle & Complaint Review</Text>
              <Text style={styles.stepSub}>Verify vehicle specifications and customer-reported issues before physical inspection.</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardSection}>ASSIGNED COMPLAINT / WORK</Text>
              <View style={styles.complaintBox}>
                <Text style={styles.complaintText}>
                  "{vehicle.workDescription || 'Multi-point inspection and diagnostic health assessment.'}"
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardSection}>VEHICLE SPECIFICATIONS</Text>
              <View style={styles.specGrid}>
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>Registration:</Text>
                  <Text style={styles.specVal}>{vehicle.regNumber}</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>Make & Model:</Text>
                  <Text style={styles.specVal}>{vehicle.manufacturer} {vehicle.model} ({vehicle.variant || 'Standard'})</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>Fuel & Year:</Text>
                  <Text style={styles.specVal}>{vehicle.fuelType || 'Petrol'} · {vehicle.year || '2022'}</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>Current Odometer:</Text>
                  <Text style={styles.specVal}>{vehicle.odometerKm?.toLocaleString() || '34,800'} km</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>Usage Type:</Text>
                  <Text style={styles.specVal}>{vehicle.usageType || 'Not set'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardSection}>CUSTOMER CONTACT</Text>
              <Text style={styles.customerName}>{vehicle.ownerName || 'Customer'}</Text>
              <Text style={styles.customerPhone}>📱 {vehicle.ownerPhone || 'No phone recorded'}</Text>
            </View>

            <TouchableOpacity
              style={styles.bigPrimaryBtn}
              activeOpacity={0.85}
              onPress={() => setCurrentStep(2)}
            >
              <Text style={styles.bigPrimaryBtnText}>Proceed to Photo & Damage Scan →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ==================================================== */}
        {/* STEP 2: PHOTO & DAMAGE SCAN                          */}
        {/* ==================================================== */}
        {currentStep === 2 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepTitleBox}>
              <Text style={styles.stepNumberBadge}>STEP 2 OF 6</Text>
              <Text style={styles.stepHeading}>Photo & Damage Scan</Text>
              <Text style={styles.stepSub}>
                Take a few photos from different angles (front, sides, rear). Each one is checked
                automatically for visible damage (dent, scratch, crack, glass/lamp damage, flat tyre) —
                anything detected will be pre-filled into the service form later.
              </Text>
            </View>

            <View style={styles.quickActionRow}>
              <TouchableOpacity style={styles.quickCheckBtn} activeOpacity={0.8} onPress={() => addVehiclePhoto(true)}>
                <Text style={styles.quickCheckText}>📷 Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveDraftBtn} activeOpacity={0.8} onPress={() => addVehiclePhoto(false)}>
                <Text style={styles.saveDraftText}>🖼️ Choose from Gallery</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.photoGrid}>
              {photos.map((p) => (
                <View key={p.uri} style={styles.photoCard}>
                  <Image source={{ uri: p.uri }} style={styles.photoImg} />
                  <TouchableOpacity style={styles.removePhotoBtn} onPress={() => removeVehiclePhoto(p.uri)}>
                    <Text style={styles.removePhotoBtnText}>✕</Text>
                  </TouchableOpacity>

                  {/* Mechanic tags which side of the car this is — the DL model only
                      detects damage type, it cannot tell which angle a photo was taken from */}
                  <View style={styles.angleChipRow}>
                    {ANGLE_SUGGESTIONS.map((a) => (
                      <TouchableOpacity
                        key={a}
                        style={[styles.angleChip, p.angle === a && styles.angleChipActive]}
                        onPress={() => setPhotoAngle(p.uri, a)}
                      >
                        <Text style={[styles.angleChipText, p.angle === a && styles.angleChipTextActive]}>{a}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {!p.angle && <Text style={styles.angleHint}>👆 Tap to tag which side this is</Text>}

                  {p.status === 'classifying' && (
                    <View style={styles.photoResultRow}>
                      <ActivityIndicator size="small" color={colors.primaryLight} />
                      <Text style={styles.photoResultPending}>  Checking...</Text>
                    </View>
                  )}
                  {p.status === 'done' && (
                    <Text style={[styles.photoResultDone, p.label !== 'normal' && styles.photoResultDamage]}>
                      {p.label === 'normal'
                        ? '✓ No damage'
                        : `⚠️ ${describeDamage(p.label, p.angle)}`}
                    </Text>
                  )}
                  {p.status === 'pending' && (
                    <Text style={styles.photoResultPending}>Could not reach damage model — check backend connection</Text>
                  )}
                </View>
              ))}
            </View>

            {photos.length === 0 && (
              <Text style={styles.emptyPhotoHint}>No photos added yet. Photos are optional but help flag damage automatically.</Text>
            )}

            {damageChecklist.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardSection}>
                  ⚠️ DETECTED DAMAGE ({damageChecklist.length}) — WILL BE ADDED TO THE SERVICE FORM
                </Text>
                {damageChecklist.map((f) => (
                  <View key={f.id} style={styles.damageRow}>
                    <Text style={styles.damageRowText}>{describeDamage(f.label, f.angle)}</Text>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.bigPrimaryBtn}
              activeOpacity={0.85}
              onPress={() => setCurrentStep(3)}
            >
              <Text style={styles.bigPrimaryBtnText}>Proceed to 8-System Inspection →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ==================================================== */}
        {/* STEP 3: 8-SYSTEM CHECKLIST INSPECTION                */}
        {/* ==================================================== */}
        {currentStep === 3 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepTitleBox}>
              <Text style={styles.stepNumberBadge}>STEP 3 OF 6</Text>
              <Text style={styles.stepHeading}>8-System Vehicle Inspection</Text>
              <Text style={styles.stepSub}>Tap any system to log physical wear measurements, or use quick checks for standard systems.</Text>
            </View>

            {/* Progress Bar & Quick Action */}
            <ProgressBar current={checkedCount} total={8} label="checked" />

            <View style={styles.quickActionRow}>
              <TouchableOpacity
                style={styles.quickCheckBtn}
                activeOpacity={0.8}
                onPress={handleMarkRemainingGood}
              >
                <Text style={styles.quickCheckText}>⚡ Mark remaining as Good</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveDraftBtn}
                activeOpacity={0.8}
                onPress={handleSaveInspectionDraft}
              >
                <Text style={styles.saveDraftText}>💾 Save Draft</Text>
              </TouchableOpacity>
            </View>

            {/* 8 System Checklist Cards */}
            <View style={styles.systemsList}>
              {SYSTEMS.map((sys) => {
                const state = inspectionState[sys.id] || { checked: false, condition: 'GOOD' };
                let summary = '';
                if (sys.id === 'BRAKES') summary = `Pads: ${state.padThicknessMm || '6.5'} mm · ${state.discCondition || 'Smooth'}`;
                else if (sys.id === 'TYRES') summary = `Tread: ${state.treadDepthMm || '4.2'} mm · ${state.pressurePsi || '33'} PSI`;
                else if (sys.id === 'BATTERY') summary = `Voltage: ${state.voltage || '12.6'} V · Load: ${state.loadTest || 'Passed'}`;
                else if (sys.id === 'ENGINE') summary = `Oil: ${state.oilCondition || 'Clean'} · Leaks: ${state.leaks || 'None'}`;
                else if (state.notes) summary = state.notes;

                return (
                  <InspectionSystemCard
                    key={sys.id}
                    system={sys}
                    checked={state.checked}
                    condition={state.condition}
                    measurementsSummary={summary}
                    onPress={() => setActiveSystemModal(sys.id)}
                  />
                );
              })}
            </View>

            {/* General Vehicle Condition — self-reported symptoms, separate from
                the 8 measured systems above (see ml-health-engine-design.md, 16.8) */}
            <View style={styles.card}>
              <Text style={styles.cardSection}>GENERAL VEHICLE CONDITION</Text>
              <Text style={styles.generalConditionHint}>
                Reported, not measured — feeds a warning-level alert, kept separate from the
                measured system readings above.
              </Text>
              <View style={styles.quickActionRow}>
                <TouchableOpacity
                  style={[styles.hazardToggle, vibrationReported && styles.hazardToggleWarning]}
                  activeOpacity={0.8}
                  onPress={() => setVibrationReported((prev) => !prev)}
                >
                  <Text style={styles.quickCheckText}>
                    {vibrationReported ? '✓ ' : ''}Vibration reported
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.hazardToggle, unusualNoiseReported && styles.hazardToggleWarning]}
                  activeOpacity={0.8}
                  onPress={() => setUnusualNoiseReported((prev) => !prev)}
                >
                  <Text style={styles.quickCheckText}>
                    {unusualNoiseReported ? '✓ ' : ''}Unusual noise reported
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Bottom Actions */}
            <TouchableOpacity
              style={styles.bigPrimaryBtn}
              activeOpacity={0.85}
              onPress={handleFinishInspection}
            >
              <Text style={styles.bigPrimaryBtnText}>Review Inspection ({checkedCount}/8 Checked) →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ==================================================== */}
        {/* STEP 3: INSPECTION REVIEW & HEALTH SCORE              */}
        {/* ==================================================== */}
        {currentStep === 4 && finalizedInspection && (
          <View style={styles.stepContainer}>
            <View style={styles.stepTitleBox}>
              <Text style={styles.stepNumberBadge}>STEP 4 OF 6</Text>
              <Text style={styles.stepHeading}>Inspection Findings & Score</Text>
              <Text style={styles.stepSub}>Calculated deterministically using verified physical sensor and measurement algorithms.</Text>
            </View>

            {/* Health Score & Coverage Summary Card */}
            <View style={styles.scoreCard}>
              <View style={styles.scoreRow}>
                <View style={styles.scoreCircle}>
                  <Text style={styles.scoreNumber}>{finalizedInspection.overallHealth ?? 82}</Text>
                  <Text style={styles.scoreMax}>/ 100</Text>
                </View>
                <View style={styles.scoreMeta}>
                  <Text style={styles.scoreTitle}>Overall Vehicle Health</Text>
                  <Text style={styles.coverageText}>Coverage: {finalizedInspection.coverage}% (8/8 Verified)</Text>
                  <Text style={styles.ruleText}>Algorithm: {finalizedInspection.ruleVersion || 'v1.0.2'}</Text>
                </View>
              </View>
            </View>

            {/* Critical Safety Hazards (if any) */}
            {finalizedInspection.alerts && finalizedInspection.alerts.length > 0 && (
              <View style={styles.hazardBox}>
                <Text style={styles.hazardHeader}>🚨 CRITICAL SAFETY ISSUES ({finalizedInspection.alerts.length})</Text>
                {finalizedInspection.alerts.map((alt, idx) => (
                  <View key={idx} style={styles.hazardItem}>
                    <Text style={styles.hazardTitle}>🛑 {alt.title}</Text>
                    <Text style={styles.hazardDesc}>{alt.description}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* System Breakdown */}
            <View style={styles.card}>
              <Text style={styles.cardSection}>8-SYSTEM VERIFICATION BREAKDOWN</Text>
              {finalizedInspection.components?.map((c, i) => (
                <View key={i} style={styles.componentBreakdownRow}>
                  <Text style={styles.compName}>{c.name}</Text>
                  <View
                    style={[
                      styles.statusMiniBadge,
                      {
                        backgroundColor:
                          c.status === 'GOOD'
                            ? colors.successSoft
                            : c.status === 'CRITICAL'
                            ? colors.dangerSoft
                            : colors.warningSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusMiniText,
                        {
                          color:
                            c.status === 'GOOD'
                              ? colors.successText
                              : c.status === 'CRITICAL'
                              ? colors.dangerText
                              : colors.warningText,
                        },
                      ]}
                    >
                      {c.status} ({c.score ?? 80}/100)
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Actions */}
            <TouchableOpacity
              style={styles.bigPrimaryBtn}
              activeOpacity={0.85}
              onPress={() => {
                // Prefill service description from critical findings and detected damage, if available
                const notes = [];
                if (finalizedInspection.alerts?.length > 0) {
                  notes.push(`Addressed critical findings: ${finalizedInspection.alerts.map((a) => a.title).join('; ')}`);
                }
                if (damageChecklist.length > 0) {
                  notes.push(
                    `Detected damage — ${damageChecklist
                      .map((f) => describeDamage(f.label, f.angle))
                      .join('; ')}.`
                  );
                }
                if (notes.length > 0) {
                  setWorkPerformed(notes.join(' '));
                }
                if (damageChecklist.length > 0) {
                  const areas = [...new Set(damageChecklist.map((f) => f.angle))];
                  setComponent(`Body / Exterior (${areas.join(', ')})`);
                }
                setCurrentStep(5);
              }}
            >
              <Text style={styles.bigPrimaryBtnText}>Proceed to Recommended Work & Service →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.8}
              onPress={() => setCurrentStep(3)}
            >
              <Text style={styles.secondaryBtnText}>‹ Edit Inspection Readings</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ==================================================== */}
        {/* STEP 5: SERVICE / REPAIRS ENTRY                      */}
        {/* ==================================================== */}
        {currentStep === 5 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepTitleBox}>
              <Text style={styles.stepNumberBadge}>STEP 5 OF 6</Text>
              <Text style={styles.stepHeading}>Record Maintenance & Repairs</Text>
              <Text style={styles.stepSub}>Log replacement parts and labor charges if work was carried out, or skip if inspection only.</Text>
            </View>

            {/* Component / Affected Area */}
            <View style={styles.card}>
              <Text style={styles.cardSection}>COMPONENT / AFFECTED AREA</Text>
              <TextInput
                style={styles.partInput}
                placeholder="e.g. Brakes / Engine / Body - Front Bumper"
                placeholderTextColor={colors.textSubtle}
                value={component}
                onChangeText={setComponent}
              />
            </View>

            {/* Work Performed Textarea */}
            <View style={styles.card}>
              <Text style={styles.cardSection}>WORK PERFORMED DESCRIPTION *</Text>
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={3}
                placeholder="e.g. Replaced worn front brake pads, flushed old DOT4 fluid, and torqued caliper slider bolts..."
                placeholderTextColor={colors.textSubtle}
                value={workPerformed}
                onChangeText={setWorkPerformed}
              />
            </View>

            {/* Detected Damage — Repair Status Checklist */}
            {damageChecklist.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardSection}>DETECTED DAMAGE — MARK AS REPAIRED ({damageChecklist.length})</Text>
                {damageChecklist.map((f) => (
                  <View key={f.id} style={styles.damageChecklistRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.damageChecklistLabel}>{describeDamage(f.label, f.angle)}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.repairToggleBtn, f.repairStatus === 'REPAIRED' && styles.repairToggleBtnDone]}
                      onPress={() => toggleDamageRepairStatus(f.id)}
                    >
                      <Text
                        style={[styles.repairToggleText, f.repairStatus === 'REPAIRED' && styles.repairToggleTextDone]}
                      >
                        {f.repairStatus === 'REPAIRED' ? '✓ Repaired' : 'Pending'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Replaced Parts (Cards instead of tiny table!) */}
            <View style={styles.card}>
              <View style={styles.partsHeaderRow}>
                <Text style={styles.cardSection}>REPLACED PARTS ({parts.length})</Text>
                <TouchableOpacity style={styles.addPartBtn} onPress={handleAddPart}>
                  <Text style={styles.addPartText}>+ Add Part</Text>
                </TouchableOpacity>
              </View>

              {parts.map((p, idx) => (
                <View key={p.id} style={styles.partCard}>
                  <View style={styles.partCardTop}>
                    <Text style={styles.partIdx}>ITEM #{idx + 1}</Text>
                    <TouchableOpacity onPress={() => handleRemovePart(p.id)} style={styles.removePartBtn}>
                      <Text style={styles.removePartText}>✕ Remove</Text>
                    </TouchableOpacity>
                  </View>

                  <TextInput
                    style={styles.partInput}
                    placeholder="Part Name (e.g. Front Ceramic Brake Pad Set)"
                    placeholderTextColor={colors.textSubtle}
                    value={p.partName}
                    onChangeText={(val) => handleUpdatePart(p.id, 'partName', val)}
                  />

                  <View style={styles.partRow}>
                    <TextInput
                      style={[styles.partInput, { flex: 2 }]}
                      placeholder="Part Number (e.g. BP-091)"
                      placeholderTextColor={colors.textSubtle}
                      value={p.partNumber}
                      onChangeText={(val) => handleUpdatePart(p.id, 'partNumber', val)}
                    />
                    <TextInput
                      style={[styles.partInput, { flex: 1 }]}
                      placeholder="Qty"
                      placeholderTextColor={colors.textSubtle}
                      keyboardType="numeric"
                      value={p.quantity}
                      onChangeText={(val) => handleUpdatePart(p.id, 'quantity', val)}
                    />
                    <TextInput
                      style={[styles.partInput, { flex: 1.5 }]}
                      placeholder="₹ Unit"
                      placeholderTextColor={colors.textSubtle}
                      keyboardType="numeric"
                      value={p.unitCost}
                      onChangeText={(val) => handleUpdatePart(p.id, 'unitCost', val)}
                    />
                  </View>
                </View>
              ))}
            </View>

            {/* Labor Charge & Live Totals */}
            <View style={styles.card}>
              <Text style={styles.cardSection}>LABOUR & TOTAL BILLING (INR)</Text>
              <MeasurementInput
                label="Labour Charges (₹)"
                value={labourCost}
                onChangeText={setLabourCost}
                placeholder="1200"
                unit="INR"
              />

              <View style={styles.totalsBox}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Parts Subtotal:</Text>
                  <Text style={styles.totalVal}>₹{(serviceTotals?.partsTotal ?? 0).toLocaleString()}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Labour Charges:</Text>
                  <Text style={styles.totalVal}>₹{(serviceTotals?.labourTotal ?? 0).toLocaleString()}</Text>
                </View>
                <View style={[styles.totalRow, styles.grandTotalRow]}>
                  <Text style={styles.grandTotalLabel}>GRAND TOTAL:</Text>
                  <Text style={styles.grandTotalVal}>₹{(serviceTotals?.grandTotal ?? 0).toLocaleString()}</Text>
                </View>
              </View>
            </View>

            {/* Next Service Due Reminder */}
            <View style={styles.card}>
              <Text style={styles.cardSection}>NEXT SERVICE REMINDER</Text>
              <MeasurementInput
                label="Next Service Due Date"
                value={nextServiceDueDate}
                onChangeText={setNextServiceDueDate}
                placeholder="YYYY-MM-DD (e.g. 2027-05-28)"
                unit="📅"
              />
              <MeasurementInput
                label="Next Service Due Odometer (km)"
                value={nextServiceDueOdo}
                onChangeText={setNextServiceDueOdo}
                placeholder="e.g. 44800"
                unit="km"
              />
            </View>

            {/* Actions */}
            <TouchableOpacity
              style={styles.bigPrimaryBtn}
              activeOpacity={0.85}
              onPress={handleCompleteService}
            >
              <Text style={styles.bigPrimaryBtnText}>Save Service & Complete Job (₹{(serviceTotals?.grandTotal ?? 0).toLocaleString()}) →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipBtn}
              activeOpacity={0.8}
              onPress={handleSkipService}
            >
              <Text style={styles.skipBtnText}>Skip Service (Inspection Only — No Repairs Carried Out)</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ==================================================== */}
        {/* STEP 6: JOB COMPLETED CELEBRATION & RECEIPT          */}
        {/* ==================================================== */}
        {currentStep === 6 && (
          <View style={styles.stepContainer}>
            <View style={styles.completeHeader}>
              <View style={styles.completeIconCircle}>
                <Text style={styles.completeCheckIcon}>✓</Text>
              </View>
              <Text style={styles.completeTitle}>Job Completed Successfully</Text>
              <Text style={styles.completeSub}>
                Vehicle records, health telemetry, and service passport have been updated.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardSection}>SUMMARY OF WORK COMPLETED</Text>
              <View style={styles.summaryItemRow}>
                <Text style={styles.summaryItemKey}>Vehicle:</Text>
                <Text style={styles.summaryItemVal}>{vehicle.regNumber} ({vehicle.manufacturer} {vehicle.model})</Text>
              </View>
              <View style={styles.summaryItemRow}>
                <Text style={styles.summaryItemKey}>Health Score:</Text>
                <Text style={[styles.summaryItemVal, { color: colors.successText, fontWeight: '900' }]}>
                  {finalizedInspection?.overallHealth ?? 85} / 100
                </Text>
              </View>
              <View style={styles.summaryItemRow}>
                <Text style={styles.summaryItemKey}>Inspection Coverage:</Text>
                <Text style={styles.summaryItemVal}>8 of 8 Systems (100%)</Text>
              </View>
              {damageChecklist.length > 0 && (
                <View style={styles.summaryItemRow}>
                  <Text style={styles.summaryItemKey}>Damage Items Resolved:</Text>
                  <Text style={styles.summaryItemVal}>
                    {damageChecklist.filter((f) => f.repairStatus === 'REPAIRED').length} of {damageChecklist.length}
                  </Text>
                </View>
              )}
              {serviceRecorded && (
                <View style={styles.summaryItemRow}>
                  <Text style={styles.summaryItemKey}>Total Service Bill:</Text>
                  <Text style={[styles.summaryItemVal, { color: colors.primaryLight, fontWeight: '900' }]}>
                    ₹{(serviceTotals?.grandTotal ?? 0).toLocaleString()}
                  </Text>
                </View>
              )}
              <View style={styles.summaryItemRow}>
                <Text style={styles.summaryItemKey}>Customer:</Text>
                <Text style={styles.summaryItemVal}>{vehicle.ownerName || 'Rajesh Sharma'}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.bigPrimaryBtn}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('TodaysJobs')}
            >
              <Text style={styles.bigPrimaryBtnText}>Back to Today's Jobs</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('JobHistory')}
            >
              <Text style={styles.secondaryBtnText}>View Completed Job in History 📜</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* ==================================================== */}
      {/* MODAL: INDIVIDUAL SYSTEM MEASUREMENT EDITOR          */}
      {/* ==================================================== */}
      {activeSystemModal && (
        <Modal
          visible={Boolean(activeSystemModal)}
          animationType="slide"
          transparent
          onRequestClose={() => setActiveSystemModal(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {SYSTEMS.find((s) => s.id === activeSystemModal)?.icon} {SYSTEMS.find((s) => s.id === activeSystemModal)?.name}
                </Text>
                <TouchableOpacity onPress={() => setActiveSystemModal(null)} style={styles.closeTouch}>
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScroll}>
                {/* Condition Selector */}
                <ConditionSelector
                  value={inspectionState[activeSystemModal]?.condition || 'GOOD'}
                  onChange={(cond) => handleUpdateSystemState(activeSystemModal, { condition: cond })}
                />

                {/* Specific System Fields */}
                {activeSystemModal === 'BRAKES' && (
                  <View>
                    <MeasurementInput
                      label="Front Brake Pad Thickness (mm) *"
                      value={inspectionState.BRAKES?.padThicknessMm}
                      onChangeText={(val) => handleUpdateSystemState('BRAKES', { padThicknessMm: val })}
                      placeholder="6.5"
                      unit="mm"
                      helperText="Critical threshold: <2.0 mm triggers mandatory safety warning."
                    />
                    <MeasurementInput
                      label="Rear Brake Pad Thickness (mm)"
                      value={inspectionState.BRAKES?.rearPadMm}
                      onChangeText={(val) => handleUpdateSystemState('BRAKES', { rearPadMm: val })}
                      placeholder="6.0"
                      unit="mm"
                    />
                  </View>
                )}

                {activeSystemModal === 'TYRES' && (
                  <View>
                    <MeasurementInput
                      label="Minimum Tread Depth (mm) *"
                      value={inspectionState.TYRES?.treadDepthMm}
                      onChangeText={(val) => handleUpdateSystemState('TYRES', { treadDepthMm: val })}
                      placeholder="4.2"
                      unit="mm"
                      helperText="Legal limit: <1.6 mm triggers immediate replacement."
                    />
                    <MeasurementInput
                      label="Average Tyre Pressure (PSI)"
                      value={inspectionState.TYRES?.pressurePsi}
                      onChangeText={(val) => handleUpdateSystemState('TYRES', { pressurePsi: val })}
                      placeholder="33"
                      unit="PSI"
                    />
                  </View>
                )}

                {activeSystemModal === 'BATTERY' && (
                  <View>
                    <MeasurementInput
                      label="Resting Battery Voltage (V) *"
                      value={inspectionState.BATTERY?.voltage}
                      onChangeText={(val) => handleUpdateSystemState('BATTERY', { voltage: val })}
                      placeholder="12.6"
                      unit="V"
                      helperText="Normal: 12.4V - 12.8V. Weak: <12.0V."
                    />
                  </View>
                )}

                {/* Common Observations / Notes */}
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.inputLabel}>Technician Observations / Notes</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    placeholder="Enter visual observations or test notes..."
                    placeholderTextColor={colors.textSubtle}
                    value={inspectionState[activeSystemModal]?.notes || ''}
                    onChangeText={(val) => handleUpdateSystemState(activeSystemModal, { notes: val })}
                  />
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.modalSaveBtn}
                activeOpacity={0.85}
                onPress={() => setActiveSystemModal(null)}
              >
                <Text style={styles.modalSaveBtnText}>Save & Continue ✓</Text>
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
    workflowHeader: {
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 12,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    backTouch: {
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    backText: {
      fontSize: 14,
      color: colors.primaryLight,
      fontWeight: '800',
    },
    headerCarInfo: {
      alignItems: 'center',
    },
    headerReg: {
      fontSize: 15,
      fontWeight: '900',
      color: colors.text,
      fontFamily: 'monospace',
      letterSpacing: 0.5,
    },
    headerModel: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '600',
    },
    stepTrack: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    stepItem: {
      alignItems: 'center',
    },
    stepCircle: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.surfaceMuted,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 4,
    },
    stepCircleActive: {
      backgroundColor: colors.primary,
    },
    stepCircleDone: {
      backgroundColor: colors.success,
    },
    stepNumText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.textMuted,
    },
    stepNumTextDone: {
      color: '#ffffff',
      fontWeight: '900',
    },
    stepLabel: {
      fontSize: 10,
      color: colors.textMuted,
      fontWeight: '600',
    },
    stepLabelActive: {
      color: colors.text,
      fontWeight: '800',
    },
    scroll: {
      padding: 16,
      paddingBottom: 60,
    },
    stepContainer: {
      gap: 12,
    },
    stepTitleBox: {
      marginBottom: 8,
    },
    stepNumberBadge: {
      fontSize: 10,
      fontWeight: '900',
      color: colors.primaryLight,
      letterSpacing: 0.8,
      marginBottom: 4,
    },
    stepHeading: {
      fontSize: 20,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: -0.3,
    },
    stepSub: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 3,
      lineHeight: 18,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 16,
    },
    cardSection: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.5,
      marginBottom: 10,
    },
    complaintBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      borderLeftWidth: 3,
      borderLeftColor: colors.warning,
      padding: 12,
    },
    complaintText: {
      fontSize: 13,
      color: colors.text,
      fontStyle: 'italic',
      lineHeight: 19,
    },
    specGrid: {
      gap: 8,
    },
    specRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    specKey: {
      fontSize: 12,
      color: colors.textMuted,
    },
    specVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    customerName: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },
    customerPhone: {
      fontSize: 13,
      color: colors.primaryLight,
      marginTop: 4,
      fontWeight: '600',
    },
    quickActionRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 8,
    },
    quickCheckBtn: {
      flex: 1,
      backgroundColor: colors.successSoft,
      borderWidth: 1,
      borderColor: colors.successBorder,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickCheckText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.successText,
    },
    saveDraftBtn: {
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveDraftText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textMuted,
    },
    hazardToggle: {
      flex: 1,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hazardToggleWarning: {
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
    },
    generalConditionHint: {
      fontSize: 11,
      color: colors.textMuted,
      marginBottom: 10,
      lineHeight: 16,
    },
    systemsList: {
      marginVertical: 6,
    },
    scoreCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.successBorder,
      padding: 18,
    },
    scoreRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    scoreCircle: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 3,
      borderColor: colors.success,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scoreNumber: {
      fontSize: 24,
      fontWeight: '900',
      color: colors.successText,
      fontFamily: 'monospace',
    },
    scoreMax: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
    },
    scoreMeta: {
      flex: 1,
    },
    scoreTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    coverageText: {
      fontSize: 12,
      color: colors.primaryLight,
      fontWeight: '700',
      marginTop: 4,
    },
    ruleText: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 2,
    },
    hazardBox: {
      backgroundColor: colors.dangerSoft,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: colors.dangerBorder,
      padding: 14,
    },
    hazardHeader: {
      fontSize: 11,
      fontWeight: '900',
      color: colors.dangerText,
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    hazardItem: {
      backgroundColor: colors.card,
      borderRadius: 10,
      padding: 10,
      marginBottom: 6,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
    },
    hazardTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.dangerText,
    },
    hazardDesc: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
      lineHeight: 16,
    },
    componentBreakdownRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 7,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    compName: {
      fontSize: 13,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    statusMiniBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    statusMiniText: {
      fontSize: 10,
      fontWeight: '800',
    },
    textArea: {
      backgroundColor: colors.inputBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      color: colors.text,
      fontSize: 13,
      padding: 12,
      textAlignVertical: 'top',
      minHeight: 70,
    },
    partsHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    addPartBtn: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryBorder,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    addPartText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.primaryLight,
    },
    partCard: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 10,
      marginBottom: 10,
    },
    partCardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    partIdx: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.textMuted,
    },
    removePartBtn: {
      padding: 4,
    },
    removePartText: {
      fontSize: 10,
      color: colors.dangerText,
      fontWeight: '700',
    },
    partInput: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      color: colors.text,
      fontSize: 12,
      paddingHorizontal: 10,
      paddingVertical: 6,
      marginBottom: 6,
    },
    partRow: {
      flexDirection: 'row',
      gap: 6,
    },
    totalsBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      padding: 12,
      marginTop: 8,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    totalLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    totalVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
      fontFamily: 'monospace',
    },
    grandTotalRow: {
      borderTopWidth: 1,
      borderTopColor: colors.cardBorder,
      paddingTop: 8,
      marginTop: 4,
      marginBottom: 0,
    },
    grandTotalLabel: {
      fontSize: 14,
      fontWeight: '900',
      color: colors.successText,
    },
    grandTotalVal: {
      fontSize: 16,
      fontWeight: '900',
      color: colors.successText,
      fontFamily: 'monospace',
    },
    bigPrimaryBtn: {
      minHeight: 52,
      backgroundColor: colors.success,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 10,
      shadowColor: colors.success,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    },
    bigPrimaryBtnText: {
      fontSize: 15,
      fontWeight: '900',
      color: '#ffffff',
      letterSpacing: 0.2,
    },
    secondaryBtn: {
      minHeight: 48,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    skipBtn: {
      minHeight: 48,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
    },
    skipBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textMuted,
      textAlign: 'center',
    },
    completeHeader: {
      alignItems: 'center',
      paddingVertical: 20,
    },
    completeIconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.successSoft,
      borderWidth: 2,
      borderColor: colors.success,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    completeCheckIcon: {
      fontSize: 32,
      color: colors.successText,
      fontWeight: '900',
    },
    completeTitle: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      textAlign: 'center',
    },
    completeSub: {
      fontSize: 12,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 4,
      paddingHorizontal: 20,
      lineHeight: 18,
    },
    summaryItemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    summaryItemKey: {
      fontSize: 12,
      color: colors.textMuted,
    },
    summaryItemVal: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.modalOverlay,
      justifyContent: 'flex-end',
    },
    modalCard: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      maxHeight: '80%',
      padding: 20,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '900',
      color: colors.text,
    },
    closeTouch: {
      padding: 6,
    },
    closeText: {
      fontSize: 16,
      color: colors.textMuted,
      fontWeight: '800',
    },
    modalScroll: {
      marginBottom: 14,
    },
    inputLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: 6,
    },
    modalTextInput: {
      backgroundColor: colors.inputBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      color: colors.text,
      fontSize: 13,
      padding: 10,
    },
    modalSaveBtn: {
      minHeight: 52,
      backgroundColor: colors.success,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalSaveBtnText: {
      fontSize: 15,
      fontWeight: '900',
      color: '#ffffff',
    },
    centerBox: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    errorText: {
      fontSize: 16,
      color: colors.dangerText,
      fontWeight: '800',
      marginBottom: 12,
    },
    backBtn: {
      padding: 12,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 12,
    },
    backBtnText: {
      color: colors.primaryLight,
      fontWeight: '700',
    },
    photoGrid: {
      gap: 10,
    },
    photoCard: {
      width: '100%',
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 10,
    },
    photoImg: {
      width: '100%',
      height: 160,
      borderRadius: 8,
      backgroundColor: '#000',
    },
    removePhotoBtn: {
      position: 'absolute',
      top: 14,
      right: 14,
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderRadius: 12,
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    removePhotoBtnText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '700',
    },
    photoAngle: {
      color: colors.text,
      fontSize: 11,
      fontWeight: '700',
      marginTop: 6,
    },
    angleChipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 8,
    },
    angleChip: {
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    angleChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    angleChipText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
    },
    angleChipTextActive: {
      color: '#ffffff',
    },
    angleHint: {
      fontSize: 10,
      color: colors.warningText,
      marginTop: 4,
      fontStyle: 'italic',
    },
    photoResultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    photoResultDone: {
      color: colors.successText,
      fontSize: 11,
      fontWeight: '700',
      marginTop: 4,
      textTransform: 'capitalize',
    },
    photoResultDamage: {
      color: colors.dangerText,
    },
    photoResultPending: {
      color: colors.textMuted,
      fontSize: 10,
      marginTop: 4,
    },
    emptyPhotoHint: {
      color: colors.textMuted,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 10,
      marginBottom: 4,
    },
    damageRow: {
      paddingVertical: 6,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    damageRowText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.dangerText,
      textTransform: 'capitalize',
    },
    damageChecklistRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    damageChecklistLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      textTransform: 'capitalize',
    },
    damageChecklistConfidence: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 2,
    },
    repairToggleBtn: {
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginLeft: 10,
    },
    repairToggleBtnDone: {
      backgroundColor: colors.successSoft,
      borderColor: colors.successBorder,
    },
    repairToggleText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.textMuted,
    },
    repairToggleTextDone: {
      color: colors.successText,
    },
  });