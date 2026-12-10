// Loads the trained health-score XGBoost model (exported to ONNX) and runs
// inference on a single vehicle/inspection's feature vector. Same pattern as
// services/damageClassifier.js (the DL damage model) -- onnxruntime-node
// loads the .onnx file directly, no Python process needed at request time.
//
// Built from the Phase 1 prototype in health-ml/ -- see
// claude/ml-health-engine-design.md sections 6, 16, and 16.9 for the full
// design history. IMPORTANT: this model was trained to approximate the
// existing deterministic rule engine (healthEngine.js) on synthetic data,
// not validated against real-world outcomes yet (section 16.3) -- treat its
// output with the same honesty in any customer/capstone-facing material.
//
// Feature vector order is NOT inferred here -- it is read from
// backend/ml/health_score_feature_order.json, which is generated directly
// from the Python export step (export_onnx.py) so the two can never quietly
// drift apart. If you retrain the Python model, regenerate that file too.

import onnxruntime from 'onnxruntime-node';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { InferenceSession, Tensor } = onnxruntime;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_PATH = path.join(__dirname, '../../ml/health_score_xgb_onehot.onnx');
const FEATURE_ORDER_PATH = path.join(__dirname, '../../ml/health_score_feature_order.json');

// This vehicle's own brake-pad-at-new spec, approximated at the class level
// since the real schema has no per-model OEM spec table yet (documented gap,
// see design doc section 16.5). Midpoints of the same ranges generate_dataset.py
// samples synthetic vehicles from.
const CLASS_PAD_NEW_MM_REF = {
  Hatchback: 9.5,
  Sedan: 10.5,
  SUV: 12.25,
};
const BRAKE_SAFETY_FLOOR_MM = 2.0; // matches healthEngine.js / safetyEngine.js exactly

let sessionPromise = null;
let featureOrder = null;

function getSession() {
  if (!sessionPromise) {
    sessionPromise = InferenceSession.create(MODEL_PATH);
  }
  return sessionPromise;
}

function getFeatureOrder() {
  if (!featureOrder) {
    featureOrder = JSON.parse(fs.readFileSync(FEATURE_ORDER_PATH, 'utf-8'));
  }
  return featureOrder;
}

const clip = (val, lo, hi) => Math.min(hi, Math.max(lo, val));

// Textual -> numeric feature derivation, kept line-for-line equivalent to
// generate_dataset.py's row-building step so training and serving never
// silently diverge. "undefined" result (NaN) means "not inspected" -- the
// Python model was trained with real missing values here, not zeros.
function deriveComponentFeatures(rawReadings, inspectedMap, vehicleClass) {
  const f = {};

  const brk = rawReadings?.brakes;
  f.BRAKES_inspected = inspectedMap?.BRAKES ? 1 : 0;
  f.brakes_pad_mm = brk ? Number(brk.padThicknessMm) : NaN;
  f.brakes_disc_bad = brk
    ? (/crack|groove/i.test(brk.discCondition || '') ? 1 : 0)
    : NaN;
  const oemRef = CLASS_PAD_NEW_MM_REF[vehicleClass] ?? CLASS_PAD_NEW_MM_REF.Sedan;
  if (brk) {
    const usableRange = oemRef - BRAKE_SAFETY_FLOOR_MM;
    const wearPct = ((oemRef - Number(brk.padThicknessMm)) / usableRange) * 100;
    f.brakes_pad_wear_pct = clip(wearPct, -5, 150);
    f.brakes_oem_new_mm_ref = oemRef;
  } else {
    f.brakes_pad_wear_pct = NaN;
    f.brakes_oem_new_mm_ref = NaN;
  }

  const tyr = rawReadings?.tyres;
  f.TYRES_inspected = inspectedMap?.TYRES ? 1 : 0;
  f.tyres_tread_mm = tyr ? Number(tyr.treadDepthMm) : NaN;
  f.tyres_bulge_or_crack = tyr ? (tyr.hasBulgeOrCrack ? 1 : 0) : NaN;

  const bat = rawReadings?.battery;
  f.BATTERY_inspected = inspectedMap?.BATTERY ? 1 : 0;
  f.battery_voltage = bat ? Number(bat.voltage) : NaN;
  f.battery_load_test_passed = bat ? (bat.loadTestPassed ? 1 : 0) : NaN;

  const eng = rawReadings?.engine;
  f.ENGINE_inspected = inspectedMap?.ENGINE ? 1 : 0;
  f.engine_oil_bad = eng
    ? (/sludge|dark|dirty|metallic/i.test(eng.oilCondition || '') ? 1 : 0)
    : NaN;
  f.engine_leak_present = eng
    ? ((eng.leakObserved || 'none').toLowerCase() !== 'none' ? 1 : 0)
    : NaN;

  const sus = rawReadings?.suspension;
  f.SUSPENSION_inspected = inspectedMap?.SUSPENSION ? 1 : 0;
  f.suspension_leak = sus
    ? (/leak/i.test(sus.shockLeak || '') && !/none/i.test(sus.shockLeak || '') ? 1 : 0)
    : NaN;

  const trans = rawReadings?.transmission;
  f.TRANSMISSION_inspected = inspectedMap?.TRANSMISSION ? 1 : 0;
  f.transmission_hard_shift = trans ? (/hard/i.test(trans.gearShift || '') ? 1 : 0) : NaN;

  const cool = rawReadings?.cooling;
  f.COOLING_SYSTEM_inspected = inspectedMap?.COOLING ? 1 : 0;
  f.cooling_leak = cool
    ? (/leak/i.test(cool.leak || '') && !/none/i.test(cool.leak || '') ? 1 : 0)
    : NaN;

  const elec = rawReadings?.electrical;
  f.ELECTRICAL_SYSTEM_inspected = inspectedMap?.ELECTRICAL ? 1 : 0;
  f.electrical_fault = elec ? (/fault/i.test(elec.lights || '') ? 1 : 0) : NaN;

  return f;
}

