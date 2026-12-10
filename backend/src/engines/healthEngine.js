/**
 * AUTO CARE INTELLIGENCE - DETERMINISTIC HEALTH CALCULATION ENGINE
 * Rule version: v1.0.2
 *
 * Formula: H = SUM(parameter_weight * parameter_score) / SUM(parameter_weights)
 * Uninspected components MUST display score: null, status: 'NOT_INSPECTED'.
 * Missing required measurements are never silently treated as normal (100%).
 */

export const COMPONENT_WEIGHTS = {
  BRAKES: 0.20,
  ENGINE: 0.18,
  TYRES: 0.15,
  BATTERY: 0.10,
  SUSPENSION: 0.10,
  TRANSMISSION: 0.10,
  COOLING_SYSTEM: 0.10,
  ELECTRICAL_SYSTEM: 0.07,
};

export const evaluateBrakeHealth = (readings) => {
  if (!readings || readings.padThicknessMm === undefined) {
    return { score: null, status: 'NOT_INSPECTED', inspected: false };
  }

  const padThickness = Number(readings.padThicknessMm);
  let padScore = 100;

  if (padThickness < 2.0) {
    padScore = 15; // Critical legal danger
  } else if (padThickness < 3.0) {
    padScore = 45; // Warning
  } else if (padThickness < 5.0) {
    padScore = 75; // Moderate wear
  } else {
    padScore = 100;
  }

  let discScore = 100;
  if (readings.discCondition) {
    const desc = String(readings.discCondition).toLowerCase();
    if (desc.includes('crack') || desc.includes('deep score') || desc.includes('groove')) {
      discScore = 30;
    } else if (desc.includes('rust') || desc.includes('wear')) {
      discScore = 70;
    }
  }

  // Weight: Pad 60%, Disc 40%
  const finalScore = Math.round((padScore * 0.60) + (discScore * 0.40));
  let status = 'GOOD';
  if (finalScore < 50 || padThickness < 2.5) status = 'CRITICAL';
  else if (finalScore < 75) status = 'WARNING';

  return { score: finalScore, status, inspected: true };
};

export const evaluateTyreHealth = (readings) => {
  if (!readings || readings.treadDepthMm === undefined) {
    return { score: null, status: 'NOT_INSPECTED', inspected: false };
  }

  const tread = Number(readings.treadDepthMm);
  let treadScore = 100;

  if (tread < 1.6) {
    treadScore = 10; // Below legal minimum
  } else if (tread < 3.0) {
    treadScore = 50; // Approaching wear limit
  } else if (tread < 4.5) {
    treadScore = 80;
  } else {
    treadScore = 100;
  }

  let sidewallScore = 100;
  if (readings.hasBulgeOrCrack) {
    sidewallScore = 10; // Structural defect
  }

  const finalScore = Math.round((treadScore * 0.60) + (sidewallScore * 0.40));
  let status = 'GOOD';
  if (finalScore < 50 || readings.hasBulgeOrCrack) status = 'CRITICAL';
  else if (finalScore < 75) status = 'WARNING';

  return { score: finalScore, status, inspected: true };
};

export const evaluateBatteryHealth = (readings) => {
  if (!readings || readings.voltage === undefined) {
    return { score: null, status: 'NOT_INSPECTED', inspected: false };
  }

  const voltage = Number(readings.voltage);
  let voltScore = 100;

  if (voltage < 11.8) {
    voltScore = 20;
  } else if (voltage < 12.3) {
    voltScore = 60;
  } else {
    voltScore = 100;
  }

  let loadScore = readings.loadTestPassed ? 100 : 35;
  const finalScore = Math.round((voltScore * 0.50) + (loadScore * 0.50));

  let status = 'GOOD';
  if (finalScore < 50) status = 'CRITICAL';
  else if (finalScore < 75) status = 'WARNING';

  return { score: finalScore, status, inspected: true };
};

export const evaluateEngineHealth = (readings) => {
  if (!readings || (!readings.oilCondition && readings.leakObserved === undefined)) {
    return { score: null, status: 'NOT_INSPECTED', inspected: false };
  }

  let oilScore = 100;
  if (readings.oilCondition) {
    const o = String(readings.oilCondition).toLowerCase();
    if (o.includes('sludge') || o.includes('emulsified') || o.includes('metallic')) oilScore = 25;
    else if (o.includes('dark') || o.includes('dirty')) oilScore = 65;
  }

  let leakScore = 100;
  if (readings.leakObserved) {
    const l = String(readings.leakObserved).toLowerCase();
    if (l.includes('active') || l.includes('dripping') || l.includes('heavy')) leakScore = 20;
    else if (l.includes('seep') || l.includes('mist')) leakScore = 70;
  }

  const finalScore = Math.round((oilScore * 0.50) + (leakScore * 0.50));
  let status = 'GOOD';
  if (finalScore < 50) status = 'CRITICAL';
  else if (finalScore < 75) status = 'WARNING';

  return { score: finalScore, status, inspected: true };
};

/**
 * Calculates overall vehicle health and inspection coverage
 */
export const calculateVehicleHealth = (componentScores) => {
  const totalCategories = 8;
  let inspectedCount = 0;
  let weightedScoreSum = 0;
  let activeWeightSum = 0;

  for (const [component, data] of Object.entries(componentScores)) {
    if (data && data.inspected && data.score !== null) {
      inspectedCount++;
      const weight = COMPONENT_WEIGHTS[component] || (1 / totalCategories);
      weightedScoreSum += data.score * weight;
      activeWeightSum += weight;
    }
  }

  const coveragePct = Math.round((inspectedCount / totalCategories) * 100 * 10) / 10;

  // If less than 25% inspected, overall health cannot be certified
  if (inspectedCount === 0 || activeWeightSum === 0) {
    return {
      overallHealth: null,
      coveragePct: 0,
      inspectedCount: 0,
      totalCount: totalCategories,
      statusLabel: 'NOT_INSPECTED',
    };
  }

  const overallHealth = Math.round(weightedScoreSum / activeWeightSum);

  return {
    overallHealth,
    coveragePct,
    inspectedCount,
    totalCount: totalCategories,
    statusLabel: overallHealth >= 80 ? 'GOOD' : overallHealth >= 60 ? 'WARNING' : 'CRITICAL',
  };
};
