
import {
  evaluateBrakeHealth,
  evaluateTyreHealth,
  evaluateBatteryHealth,
  evaluateEngineHealth,
  calculateVehicleHealth,
} from '../engines/healthEngine.js';

import { evaluateCriticalSafety } from '../engines/safetyEngine.js';
import { generateRecommendations } from '../engines/recommendationEngine.js';
import { vehiclesDb } from './vehicleController.js';
import { addAuditLog } from './auditController.js';

export let inspectionsDb = [
  {
    id: 'insp-101',
    vehicleId: 'veh-002',
    regNumber: 'GJ-01-CD-5678',
    vehicleModel: 'Honda City ZX (2020)',
    mechanicId: '1002',
    mechanicName: 'Amit Solanki',
    date: '2026-11-15T11:00:00Z',
    odometerKm: 58200,
    status: 'FINALIZED',
    overallHealth: 64,
    coverage: 87.5,
    ruleVersion: 'v1.0.2',
    notes: 'Front brake pads severely worn. Needs urgent replacement before highway trips.',
    criticalCount: 1,
    warningCount: 2,
    components: [
      {
        name: 'Brakes',
        score: 35,
        status: 'CRITICAL',
        inspected: true,
        readings: {
          padThicknessMm: 1.8,
          discCondition: 'Deep concentric grooving',
          fluidMoisture: '3.8%',
        },
      },
      {
        name: 'Tyres',
        score: 60,
        status: 'WARNING',
        inspected: true,
        readings: {
          treadDepthMm: 2.8,
          pressurePsi: 31,
          hasBulgeOrCrack: false,
          ageMonths: 52,
        },
      },
      {
        name: 'Battery',
        score: 88,
        status: 'GOOD',
        inspected: true,
        readings: {
          voltage: 12.6,
          loadTestPassed: true,
          terminalCondition: 'Clean & Greased',
        },
      },
      {
        name: 'Engine',
        score: 76,
        status: 'WARNING',
        inspected: true,
        readings: {
          oilCondition: 'Dark / Degraded',
          leakObserved: 'Minor valve cover seepage',
          noise: 'Normal',
        },
      },
      {
        name: 'Cooling System',
        score: 85,
        status: 'GOOD',
        inspected: true,
        readings: {
          coolantLevel: 'Full',
          fanOperation: 'Operational at 92°C',
          leak: 'None',
        },
      },
      {
        name: 'Suspension',
        score: 72,
        status: 'GOOD',
        inspected: true,
        readings: {
          shockLeak: 'None',
          bushingPlay: 'Minor front lower arm bushing play',
        },
      },
      {
        name: 'Electrical System',
        score: 90,
        status: 'GOOD',
        inspected: true,
        readings: {
          lights: 'All Functional',
          chargingVoltage: 14.1,
        },
      },
      {
        name: 'Transmission',
        score: null,
        status: 'NOT_INSPECTED',
        inspected: false,
        readings: null,
      },
    ],
    alerts: [
      {
        id: 'alt-101',
        component: 'Brakes',
        severity: 'CRITICAL',
        title: 'Brake Pad Thickness Below Legal Safety Limit',
        description:
          'Front brake pads measured at 1.8mm (safety threshold is 2.0mm). Extreme risk of metal backing contact.',
        actionRequired:
          'Replace front brake pad set immediately. Do not operate on highways.',
      },
    ],
    recommendations: [
      {
        id: 'rec-101',
        component: 'Brakes',
        detectedFinding:
          'Brake pad thickness at 1.8mm with fluid moisture at 3.8%.',
        recommendedAction:
          'Install new OEM brake pad set & flush hydraulic lines.',
        priority: 'HIGH',
        timeframe: 'Within 48 hours',
      },
    ],
  },
  {
    id: 'insp-102',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    vehicleModel: 'Hyundai Creta SX(O) (2022)',
    mechanicId: '1001',
    mechanicName: 'Sunil Verma',
    date: '2026-11-12T14:30:00Z',
    odometerKm: 34500,
    status: 'FINALIZED',
    overallHealth: 88,
    coverage: 100,
    ruleVersion: 'v1.0.2',
    notes: 'Vehicle in prime mechanical health. All 8 systems inspected and tested.',
    criticalCount: 0,
    warningCount: 0,
    components: [
      {
        name: 'Engine',
        score: 92,
        status: 'GOOD',
        inspected: true,
        readings: {
          oilCondition: 'Clean Golden',
          leakObserved: 'None',
          noise: 'Smooth',
        },
      },
      {
        name: 'Battery',
        score: 88,
        status: 'GOOD',
        inspected: true,
        readings: {
          voltage: 12.5,
          loadTestPassed: true,
          terminalCondition: 'Clean',
        },
      },
      {
        name: 'Brakes',
        score: 84,
        status: 'GOOD',
        inspected: true,
        readings: {
          padThicknessMm: 6.5,
          discCondition: 'Smooth / Good',
        },
      },
      {
        name: 'Tyres',
        score: 80,
        status: 'GOOD',
        inspected: true,
        readings: {
          treadDepthMm: 4.2,
          pressurePsi: 33,
          hasBulgeOrCrack: false,
        },
      },
      {
        name: 'Suspension',
        score: 90,
        status: 'GOOD',
        inspected: true,
        readings: {
          shockLeak: 'None',
          noise: 'Silent',
        },
      },
      {
        name: 'Transmission',
        score: 95,
        status: 'GOOD',
        inspected: true,
        readings: {
          gearShift: 'Crisp DCT',
          fluid: 'Clean',
        },
      },
      {
        name: 'Cooling System',
        score: 92,
        status: 'GOOD',
        inspected: true,
        readings: {
          coolantLevel: 'Full',
          leak: 'None',
        },
      },
      {
        name: 'Electrical System',
        score: 90,
        status: 'GOOD',
        inspected: true,
        readings: {
          lights: 'All Functional',
          chargingVoltage: 14.2,
        },
      },
    ],
    alerts: [],
    recommendations: [
      {
        id: 'rec-102',
        component: 'Tyres',
        detectedFinding:
          'Tyre tread depth at 4.2mm with uniform front-to-rear wear.',
        recommendedAction:
          'Rotate 4 tyres to balance tread wear pattern.',
        priority: 'MEDIUM',
        timeframe: 'Next 1,000 km',
      },
    ],
  },
];