/**
 * Builds the full named feature object the model was trained on, from the
 * real backend's own data shapes. Callers (inspectionController.js) pass in:
 *  - vehicle: the vehiclesDb record (fuelType, vehicleClass, usageType, year, odometerKm)
 *  - rawReadings / inspectedMap: exactly what createInspection() already has
 *  - coveragePct: overall.coveragePct from calculateVehicleHealth()
 *  - priorServiceStats: { count, totalCost, daysSinceLast } -- see
 *    serviceHistoryStats.js
 *  - dlUnresolvedDamageCount: 0 for now -- the real backend has no damage-
 *    finding/repair-status schema yet (mobile app's local mock does, but it
 *    never reaches this backend -- see design doc 16.9). Kept as a named
 *    parameter rather than hardcoded so it's one line to wire up later.
 */
export function buildFeatureRow({
  vehicle,
  rawReadings,
  inspectedMap,
  coveragePct,
  priorServiceStats,
  dlUnresolvedDamageCount = 0,
}) {
  const ageYears = Math.max(
    0.1,
    (Date.now() - new Date(vehicle.year, 0, 1).getTime()) / (365.25 * 24 * 3600 * 1000)
  );

  const row = {
    fuel_type: vehicle.fuelType,
    vehicle_class: vehicle.vehicleClass || 'Sedan',
    usage_type: vehicle.usageType || 'City',
    age_years: ageYears,
    odometer_km: vehicle.odometerKm,
    inspection_coverage_pct: coveragePct,
    prior_services_count: priorServiceStats?.count ?? 0,
    prior_services_total_cost: priorServiceStats?.totalCost ?? 0,
    days_since_last_service: priorServiceStats?.daysSinceLast ?? -1,
    dl_unresolved_damage_count: dlUnresolvedDamageCount,
    vibration_reported: rawReadings?.generalCondition?.vibrationReported ? 1 : 0,
    unusual_noise_reported: rawReadings?.generalCondition?.unusualNoiseReported ? 1 : 0,
    ...deriveComponentFeatures(rawReadings, inspectedMap, vehicle.vehicleClass),
  };

  return row;
}

// One-hot encodes the 3 categorical columns exactly as pandas' get_dummies
// did at export time (see export_onnx.py) and assembles the final ordered
// float32 vector per health_score_feature_order.json.
// Exported (not just used internally) so a parity test can call it directly
// with a known row and compare against the Python/onnxruntime output for
// that same row -- see backend/src/tests/healthScorePredictor.paritytest.js.
export function encodeToOrderedVector(row) {
  const { feature_order, categorical_onehot_columns } = getFeatureOrder();

  const expanded = { ...row };
  for (const [col, categories] of Object.entries(categorical_onehot_columns)) {
    const value = row[col];
    for (const cat of categories) {
      expanded[`${col === 'fuel_type' ? 'fuel' : col === 'vehicle_class' ? 'class' : 'usage'}_${cat}`] =
        value === cat ? 1 : 0;
    }
  }

  return Float32Array.from(feature_order.map((name) => {
    const v = expanded[name];
    return v === undefined || v === null ? NaN : Number(v);
  }));
}

/**
 * Runs the ONNX model on one vehicle/inspection feature set and returns the
 * predicted 0-100 health score (clipped, matching the Python side).
 */
export async function predictHealthScore(features) {
  const session = await getSession();
  const vector = encodeToOrderedVector(features);

  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];
  const tensor = new Tensor('float32', vector, [1, vector.length]);
  const results = await session.run({ [inputName]: tensor });
  const raw = Array.from(results[outputName].data)[0];

  return Math.round(clip(raw, 0, 100) * 10) / 10;
}
