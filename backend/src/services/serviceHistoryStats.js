// Prior-service-history aggregation used as ML health-score features
// (prior_services_count / prior_services_total_cost / days_since_last_service
// in healthScorePredictor.js). Reuses the same "live record" filter as the
// annual service-cost aggregation (design doc section 15): a VOIDED record
// and the superseded original of a CORRECTED pair are excluded, since only
// the current/live version of each service event should count.

/**
 * @param {string} vehicleId
 * @param {Date} asOfDate - only services strictly before this date count as "prior"
 * @param {Array} serviceRecordsDb - the full in-memory service records array
 * @returns {{ count: number, totalCost: number, daysSinceLast: number }}
 *          daysSinceLast is -1 when there is no prior service (matches the
 *          Python training data's convention exactly).
 */
export function getPriorServiceStats(vehicleId, asOfDate, serviceRecordsDb) {
  const relevant = serviceRecordsDb.filter(
    (s) =>
      s.vehicleId === vehicleId &&
      s.status === 'FINALIZED' &&
      new Date(s.serviceDate).getTime() < asOfDate.getTime()
  );

  const count = relevant.length;
  const totalCost = relevant.reduce((sum, s) => sum + (Number(s.totalCost) || 0), 0);

  let daysSinceLast = -1;
  if (relevant.length > 0) {
    const mostRecent = relevant.reduce((latest, s) =>
      new Date(s.serviceDate).getTime() > new Date(latest.serviceDate).getTime() ? s : latest
    );
    daysSinceLast = Math.round(
      (asOfDate.getTime() - new Date(mostRecent.serviceDate).getTime()) / 86400000
    );
  }

  return { count, totalCost, daysSinceLast };
}