// ==========================================
// GET ALL INSPECTIONS
// ==========================================

export const getInspections = (req, res) => {
  const { vehicleId, mechanicId, status } = req.query;

  let results = [...inspectionsDb];

  if (vehicleId) {
    results = results.filter((i) => i.vehicleId === vehicleId);
  }

  if (mechanicId) {
    results = results.filter(
      (i) => i.mechanicId === String(mechanicId)
    );
  }

  if (status) {
    results = results.filter(
      (i) => i.status.toUpperCase() === status.toUpperCase()
    );
  }

  results.sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  return res.json({
    success: true,
    count: results.length,
    data: results,
  });
};

// ==========================================
// GET INSPECTION BY ID
// ==========================================

export const getInspectionById = (req, res) => {
  const { id } = req.params;

  const inspection = inspectionsDb.find((i) => i.id === id);

  if (!inspection) {
    return res.status(404).json({
      success: false,
      message: 'Inspection record not found.',
    });
  }

  return res.json({
    success: true,
    data: inspection,
  });
};

// ==========================================
// CREATE INSPECTION
// ==========================================

export const createInspection = (req, res) => {
  const {
    vehicleId,
    mechanicId = '1001',
    mechanicName = 'Technician',
    odometerKm,
    status = 'FINALIZED',
    inspectedMap = {},
    rawReadings = {},
    notes = '',
  } = req.body;

  if (!vehicleId) {
    return res.status(400).json({
      success: false,
      message: 'Target vehicle ID is required.',
    });
  }

  const vehicle = vehiclesDb.find((v) => v.id === vehicleId);

  if (!vehicle) {
    return res.status(404).json({
      success: false,
      message: 'Target vehicle not found.',
    });
  }

  const parsedOdometer = Number(odometerKm);

  if (
    odometerKm !== undefined &&
    (!Number.isFinite(parsedOdometer) || parsedOdometer < 0)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Valid odometer reading is required.',
    });
  }

  if (
    Number.isFinite(parsedOdometer) &&
    parsedOdometer > vehicle.odometerKm
  ) {
    vehicle.odometerKm = parsedOdometer;
    vehicle.updatedAt = new Date().toISOString();
  }

  const componentScores = {};
  const componentsList = [];

  // BRAKES
  if (inspectedMap.BRAKES && rawReadings.brakes) {
    const brk = evaluateBrakeHealth(rawReadings.brakes);

    componentScores.BRAKES = brk;

    componentsList.push({
      name: 'Brakes',
      score: brk.score,
      status: brk.status,
      inspected: true,
      readings: rawReadings.brakes,
    });
  } else {
    componentScores.BRAKES = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Brakes',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // TYRES
  if (inspectedMap.TYRES && rawReadings.tyres) {
    const tyr = evaluateTyreHealth(rawReadings.tyres);

    componentScores.TYRES = tyr;

    componentsList.push({
      name: 'Tyres',
      score: tyr.score,
      status: tyr.status,
      inspected: true,
      readings: rawReadings.tyres,
    });
  } else {
    componentScores.TYRES = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Tyres',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // BATTERY
  if (inspectedMap.BATTERY && rawReadings.battery) {
    const bat = evaluateBatteryHealth(rawReadings.battery);

    componentScores.BATTERY = bat;

    componentsList.push({
      name: 'Battery',
      score: bat.score,
      status: bat.status,
      inspected: true,
      readings: rawReadings.battery,
    });
  } else {
    componentScores.BATTERY = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Battery',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // ENGINE
  if (inspectedMap.ENGINE && rawReadings.engine) {
    const eng = evaluateEngineHealth(rawReadings.engine);

    componentScores.ENGINE = eng;

    componentsList.push({
      name: 'Engine',
      score: eng.score,
      status: eng.status,
      inspected: true,
      readings: rawReadings.engine,
    });
  } else {
    componentScores.ENGINE = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Engine',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // SUSPENSION
  if (inspectedMap.SUSPENSION && rawReadings.suspension) {
    const isGood = !String(
      rawReadings.suspension.shockLeak || ''
    ).toLowerCase().includes('leak');

    const score = isGood ? 90 : 45;
    const sStatus = isGood ? 'GOOD' : 'WARNING';

    componentScores.SUSPENSION = {
      score,
      status: sStatus,
      inspected: true,
    };

    componentsList.push({
      name: 'Suspension',
      score,
      status: sStatus,
      inspected: true,
      readings: rawReadings.suspension,
    });
  } else {
    componentScores.SUSPENSION = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Suspension',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // TRANSMISSION
  if (inspectedMap.TRANSMISSION && rawReadings.transmission) {
    const isGood = !String(
      rawReadings.transmission.gearShift || ''
    ).toLowerCase().includes('hard');

    const score = isGood ? 92 : 55;
    const tStatus = isGood ? 'GOOD' : 'WARNING';

    componentScores.TRANSMISSION = {
      score,
      status: tStatus,
      inspected: true,
    };

    componentsList.push({
      name: 'Transmission',
      score,
      status: tStatus,
      inspected: true,
      readings: rawReadings.transmission,
    });
  } else {
    componentScores.TRANSMISSION = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Transmission',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // COOLING SYSTEM
  if (inspectedMap.COOLING && rawReadings.cooling) {
    const isGood = !String(
      rawReadings.cooling.leak || ''
    ).toLowerCase().includes('leak');

    const score = isGood ? 90 : 50;
    const cStatus = isGood ? 'GOOD' : 'WARNING';

    componentScores.COOLING_SYSTEM = {
      score,
      status: cStatus,
      inspected: true,
    };

    componentsList.push({
      name: 'Cooling System',
      score,
      status: cStatus,
      inspected: true,
      readings: rawReadings.cooling,
    });
  } else {
    componentScores.COOLING_SYSTEM = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Cooling System',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // ELECTRICAL SYSTEM
  if (inspectedMap.ELECTRICAL && rawReadings.electrical) {
    const isGood = !String(
      rawReadings.electrical.lights || ''
    ).toLowerCase().includes('fault');

    const score = isGood ? 92 : 60;
    const eStatus = isGood ? 'GOOD' : 'WARNING';

    componentScores.ELECTRICAL_SYSTEM = {
      score,
      status: eStatus,
      inspected: true,
    };

    componentsList.push({
      name: 'Electrical System',
      score,
      status: eStatus,
      inspected: true,
      readings: rawReadings.electrical,
    });
  } else {
    componentScores.ELECTRICAL_SYSTEM = {
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
    };

    componentsList.push({
      name: 'Electrical System',
      score: null,
      status: 'NOT_INSPECTED',
      inspected: false,
      readings: null,
    });
  }

  // HEALTH CALCULATIONS
  const overall = calculateVehicleHealth(componentScores);

  const inspectionId = `insp-${Date.now()}`;

  const alerts = evaluateCriticalSafety(
    vehicleId,
    inspectionId,
    rawReadings
  );

  const recommendations = generateRecommendations(
    vehicleId,
    inspectionId,
    rawReadings,
    vehicle.odometerKm
  );

  const isFinalized = status === 'FINALIZED';

  const newInspection = {
    id: inspectionId,
    vehicleId,
    regNumber: vehicle.regNumber,
    vehicleModel: `${vehicle.manufacturer} ${vehicle.model} (${vehicle.year})`,
    mechanicId: String(mechanicId),
    mechanicName: mechanicName || `Technician #${mechanicId}`,
    date: new Date().toISOString(),
    odometerKm: vehicle.odometerKm,
    status: isFinalized ? 'FINALIZED' : 'DRAFT',
    overallHealth: isFinalized ? overall.overallHealth : null,
    coverage: overall.coveragePct,
    ruleVersion: 'v1.0.2',
    notes: String(notes).trim(),
    criticalCount: alerts.length,
    warningCount: componentsList.filter(
      (c) => c.status === 'WARNING'
    ).length,
    components: componentsList,
    alerts,
    recommendations,
    rawReadings,
    inspectedMap,
  };

  inspectionsDb.unshift(newInspection);

  addAuditLog({
    actorName: newInspection.mechanicName,
    actorRole: 'MECHANIC',
    action: isFinalized
      ? 'INSPECTION_SUBMITTED'
      : 'INSPECTION_DRAFT_SAVED',
    entityType: 'INSPECTION',
    entityId: newInspection.id,
    vehicleId,
    description: `${isFinalized ? 'Finalized' : 'Saved draft'} inspection for ${vehicle.regNumber} (${overall.coveragePct}% coverage)`,
  });

  return res.status(201).json({
    success: true,
    message: isFinalized
      ? 'Inspection submitted and evaluated successfully.'
      : 'Inspection draft saved.',
    data: newInspection,
  });
};

// ==========================================
// SAVE INSPECTION DRAFT
// ==========================================

export const saveDraft = (req, res) => {
  req.body.status = 'DRAFT';
  return createInspection(req, res);
};

// ==========================================
// SUBMIT / FINALIZE INSPECTION
// ==========================================

export const submitInspection = (req, res) => {
  req.body.status = 'FINALIZED';
  return createInspection(req, res);
};

// ==========================================
// UPDATE EXISTING DRAFT
// ==========================================

export const updateDraftInspection = (req, res) => {
  const { id } = req.params;

  const idx = inspectionsDb.findIndex((i) => i.id === id);

  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: 'Inspection not found.',
    });
  }

  const existing = inspectionsDb[idx];

  if (existing.status !== 'DRAFT') {
    return res.status(400).json({
      success: false,
      message: 'Finalized inspections cannot be edited directly.',
    });
  }

  inspectionsDb.splice(idx, 1);

  return createInspection(
    {
      ...req,
      body: {
        ...req.body,
        vehicleId: req.body.vehicleId || existing.vehicleId,
        mechanicId: req.body.mechanicId || existing.mechanicId,
        mechanicName: req.body.mechanicName || existing.mechanicName,
        odometerKm: req.body.odometerKm ?? existing.odometerKm,
        inspectedMap: req.body.inspectedMap || existing.inspectedMap,
        rawReadings: req.body.rawReadings || existing.rawReadings,
        notes: req.body.notes ?? existing.notes,
        status: 'DRAFT',
      },
    },
    res
  );
};

// ==========================================
// AMEND FINALIZED INSPECTION
// ==========================================

export const amendInspection = (req, res) => {
  const {
    reason,
    mechanicId = '1001',
    mechanicName = 'Technician',
    rawReadings,
    inspectedMap,
    notes,
  } = req.body;

  if (!reason || !reason.trim()) {
    return res.status(400).json({
      success: false,
      message: 'An explicit reason for amendment is required.',
    });
  }

  const originalIdx = inspectionsDb.findIndex(
    (i) => i.id === req.params.id
  );

  if (originalIdx === -1) {
    return res.status(404).json({
      success: false,
      message: 'Original inspection not found.',
    });
  }

  const original = inspectionsDb[originalIdx];

  if (original.status !== 'FINALIZED') {
    return res.status(400).json({
      success: false,
      message: 'Only finalized inspections can be amended.',
    });
  }

  original.status = 'AMENDED';
  original.amendedAt = new Date().toISOString();

  const amendedReq = {
    ...req,
    body: {
      ...req.body,
      vehicleId: original.vehicleId,
      mechanicId,
      mechanicName,
      rawReadings: rawReadings || original.rawReadings || {},
      inspectedMap: inspectedMap || original.inspectedMap || {},
      status: 'FINALIZED',
      notes: `${notes || original.notes || ''} [Amended from ${original.id}: ${reason.trim()}]`,
    },
  };

  return createInspection(amendedReq, {
    status: (code) => ({
      json: (data) => {
        data.data.amendedFromId = original.id;
        data.data.amendReason = reason.trim();

        addAuditLog({
          actorName: mechanicName,
          actorRole: 'MECHANIC',
          action: 'INSPECTION_AMENDED',
          entityType: 'INSPECTION',
          entityId: data.data.id,
          vehicleId: original.vehicleId,
          reason: reason.trim(),
          description: `Amended inspection ${original.id} -> ${data.data.id}. Reason: ${reason.trim()}`,
        });

        return res.status(code).json(data);
      },
    }),
  });
};

// ==========================================
// VOID INSPECTION
// ==========================================

export const voidInspection = (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  if (!reason || !reason.trim()) {
    return res.status(400).json({
      success: false,
      message: 'A reason for voiding this record is required.',
    });
  }

  const inspection = inspectionsDb.find((i) => i.id === id);

  if (!inspection) {
    return res.status(404).json({
      success: false,
      message: 'Inspection not found.',
    });
  }

  if (inspection.status === 'VOIDED') {
    return res.status(400).json({
      success: false,
      message: 'Inspection is already voided.',
    });
  }

  inspection.status = 'VOIDED';
  inspection.voidReason = reason.trim();
  inspection.voidedAt = new Date().toISOString();

  addAuditLog({
    actorName: inspection.mechanicName,
    actorRole: 'MECHANIC',
    action: 'INSPECTION_VOIDED',
    entityType: 'INSPECTION',
    entityId: inspection.id,
    vehicleId: inspection.vehicleId,
    reason: reason.trim(),
    description: `Voided inspection ${inspection.id}. Reason: ${reason.trim()}`,
  });

  return res.json({
    success: true,
    message: 'Inspection voided successfully.',
    data: inspection,
  });
};
