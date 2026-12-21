import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
  Modal,
  Alert,
  Image,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';

const COMPONENTS_LIST = [
  { id: 'ENGINE', name: 'Engine', label: 'Engine', icon: '⚙️' },
  { id: 'BATTERY', name: 'Battery', label: 'Battery', icon: '🔋' },
  { id: 'BRAKES', name: 'Brakes', label: 'Brakes', icon: '🛑' },
  { id: 'TYRES', name: 'Tyres', label: 'Tyres', icon: '🛞' },
  { id: 'SUSPENSION', name: 'Suspension', label: 'Suspension', icon: '🏎️' },
  { id: 'TRANSMISSION', name: 'Transmission', label: 'Transmission', icon: '🕹️' },
  { id: 'COOLING', name: 'Cooling System', label: 'Cooling', icon: '❄️' },
  { id: 'ELECTRICAL', name: 'Electrical System', label: 'Electrical', icon: '⚡' },
];

export default function InspectionWizardScreen({ route, navigation }) {
  const { user } = useAuth();
  const initialVehicleId = route?.params?.vehicleId;
  const draftId = route?.params?.draftId;
  const amendedFromId = route?.params?.amendedFromId;
  const capturedPhotos = route?.params?.capturedPhotos || [];

  const [activeTab, setActiveTab] = useState('ENGINE');
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(initialVehicleId || '');
  const [regNumber, setRegNumber] = useState('GJ-01-AB-1234');
  const [odometerKm, setOdometerKm] = useState('34800');

  // Amendment Reason (if amending)
  const [amendReason, setAmendReason] = useState('');

  // Review & Submit Modal
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Active Components Toggles (Mechanic can inspect all 8 or select specific ones)
  const [inspectedMap, setInspectedMap] = useState({
    ENGINE: true,
    BATTERY: true,
    BRAKES: true,
    TYRES: true,
    SUSPENSION: true,
    TRANSMISSION: true,
    COOLING: true,
    ELECTRICAL: true,
  });

  // 1. Engine
  const [oilCondition, setOilCondition] = useState('Clean Golden');
  const [oilLeakage, setOilLeakage] = useState('None');
  const [engineNoise, setEngineNoise] = useState('Smooth / Normal');
  const [obdCodes] = useState('0 Trouble Codes (DTCs)');

  // 2. Battery
  const [batteryVoltage, setBatteryVoltage] = useState('12.6');
  const [batteryLoadTest, setBatteryLoadTest] = useState('Passed');
  const [terminalCondition, setTerminalCondition] = useState('Clean & Greased');

  // 3. Brakes
  const [brakePadMm, setBrakePadMm] = useState('6.5');
  const [discCondition, setDiscCondition] = useState('Smooth / Good');
  const [brakeFluidCondition, setBrakeFluidCondition] = useState('Normal DOT4');

  // 4. Tyres
  const [treadDepthMm, setTreadDepthMm] = useState('4.2');
  const [tyrePressurePsi, setTyrePressurePsi] = useState('33');
  const [hasBulgeOrCrack, setHasBulgeOrCrack] = useState(false);

  // 5. Suspension
  const [shockAbsorberLeak, setShockAbsorberLeak] = useState('None (Dry)');
  const [suspensionNoise, setSuspensionNoise] = useState('Quiet');
  const [bushingCondition, setBushingCondition] = useState('Intact / No Play');

  // 6. Transmission
  const [gearShiftCondition, setGearShiftCondition] = useState('Smooth Engagement');
  const [transFluidCondition, setTransFluidCondition] = useState('Normal Level / Clean');
  const [transLeakage, setTransLeakage] = useState('None');

  // 7. Cooling System
  const [coolantLevel, setCoolantLevel] = useState('Full');
  const [coolantLeakage, setCoolantLeakage] = useState('None');
  const [radiatorCondition, setRadiatorCondition] = useState('Clean / No Debris');
  const [fanOperation, setFanOperation] = useState('Operational at 92°C');

  // 8. Electrical System
  const [lightsCondition, setLightsCondition] = useState('All Functional');
  const [chargingRateVolts, setChargingRateVolts] = useState('14.2');
  const [wiringCondition, setWiringCondition] = useState('Intact, No Damage');

  // General Vehicle Condition (reported symptoms, not tied to one component --
  // see claude/ml-health-engine-design.md section 16.8)
  const [vibrationReported, setVibrationReported] = useState(false);
  const [unusualNoiseReported, setUnusualNoiseReported] = useState(false);

  // Technician Remarks
  const [remarks, setRemarks] = useState(
    'Complete multi-point vehicle inspection verified according to manufacturer parameters.'
  );
  const [submittedResult, setSubmittedResult] = useState(null);

  // Initialize Vehicle List
  useEffect(() => {
    const list = dataStore.getVehicles();
    setVehicles(list);

    if (initialVehicleId) {
      const v = list.find((x) => x.id === initialVehicleId);
      if (v) {
        setSelectedVehicleId(v.id);
        setRegNumber(v.regNumber);
        setOdometerKm(String(v.odometerKm || ''));
      }
    } else if (list.length > 0 && !selectedVehicleId) {
      setSelectedVehicleId(list[0].id);
      setRegNumber(list[0].regNumber);
      setOdometerKm(String(list[0].odometerKm || ''));
    }
  }, [initialVehicleId]);

  // Load Draft or Amended Record if provided
  useEffect(() => {
    const targetId = draftId || amendedFromId;
    if (targetId) {
      const rec = dataStore.getInspectionById(targetId);
      if (rec) {
        setSelectedVehicleId(rec.vehicleId);
        setRegNumber(rec.regNumber);
        setOdometerKm(String(rec.odometerKm || ''));
        setRemarks(rec.notes || '');
        setDamageAssessment(rec.damageAssessment || null);

        if (rec.components) {
          const map = {};
          rec.components.forEach((c) => {
            const found = COMPONENTS_LIST.find((item) => item.name === c.name);
            if (found) {
              map[found.id] = c.inspected;
              if (c.readings) {
                if (found.id === 'BRAKES' && c.readings.padThicknessMm) {
                  setBrakePadMm(String(c.readings.padThicknessMm));
                }
                if (found.id === 'TYRES' && c.readings.treadDepthMm) {
                  setTreadDepthMm(String(c.readings.treadDepthMm));
                }
                if (found.id === 'BATTERY' && c.readings.voltage) {
                  setBatteryVoltage(String(c.readings.voltage));
                }
              }
            }
          });
          setInspectedMap((prev) => ({ ...prev, ...map }));
        }
      }
    }
  }, [draftId, amendedFromId]);

  const toggleInspected = (id) => {
    setInspectedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectAll = (enable) => {
    const updated = {};
    COMPONENTS_LIST.forEach((c) => {
      updated[c.id] = enable;
    });
    setInspectedMap(updated);
  };

  const inspectedCount = Object.values(inspectedMap).filter(Boolean).length;
  const coveragePct = Math.round((inspectedCount / 8) * 1000) / 10;

  // Build 8-Component Array
  const buildComponentsPayload = () => {
    return COMPONENTS_LIST.map((comp) => {
      const isInspected = Boolean(inspectedMap[comp.id]);
      let readings = null;
      let score = null;

      if (isInspected) {
        if (comp.id === 'ENGINE') {
          readings = { oilCondition, leakObserved: oilLeakage, noise: engineNoise, obdCodes };
          score = oilCondition.includes('Clean') ? 92 : 72;
        } else if (comp.id === 'BATTERY') {
          const v = parseFloat(batteryVoltage) || 12.6;
          readings = { voltage: v, loadTest: batteryLoadTest, terminalCondition };
          score = v >= 12.4 ? 90 : v >= 12.0 ? 70 : 40;
        } else if (comp.id === 'BRAKES') {
          const pad = parseFloat(brakePadMm) || 6.0;
          readings = { padThicknessMm: pad, discCondition, fluidMoisture: brakeFluidCondition };
          score = pad < 2.0 ? 35 : pad < 3.5 ? 65 : 88;
        } else if (comp.id === 'TYRES') {
          const td = parseFloat(treadDepthMm) || 4.0;
          readings = { treadDepthMm: td, pressurePsi: parseFloat(tyrePressurePsi) || 32, hasBulgeOrCrack };
          score = hasBulgeOrCrack || td < 1.6 ? 30 : td < 3.0 ? 60 : 85;
        } else if (comp.id === 'SUSPENSION') {
          readings = { shockLeak: shockAbsorberLeak, noise: suspensionNoise, bushing: bushingCondition };
          score = shockAbsorberLeak.includes('None') ? 88 : 65;
        } else if (comp.id === 'TRANSMISSION') {
          readings = { gearShift: gearShiftCondition, fluid: transFluidCondition, leak: transLeakage };
          score = transFluidCondition.includes('Clean') ? 92 : 70;
        } else if (comp.id === 'COOLING') {
          readings = { coolantLevel, fanOperation, radiatorCondition, leak: coolantLeakage };
          score = coolantLevel === 'Full' ? 90 : 65;
        } else if (comp.id === 'ELECTRICAL') {
          const charge = parseFloat(chargingRateVolts) || 14.1;
          readings = { lights: lightsCondition, chargingVoltage: charge, wiring: wiringCondition };
          score = charge >= 13.8 && charge <= 14.6 ? 92 : 75;
        }
      }

      return {
        name: comp.name,
        inspected: isInspected,
        score,
        readings,
      };
    });
  };

  // General Vehicle Condition payload (not tied to one component -- see
  // claude/ml-health-engine-design.md section 16.8)
  const buildGeneralConditionPayload = () => ({
    vibrationReported,
    unusualNoiseReported,
  });

  // Save Draft
  const handleSaveDraft = () => {
    if (!selectedVehicleId) {
      Alert.alert('Vehicle Required', 'Please select a vehicle before saving a draft.');
      return;
    }

    try {
      const components = buildComponentsPayload();
      dataStore.saveInspectionDraft(
        {
          id: draftId || undefined,
          vehicleId: selectedVehicleId,
          odometerKm: odometerKm ? parseInt(odometerKm, 10) : undefined,
          notes: remarks,
          components,
          damageAssessment,
        },
        { id: user?.mechanicId || '1001', name: user?.name || 'Mechanic' }
      );

      Alert.alert('Draft Saved', `Inspection draft saved for ${regNumber} (Coverage: ${coveragePct}%). You can resume it anytime.`, [
        {
          text: 'Return to Vehicle Profile',
          onPress: () => navigation.navigate('VehicleProfile', { vehicleId: selectedVehicleId }),
        },
      ]);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Finalize Submission
  const handleFinalizeSubmit = () => {
    if (!selectedVehicleId) {
      Alert.alert('Vehicle Required', 'Please select a vehicle.');
      return;
    }

    if (amendedFromId && !amendReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a detailed reason for amending this inspection.');
      return;
    }

    try {
      const components = buildComponentsPayload();
      const payload = {
        id: draftId || undefined,
        vehicleId: selectedVehicleId,
        odometerKm: odometerKm ? parseInt(odometerKm, 10) : undefined,
        notes: remarks,
        components,
        damageAssessment,
        amendedFromId: amendedFromId || null,
        amendReason: amendReason || null,
      };

      const result = amendedFromId
        ? dataStore.amendInspection(
            amendedFromId,
            { reason: amendReason, updates: payload },
            { id: user?.mechanicId || '1001', name: user?.name || 'Mechanic' }
          )
        : dataStore.finalizeInspection(payload, {
            id: user?.mechanicId || '1001',
            name: user?.name || 'Mechanic',
          });

      setShowReviewModal(false);
      setSubmittedResult(result);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const padVal = parseFloat(brakePadMm) || 0;
  const isPadCritical = inspectedMap.BRAKES && padVal < 2.0;
  const activeComp = COMPONENTS_LIST.find((c) => c.id === activeTab);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />

      {/* Top Header Bar */}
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
          {amendedFromId ? 'Amend Inspection' : '8-Component Inspection'}
        </Text>
        <TouchableOpacity style={styles.draftTouch} onPress={handleSaveDraft}>
          <Text style={styles.draftTouchText}>Save Draft</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {!submittedResult && (
          <TouchableOpacity
            style={styles.damageAction}
            onPress={() => setShowDamageCapture(true)}
            activeOpacity={0.82}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.damageActionTitle}>Vehicle Damage Detection</Text>
              <Text style={styles.damageActionSub}>
                {damageAssessment
                  ? `${damageAssessment.predictions?.length || 0} detections reviewed · tap to rescan`
                  : 'Capture a photo and review AI findings'}
              </Text>
            </View>
            <Text style={styles.damageActionArrow}>›</Text>
          </TouchableOpacity>
        )}

        {submittedResult ? (
          <View style={styles.successCard}>
            <View style={styles.successBadge}>
              <Text style={styles.successIcon}></Text>
            </View>
            <Text style={styles.successTitle}>Inspection Finalized & Certified!</Text>
            <Text style={styles.successSub}>
              Coverage: {inspectedCount} of 8 components ({coveragePct}%). Health score calculated deterministically and published to owner passport.
            </Text>

            <View style={styles.successStatsRow}>
              <View style={styles.successStat}>
                <Text style={styles.successStatNum}>{inspectedCount}/8</Text>
                <Text style={styles.successStatLabel}>Coverage</Text>
              </View>
              <View style={styles.successDivider} />
              <View style={styles.successStat}>
                <Text
                  style={[
                    styles.successStatNum,
                    {
                      color:
                        submittedResult.overallHealth >= 80
                          ? colors.success
                          : submittedResult.overallHealth >= 50
                          ? colors.warning
                          : colors.danger,
                    },
                  ]}
                >
                  {submittedResult.overallHealth != null ? `${submittedResult.overallHealth}/100` : 'N/A'}
                </Text>
                <Text style={styles.successStatLabel}>Health Score</Text>
              </View>
              <View style={styles.successDivider} />
              <View style={styles.successStat}>
                <Text style={[styles.successStatNum, { color: colors.danger }]}>
                  {submittedResult.criticalCount || 0}
                </Text>
                <Text style={styles.successStatLabel}>Critical Alerts</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() =>
                navigation.navigate('AddService', { vehicleId: submittedResult.vehicleId })
              }
              activeOpacity={0.8}
            >
              <Text style={styles.doneBtnText}>Continue to Add Service ›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.doneBtn, { backgroundColor: '#1e293b', marginTop: 10 }]}
              onPress={() =>
                navigation.navigate('VehicleProfile', { vehicleId: submittedResult.vehicleId })
              }
              activeOpacity={0.8}
            >
              <Text style={[styles.doneBtnText, { color: colors.text }]}>View Updated Vehicle Profile</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.doneBtn, { backgroundColor: 'transparent', marginTop: 10 }]}
              onPress={() => navigation.navigate('MechanicHome')}
              activeOpacity={0.8}
            >
              <Text style={[styles.doneBtnText, { color: colors.text }]}>Return to Workshop Dashboard</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {amendedFromId && (
              <View style={styles.amendNoticeCard}>
                <Text style={styles.amendNoticeTitle}> Amending Inspection #{amendedFromId}</Text>
                <Text style={styles.amendNoticeSub}>
                  Enter the reason for amending this finalized inspection. The previous record will be preserved with status AMENDED.
                </Text>
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  placeholder="Reason for amendment (e.g. Brake pad re-measured with calibrated vernier)..."
                  placeholderTextColor={colors.textMuted}
                  value={amendReason}
                  onChangeText={setAmendReason}
                />
              </View>
            )}

            {capturedPhotos.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardHeader}>Vehicle Photos ({capturedPhotos.length})</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {capturedPhotos.map((p) => (
                    <View key={p.uri} style={{ marginRight: 8, alignItems: 'center' }}>
                      <Image source={{ uri: p.uri }} style={{ width: 70, height: 70, borderRadius: 8 }} />
                      <Text style={{ color: colors.textMuted, fontSize: 9, marginTop: 2 }}>
                        {p.status === 'done' ? p.label?.replace('_', ' ') : p.angle}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Target Car Card */}
            <View style={styles.card}>
              <Text style={styles.cardHeader}>Target Vehicle</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {vehicles.map((v) => (
                  <TouchableOpacity
                    key={v.id}
                    style={[
                      styles.vehPill,
                      selectedVehicleId === v.id && styles.vehPillActive,
                    ]}
                    onPress={() => {
                      setSelectedVehicleId(v.id);
                      setRegNumber(v.regNumber);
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
                    <Text style={styles.vehPillSub}>{v.model}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Text style={styles.inputLabel}>Reg Number</Text>
                  <TextInput
                    style={styles.input}
                    value={regNumber}
                    onChangeText={setRegNumber}
                    autoCapitalize="characters"
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.inputLabel}>Odometer (km)</Text>
                  <TextInput
                    style={styles.input}
                    value={odometerKm}
                    onChangeText={setOdometerKm}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            {/* Quick Component Selector Bar */}
            <View style={styles.selectorBar}>
              <View style={styles.selectorBarHeader}>
                <Text style={styles.selectorTitle}>
                  Coverage: <Text style={styles.activeCount}>{inspectedCount} / 8 Systems ({coveragePct}%)</Text>
                </Text>
                <TouchableOpacity onPress={() => selectAll(inspectedCount < 8)}>
                  <Text style={styles.toggleAllText}>
                    {inspectedCount === 8 ? 'Unselect All' : 'Select All 8'}
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
                {COMPONENTS_LIST.map((comp) => {
                  const isInspected = inspectedMap[comp.id];
                  const isActive = activeTab === comp.id;
                  return (
                    <TouchableOpacity
                      key={comp.id}
                      style={[
                        styles.tabItem,
                        isActive && styles.tabItemActive,
                        !isInspected && styles.tabItemSkipped,
                      ]}
                      onPress={() => setActiveTab(comp.id)}
                    >
                      <AppIcon
                        name={comp.icon}
                        size={18}
                        color={isActive ? '#1d4ed8' : '#64748b'}
                        style={styles.tabIcon}
                      />
                      <Text
                        style={[
                          styles.tabLabel,
                          isActive && styles.tabLabelActive,
                          !isInspected && styles.tabLabelSkipped,
                        ]}
                      >
                        {comp.label}
                      </Text>
                      <View style={isInspected ? styles.activeDot : styles.skippedDot} />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Active Component Form Card */}
            <View style={styles.componentFormCard}>
              <View style={styles.compHeaderRow}>
                <View style={styles.compHeaderLeft}>
                  <AppIcon name={COMPONENTS_LIST.find((c) => c.id === activeTab)?.icon || 'wrench-outline'} size={26} color={colors.primary} style={styles.compIconBig} />
                  <Text style={styles.compTitle}>
                    {COMPONENTS_LIST.find((c) => c.id === activeTab)?.label} System
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.statusToggle,
                    inspectedMap[activeTab] ? styles.statusToggleOn : styles.statusToggleOff,
                  ]}
                  onPress={() => toggleInspected(activeTab)}
                >
                  <AppIcon
                    name={inspectedMap[activeTab] ? 'check-circle' : 'minus-circle-outline'}
                    size={14}
                    color={inspectedMap[activeTab] ? '#10b981' : '#64748b'}
                  />
                  <Text style={styles.statusToggleText}>
                    {inspectedMap[activeTab] ? ' INSPECTED' : ' SKIP / UNINSPECTED'}
                  </Text>
                </TouchableOpacity>
              </View>

              {inspectedMap[activeTab] ? (
                <View style={styles.formFieldsContainer}>
                  {/* 1. ENGINE */}
                  {activeTab === 'ENGINE' && (
                    <>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Engine Oil Condition</Text>
                        <TextInput
                          style={styles.input}
                          value={oilCondition}
                          onChangeText={setOilCondition}
                          placeholder="Clean Golden / Dark / Sludged"
                        />
                      </View>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Oil Leakage Observed</Text>
                          <TextInput
                            style={styles.input}
                            value={oilLeakage}
                            onChangeText={setOilLeakage}
                            placeholder="None / Minor Seepage"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Acoustic Noise</Text>
                          <TextInput
                            style={styles.input}
                            value={engineNoise}
                            onChangeText={setEngineNoise}
                            placeholder="Smooth / Tappet Noise"
                          />
                        </View>
                      </View>
                    </>
                  )}

                  {/* 2. BATTERY */}
                  {activeTab === 'BATTERY' && (
                    <>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Resting Voltage (V)</Text>
                          <TextInput
                            style={styles.input}
                            value={batteryVoltage}
                            onChangeText={setBatteryVoltage}
                            keyboardType="decimal-pad"
                            placeholder="e.g. 12.6V"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Load Test (CCA)</Text>
                          <TextInput
                            style={styles.input}
                            value={batteryLoadTest}
                            onChangeText={setBatteryLoadTest}
                            placeholder="Passed / Weak"
                          />
                        </View>
                      </View>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Terminal Condition</Text>
                        <TextInput
                          style={styles.input}
                          value={terminalCondition}
                          onChangeText={setTerminalCondition}
                          placeholder="Clean & Greased / Corroded"
                        />
                      </View>
                    </>
                  )}

                  {/* 3. BRAKES */}
                  {activeTab === 'BRAKES' && (
                    <>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Pad Thickness (mm) *</Text>
                          <TextInput
                            style={[styles.input, isPadCritical && styles.inputHazard]}
                            value={brakePadMm}
                            onChangeText={setBrakePadMm}
                            keyboardType="decimal-pad"
                            placeholder="e.g. 6.5"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Brake Fluid Moisture</Text>
                          <TextInput
                            style={styles.input}
                            value={brakeFluidCondition}
                            onChangeText={setBrakeFluidCondition}
                            placeholder="Normal / 3.8% Water"
                          />
                        </View>
                      </View>
                      {isPadCritical && (
                        <View style={styles.hazardWarningCard}>
                          <Text style={styles.hazardWarningTitle}>
                             CRITICAL SAFETY ALERT: PAD &lt; 2.0 mm
                          </Text>
                          <Text style={styles.hazardWarningText}>
                            Deterministic Safety Engine will flag this vehicle as an active hazard. Immediate pad replacement will be mandated.
                          </Text>
                        </View>
                      )}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Disc / Rotor Condition</Text>
                        <TextInput
                          style={styles.input}
                          value={discCondition}
                          onChangeText={setDiscCondition}
                          placeholder="Smooth / Grooved / Lip Formed"
                        />
                      </View>
                    </>
                  )}

                  {/* 4. TYRES */}
                  {activeTab === 'TYRES' && (
                    <>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Tread Depth (mm)</Text>
                          <TextInput
                            style={styles.input}
                            value={treadDepthMm}
                            onChangeText={setTreadDepthMm}
                            keyboardType="decimal-pad"
                            placeholder="e.g. 4.2"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Cold Pressure (PSI)</Text>
                          <TextInput
                            style={styles.input}
                            value={tyrePressurePsi}
                            onChangeText={setTyrePressurePsi}
                            keyboardType="numeric"
                            placeholder="e.g. 33"
                          />
                        </View>
                      </View>
                      <TouchableOpacity
                        style={[styles.hazardToggle, hasBulgeOrCrack && styles.hazardToggleActive]}
                        onPress={() => setHasBulgeOrCrack((v) => !v)}
                      >
                        <Text style={styles.hazardToggleText}>
                          {hasBulgeOrCrack
                            ? ' Sidewall Bulge / Severe Cracking DETECTED'
                            : ' Sidewalls Healthy (No Bulges)'}
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {/* 5. SUSPENSION */}
                  {activeTab === 'SUSPENSION' && (
                    <>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Shock Absorber Leakage</Text>
                        <TextInput
                          style={styles.input}
                          value={shockAbsorberLeak}
                          onChangeText={setShockAbsorberLeak}
                          placeholder="None (Dry) / Oil Mist / Wet"
                        />
                      </View>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Suspension Noise</Text>
                          <TextInput
                            style={styles.input}
                            value={suspensionNoise}
                            onChangeText={setSuspensionNoise}
                            placeholder="Quiet / Thumping"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Bushing Condition</Text>
                          <TextInput
                            style={styles.input}
                            value={bushingCondition}
                            onChangeText={setBushingCondition}
                            placeholder="Intact / Cracked"
                          />
                        </View>
                      </View>
                    </>
                  )}

                  {/* 6. TRANSMISSION */}
                  {activeTab === 'TRANSMISSION' && (
                    <>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Gear Shift Engagement</Text>
                        <TextInput
                          style={styles.input}
                          value={gearShiftCondition}
                          onChangeText={setGearShiftCondition}
                          placeholder="Smooth Engagement / Clunky"
                        />
                      </View>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Fluid Condition</Text>
                          <TextInput
                            style={styles.input}
                            value={transFluidCondition}
                            onChangeText={setTransFluidCondition}
                            placeholder="Clean / Burnt Smell"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Casing Leakage</Text>
                          <TextInput
                            style={styles.input}
                            value={transLeakage}
                            onChangeText={setTransLeakage}
                            placeholder="None / Output Seal Leak"
                          />
                        </View>
                      </View>
                    </>
                  )}

                  {/* 7. COOLING */}
                  {activeTab === 'COOLING' && (
                    <>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Coolant Level</Text>
                          <TextInput
                            style={styles.input}
                            value={coolantLevel}
                            onChangeText={setCoolantLevel}
                            placeholder="Full / Low / Empty"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Cooling Fan Operation</Text>
                          <TextInput
                            style={styles.input}
                            value={fanOperation}
                            onChangeText={setFanOperation}
                            placeholder="Operational / Failed"
                          />
                        </View>
                      </View>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Radiator Condition</Text>
                          <TextInput
                            style={styles.input}
                            value={radiatorCondition}
                            onChangeText={setRadiatorCondition}
                            placeholder="Clean Fins / Leaking"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Coolant Leakage</Text>
                          <TextInput
                            style={styles.input}
                            value={coolantLeakage}
                            onChangeText={setCoolantLeakage}
                            placeholder="None / Hose Seep"
                          />
                        </View>
                      </View>
                    </>
                  )}

                  {/* 8. ELECTRICAL */}
                  {activeTab === 'ELECTRICAL' && (
                    <>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Exterior Lighting (Headlights, Tail, Indicators)</Text>
                        <TextInput
                          style={styles.input}
                          value={lightsCondition}
                          onChangeText={setLightsCondition}
                          placeholder="All Functional / Faulty Bulb"
                        />
                      </View>
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Alternator Charge (V)</Text>
                          <TextInput
                            style={styles.input}
                            value={chargingRateVolts}
                            onChangeText={setChargingRateVolts}
                            keyboardType="decimal-pad"
                            placeholder="e.g. 14.2V"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Wiring & Fuse Condition</Text>
                          <TextInput
                            style={styles.input}
                            value={wiringCondition}
                            onChangeText={setWiringCondition}
                            placeholder="Intact / Spliced"
                          />
                        </View>
                      </View>
                    </>
                  )}
                </View>
              ) : (
                <View style={styles.uninspectedBox}>
                  <Text style={styles.uninspectedTitle}>Category Marked as "Not Inspected"</Text>
                  <Text style={styles.uninspectedText}>
                    This system will be excluded from the health calculation and explicitly labeled as uninspected. It is never assumed as 100% healthy.
                  </Text>
                </View>
              )}
            </View>

            {/* General Vehicle Condition Card (not tied to one component) */}
            <View style={styles.card}>
              <Text style={styles.cardHeader}>General Vehicle Condition</Text>
              <Text style={styles.generalConditionHint}>
                Reported symptoms, not measured readings. These raise a flag for closer inspection but do not change the health score itself.
              </Text>
              <TouchableOpacity
                style={[styles.hazardToggle, vibrationReported && styles.hazardToggleWarning]}
                onPress={() => setVibrationReported((v) => !v)}
              >
                <Text style={styles.hazardToggleText}>
                  {vibrationReported
                    ? '⚠️ Vibration Reported While Driving'
                    : '✓ No Vibration Reported'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.hazardToggle, unusualNoiseReported && styles.hazardToggleWarning, { marginTop: 8 }]}
                onPress={() => setUnusualNoiseReported((v) => !v)}
              >
                <Text style={styles.hazardToggleText}>
                  {unusualNoiseReported
                    ? '⚠️ Unusual Noise Reported'
                    : '✓ No Unusual Noise Reported'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Overall Remarks Card */}
            <View style={styles.card}>
              <Text style={styles.cardHeader}>Certified Technician Remarks</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={3}
                placeholder="Enter overall physical inspection notes and recommendations..."
              />
            </View>

            {/* Submission Actions */}
            <View style={styles.btnActionRow}>
              <TouchableOpacity style={styles.saveDraftBtn} onPress={handleSaveDraft} activeOpacity={0.8}>
                <Text style={styles.saveDraftBtnText}>Save Draft</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.reviewBtn}
                onPress={() => setShowReviewModal(true)}
                activeOpacity={0.85}
              >
                <Text style={styles.reviewBtnText}>Review & Submit ({inspectedCount}/8)</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      {/* REVIEW & SUBMISSION MODAL */}
      <Modal
        visible={showReviewModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowReviewModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Inspection Summary Review</Text>
              <TouchableOpacity onPress={() => setShowReviewModal(false)}>
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380, marginTop: 10 }}>
              <View style={styles.reviewMetricsBox}>
                <View style={styles.reviewMetricItem}>
                  <Text style={styles.reviewMetricLabel}>Vehicle</Text>
                  <Text style={styles.reviewMetricVal}>{regNumber}</Text>
                </View>
                <View style={styles.reviewMetricItem}>
                  <Text style={styles.reviewMetricLabel}>Odometer</Text>
                  <Text style={styles.reviewMetricVal}>{odometerKm} km</Text>
                </View>
                <View style={styles.reviewMetricItem}>
                  <Text style={styles.reviewMetricLabel}>Coverage</Text>
                  <Text style={styles.reviewMetricVal}>{coveragePct}%</Text>
                </View>
              </View>

              <Text style={[styles.inputLabel, { marginTop: 12 }]}>Component Breakdown:</Text>
              {COMPONENTS_LIST.map((comp) => {
                const inspected = inspectedMap[comp.id];
                return (
                  <View key={comp.id} style={styles.reviewCompRow}>
                    <View style={styles.inlineRow}>
                      <AppIcon name={comp.icon} size={15} color="#64748b" />
                      <Text style={styles.reviewCompName}>{comp.name}</Text>
                    </View>
                    <Text
                      style={{
                        fontWeight: '700',
                        fontSize: 12,
                        color: inspected ? colors.success : colors.textMuted,
                      }}
                    >
                      {inspected ? 'INSPECTED' : 'NOT INSPECTED'}
                    </Text>
                  </View>
                );
              })}

              {isPadCritical && (
                <View style={[styles.hazardWarningCard, { marginTop: 12 }]}>
                  <Text style={styles.hazardWarningTitle}> CRITICAL BRAKE PAD WEAR (&lt;2.0mm)</Text>
                  <Text style={styles.hazardWarningText}>
                    This inspection triggers an urgent safety hazard alert.
                  </Text>
                </View>
              )}

              {amendedFromId && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.inputLabel}>Amendment Reason:</Text>
                  <Text style={styles.reviewReasonText}>{amendReason || 'None specified'}</Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowReviewModal(false)}>
                <Text style={styles.modalCancelText}>Edit Form</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleFinalizeSubmit}>
                <Text style={styles.modalConfirmText}>Confirm & Finalize</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showDamageCapture} animationType="slide" onRequestClose={() => setShowDamageCapture(false)}>
        <CaptureFlow
          task="damage"
          vehicleId={selectedVehicleId}
          inspectionId={draftId || `draft-${selectedVehicleId || 'vehicle'}`}
          onConfirm={(result) => {
            setDamageAssessment({
              ...result.data,
              confidence: result.confidence,
              image_path: result.image_path,
              reviewed_at: new Date().toISOString(),
            });
            setShowDamageCapture(false);
          }}
          onCancel={() => setShowDamageCapture(false)}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  damageAction: {
    minHeight: 68,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dbeafe',
    flexDirection: 'row',
    alignItems: 'center',
  },
  damageActionTitle: { color: '#0f172a', fontSize: 14, fontWeight: '800' },
  damageActionSub: { color: '#64748b', fontSize: 12, marginTop: 4 },
  damageActionArrow: { color: '#2563eb', fontSize: 28, paddingLeft: 12 },
  backTouch: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backTouchText: {
    color: '#1d4ed8',
    fontSize: 15,
    fontWeight: '600',
  },
  topBarTitle: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  draftTouch: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
  },
  draftTouchText: {
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '700',
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  amendNoticeCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  amendNoticeTitle: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  amendNoticeSub: {
    color: '#0f172a',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  cardHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1d4ed8',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  vehPill: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  vehPillActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderColor: '#1d4ed8',
  },
  vehPillReg: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
  },
  vehPillRegActive: {
    color: '#1d4ed8',
  },
  vehPillSub: {
    color: '#64748b',
    fontSize: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: '#f8fafc',
  },
  inputHazard: { borderColor: colors.danger, backgroundColor: 'rgba(244, 63, 94, 0.1)' },
  textArea: { height: 70, textAlignVertical: 'top' },

  selectorBar: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  selectorBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectorTitle: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  activeCount: {
    color: '#1d4ed8',
    fontWeight: '800',
  },
  toggleAllText: {
    fontSize: 11,
    color: '#1d4ed8',
    fontWeight: '700',
  },
  tabsScroll: {
    flexDirection: 'row',
  },
  tabItem: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginRight: 6,
    alignItems: 'center',
    minWidth: 76,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tabItemActive: {
    backgroundColor: '#2563eb25',
    borderColor: '#2563eb',
  },
  tabItemSkipped: {
    opacity: 0.5,
  },
  tabIconText: {
    fontSize: 16,
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  tabLabelActive: {
    color: '#1d4ed8',
  },
  tabLabelSkipped: {
    color: '#64748b',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#10b981',
    marginTop: 4,
  },
  skippedDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#64748b',
    marginTop: 4,
  },
  componentFormCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  compHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  compHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compIconBig: {
    fontSize: 20,
  },
  compTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  statusToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusToggleOn: {
    backgroundColor: '#10b98118',
    borderColor: '#10b98140',
  },
  statusToggleOff: {
    backgroundColor: '#cbd5e130',
    borderColor: '#cbd5e1',
  },
  statusToggleText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0f172a',
  },
  formFieldsContainer: {
    gap: 10,
  },
  hazardWarningCard: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 8,
    padding: 8,
    marginVertical: 4,
  },
  hazardWarningTitle: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  hazardWarningText: {
    color: '#0f172a',
    fontSize: 10,
    marginTop: 2,
  },
  hazardToggle: {
    backgroundColor: '#10b98115',
    borderWidth: 1,
    borderColor: '#10b98135',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  hazardToggleActive: {
    backgroundColor: '#f43f5e20',
    borderColor: '#f43f5e50',
  },
  hazardToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  uninspectedBox: {
    backgroundColor: '#090d16',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  uninspectedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 4,
  },
  uninspectedText: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 16,
  },
  btnActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  saveDraftBtn: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveDraftBtnText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '700',
  },
  reviewBtn: {
    flex: 1.8,
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  reviewBtnText: {
    color: '#020617',
    fontSize: 13,
    fontWeight: '800',
  },
  successCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  successBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#10b98118',
    borderWidth: 1.5,
    borderColor: '#10b98140',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successIcon: {
    fontSize: 28,
    color: '#10b981',
    fontWeight: '900',
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },
  successSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
    marginBottom: 20,
  },
  successStatsRow: {
    flexDirection: 'row',
    backgroundColor: '#090d16',
    borderRadius: 12,
    padding: 12,
    width: '100%',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  successStat: {
    flex: 1,
    alignItems: 'center',
  },
  successDivider: {
    width: 1,
    backgroundColor: '#e2e8f0',
  },
  successStatNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1d4ed8',
  },
  successStatLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  doneBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  doneBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 16 },
  modalContent: {
    backgroundColor: '#111827',
    borderRadius: 16,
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
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  closeModalText: {
    color: '#64748b',
    fontSize: 18,
    fontWeight: '700',
  },
  reviewMetricsBox: {
    flexDirection: 'row',
    backgroundColor: '#090d16',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    justifyContent: 'space-around',
  },
  reviewMetricItem: {
    alignItems: 'center',
  },
  reviewMetricLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  reviewMetricVal: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  reviewCompRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  reviewCompName: {
    color: '#0f172a',
    fontSize: 12,
  },
  reviewReasonText: {
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 6,
    fontSize: 12,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  modalCancelText: {
    color: '#64748b',
    fontWeight: '600',
    fontSize: 12,
  },
  modalConfirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#2563eb',
  },
  modalConfirmText: {
    color: '#020617',
    fontWeight: '800',
    fontSize: 12,
  },
});