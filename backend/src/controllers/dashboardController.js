import { vehiclesDb } from './vehicleController.js';
import { inspectionsDb } from './inspectionController.js';
import { serviceRecordsDb } from './serviceController.js';
import { auditLogsDb } from './auditController.js';

// GET /api/dashboard/stats
export function getDashboardStats(req, res) {
  try {
    const today = new Date().toISOString().slice(0, 10);

    // Inspections stats
    const todayInspections = inspectionsDb.filter(
      (i) => i.date && i.date.startsWith(today) && i.status === 'FINALIZED'
    );
    const inProgressDrafts = inspectionsDb.filter((i) => i.status === 'DRAFT');
    const totalCompleted = inspectionsDb.filter(
      (i) => i.status === 'FINALIZED' || i.status === 'AMENDED'
    );

    // Active critical safety alerts across all finalized inspections
    const criticalAlerts = [];
    inspectionsDb.forEach((insp) => {
      if (insp.status !== 'VOIDED' && insp.alerts && Array.isArray(insp.alerts)) {
        insp.alerts.forEach((alert) => {
          if (alert.severity === 'CRITICAL' && alert.status !== 'RESOLVED') {
            criticalAlerts.push({
              ...alert,
              inspectionId: insp.id,
              regNumber: insp.regNumber,
              vehicleModel: insp.vehicleModel,
              date: insp.date,
            });
          }
        });
      }
    });

    // Recent vehicles (active, not archived)
    const activeVehicles = vehiclesDb.filter((v) => !v.isArchived);

    // Enrich active vehicles with latest inspection and service info
    const enrichedRecentVehicles = activeVehicles.slice(0, 8).map((veh) => {
      const vInsps = inspectionsDb
        .filter((i) => i.vehicleId === veh.id && i.status !== 'VOIDED')
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      const vServices = serviceRecordsDb
        .filter((s) => s.vehicleId === veh.id && s.status !== 'VOIDED')
        .sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));

      const latestInsp = vInsps[0] || null;
      const latestSrv = vServices[0] || null;

      // Active safety alerts for this vehicle
      const vehAlerts = criticalAlerts.filter((a) => a.vehicleId === veh.id);

      return {
        id: veh.id,
        regNumber: veh.regNumber,
        manufacturer: veh.manufacturer,
        model: veh.model,
        variant: veh.variant,
        year: veh.year,
        fuelType: veh.fuelType,
        odometerKm: veh.odometerKm,
        ownerName: veh.ownerName,
        ownerPhone: veh.ownerPhone,
        latestHealthScore: latestInsp ? latestInsp.overallHealth : null,
        latestCoverage: latestInsp ? latestInsp.coverage : null,
        latestInspectionDate: latestInsp ? latestInsp.date : null,
        latestServiceDate: latestSrv ? latestSrv.serviceDate : null,
        activeCriticalAlertsCount: vehAlerts.length,
        totalInspections: vInsps.length,
        totalServices: vServices.length,
      };
    });

    // Pending drafts (inspections + services)
    const pendingDrafts = [
      ...inProgressDrafts.map((d) => ({
        type: 'INSPECTION',
        id: d.id,
        vehicleId: d.vehicleId,
        regNumber: d.regNumber,
        date: d.date,
        coverage: d.coverage,
        mechanicName: d.mechanicName,
      })),
      ...serviceRecordsDb
        .filter((s) => s.status === 'DRAFT')
        .map((s) => ({
          type: 'SERVICE',
          id: s.id,
          vehicleId: s.vehicleId,
          regNumber: s.regNumber,
          date: s.serviceDate,
          serviceType: s.serviceType,
          totalCost: s.totalCost,
          mechanicName: s.mechanicName,
        })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    // Recent activity from audit logs
    const recentActivity = auditLogsDb.slice(0, 10);

    res.json({
      success: true,
      stats: {
        todayCompletedCount: todayInspections.length,
        inProgressDraftCount: inProgressDrafts.length,
        totalCompletedCount: totalCompleted.length,
        totalActiveVehicles: activeVehicles.length,
        activeCriticalAlertsCount: criticalAlerts.length,
        pendingDraftsTotal: pendingDrafts.length,
        totalServicesLogged: serviceRecordsDb.filter((s) => s.status !== 'VOIDED').length,
      },
      criticalAlerts: criticalAlerts.slice(0, 10),
      pendingDrafts: pendingDrafts.slice(0, 10),
      recentVehicles: enrichedRecentVehicles,
      recentActivity,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
