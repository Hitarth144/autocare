/**
 * AUTO CARE INTELLIGENCE - MAINTENANCE RECOMMENDATION ENGINE
 * Generates actionable recommendations derived strictly from recorded findings & mileage.
 */

export const generateRecommendations = (vehicleId, inspectionId, rawReadings, currentOdometerKm) => {
  const recommendations = [];

  // Brakes
  if (rawReadings.brakes && rawReadings.brakes.padThicknessMm) {
    const pad = Number(rawReadings.brakes.padThicknessMm);
    if (pad < 3.5 && pad >= 2.0) {
      recommendations.push({
        vehicleId,
        inspectionId,
        component: 'BRAKES',
        detectedFinding: `Brake pad thickness at ${pad}mm (approaching replacement threshold of 3.0mm).`,
        recommendedAction: 'Schedule front brake pad replacement and inspect fluid level.',
        priority: 'MEDIUM',
        timeframe: 'Within 30 days or 1,500 km',
      });
    }
  }

  // Tyres
  if (rawReadings.tyres && rawReadings.tyres.treadDepthMm) {
    const tread = Number(rawReadings.tyres.treadDepthMm);
    if (tread < 3.5 && tread >= 1.6) {
      recommendations.push({
        vehicleId,
        inspectionId,
        component: 'TYRES',
        detectedFinding: `Tyre tread depth worn to ${tread}mm.`,
        recommendedAction: 'Perform 4-wheel rotation, wheel alignment, and prepare for replacement.',
        priority: 'MEDIUM',
        timeframe: 'Within next 2,000 km',
      });
    }
  }

  // Battery
  if (rawReadings.battery && rawReadings.battery.voltage) {
    const v = Number(rawReadings.battery.voltage);
    if (v < 12.3 && v >= 11.8) {
      recommendations.push({
        vehicleId,
        inspectionId,
        component: 'BATTERY',
        detectedFinding: `Battery resting voltage low (${v}V).`,
        recommendedAction: 'Perform high-rate alternator charge test and clean terminal clamps.',
        priority: 'LOW',
        timeframe: 'Within 2 weeks',
      });
    }
  }

  // General Condition (reported symptoms -- see
  // claude/ml-health-engine-design.md section 16.8)
  if (rawReadings.generalCondition && rawReadings.generalCondition.vibrationReported) {
    recommendations.push({
      vehicleId,
      inspectionId,
      component: 'GENERAL',
      detectedFinding: 'Vibration reported while driving.',
      recommendedAction: 'Check wheel balance/alignment and inspect brakes and suspension.',
      priority: 'MEDIUM',
      timeframe: 'Next workshop visit',
    });
  }

  if (rawReadings.generalCondition && rawReadings.generalCondition.unusualNoiseReported) {
    recommendations.push({
      vehicleId,
      inspectionId,
      component: 'GENERAL',
      detectedFinding: 'Unusual noise reported.',
      recommendedAction: 'Road-test and isolate the noise source before next long trip.',
      priority: 'MEDIUM',
      timeframe: 'Next workshop visit',
    });
  }

  // Odometer intervals
  if (currentOdometerKm && currentOdometerKm % 10000 > 9000) {
    recommendations.push({
      vehicleId,
      inspectionId,
      component: 'ENGINE',
      detectedFinding: `Vehicle odometer (${currentOdometerKm} km) is within 1,000 km of 10,000km periodic service cycle.`,
      recommendedAction: 'Schedule periodic oil & filter change per manufacturer maintenance schedule.',
      priority: 'MEDIUM',
      timeframe: 'Within 1,000 km',
    });
  }

  return recommendations;
};
