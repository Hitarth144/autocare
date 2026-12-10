/**
 * AUTO CARE INTELLIGENCE - INDEPENDENT SAFETY ASSESSMENT SYSTEM
 *
 * Core Principle: A high overall health score must NEVER conceal a critical hazard.
 * Safety evaluation is independent of weighted health percentages.
 */

export const evaluateCriticalSafety = (vehicleId, inspectionId, rawReadings) => {
  const alerts = [];

  // 1. Brake Safety Evaluation
  if (rawReadings.brakes) {
    const padMm = Number(rawReadings.brakes.padThicknessMm);
    if (!isNaN(padMm) && padMm < 2.0) {
      alerts.push({
        vehicleId,
        inspectionId,
        component: 'BRAKES',
        severity: 'CRITICAL',
        title: 'Brake Pad Thickness Below Legal Safety Limit',
        description: `Front brake pads measured at ${padMm}mm (safety threshold is 2.0mm). Extreme risk of brake fade and rotor damage.`,
        actionRequired: 'Replace front brake pad set immediately. Do not operate on highways.',
      });
    }

    if (rawReadings.brakes.discCondition) {
      const disc = String(rawReadings.brakes.discCondition).toLowerCase();
      if (disc.includes('crack') || disc.includes('fracture')) {
        alerts.push({
          vehicleId,
          inspectionId,
          component: 'BRAKES',
          severity: 'CRITICAL',
          title: 'Structural Brake Rotor Fracture / Severe Scoring',
          description: 'Visible structural cracks or concentric grooving detected on disc rotor.',
          actionRequired: 'Replace brake disc rotor pair before vehicle is returned to service.',
        });
      }
    }
  }

  // 2. Tyre Safety Evaluation
  if (rawReadings.tyres) {
    if (rawReadings.tyres.hasBulgeOrCrack) {
      alerts.push({
        vehicleId,
        inspectionId,
        component: 'TYRES',
        severity: 'CRITICAL',
        title: 'Tyre Sidewall Impact Bulge / Fracture',
        description: 'Internal tyre ply damage causing an external sidewall bubble/bulge. High probability of high-speed catastrophic blowout.',
        actionRequired: 'Mount spare tyre immediately; replace affected tyre before driving.',
      });
    }

    const treadMm = Number(rawReadings.tyres.treadDepthMm);
    if (!isNaN(treadMm) && treadMm < 1.6) {
      alerts.push({
        vehicleId,
        inspectionId,
        component: 'TYRES',
        severity: 'CRITICAL',
        title: 'Tyre Tread Depth Below Statutory Minimum',
        description: `Tyre tread measured at ${treadMm}mm (legal minimum is 1.6mm). Severe loss of wet grip and aquaplaning hazard.`,
        actionRequired: 'Replace affected tyre pair immediately.',
      });
    }
  }

  // 3. Engine & Fluid Safety
  if (rawReadings.engine) {
    if (rawReadings.engine.oilLeakage) {
      const leak = String(rawReadings.engine.oilLeakage).toLowerCase();
      if (leak.includes('heavy') || leak.includes('active drip') || leak.includes('gushing')) {
        alerts.push({
          vehicleId,
          inspectionId,
          component: 'ENGINE',
          severity: 'CRITICAL',
          title: 'Active High-Rate Fluid Leak Detected',
          description: 'High-rate oil or fluid loss observed under engine sump/gasket. Risk of catastrophic engine seizure or fire hazard.',
          actionRequired: 'Tow to service facility or replace affected gasket before operation.',
        });
      }
    }
  }

  // 4. Reported Symptoms (General Vehicle Condition)
  // These are soft, customer/mechanic-reported observations, not measured
  // thresholds -- flagged as WARNING (not CRITICAL) so they prompt a closer
  // look without implying the same certainty as a measured safety breach.
  // See claude/ml-health-engine-design.md section 16.8.
  if (rawReadings.generalCondition) {
    const { vibrationReported, unusualNoiseReported } = rawReadings.generalCondition;

    if (vibrationReported) {
      alerts.push({
        vehicleId,
        inspectionId,
        component: 'GENERAL',
        severity: 'WARNING',
        title: 'Vibration Reported While Driving',
        description: 'Vibration was reported during this inspection. Possible causes include wheel balance, tyre condition, brake rotor runout, or suspension wear.',
        actionRequired: 'Perform wheel balancing/alignment check and inspect brakes and suspension for the reported vibration.',
      });
    }

    if (unusualNoiseReported) {
      alerts.push({
        vehicleId,
        inspectionId,
        component: 'GENERAL',
        severity: 'WARNING',
        title: 'Unusual Noise Reported',
        description: 'An unusual noise was reported during this inspection. Source not yet isolated to a specific component.',
        actionRequired: 'Road-test the vehicle and isolate the noise source (engine, suspension, brakes, or exhaust).',
      });
    }
  }

  return alerts;
};
