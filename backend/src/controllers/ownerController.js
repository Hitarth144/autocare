// Owner Controller: Customer/Vehicle Owner API endpoints
// Provides vehicle data, dashboard metrics, health trends, combined history,
// recommendations, alerts, and profile management with strict customer data isolation.

import { vehiclesDb } from './vehicleController.js';
import { inspectionsDb } from './inspectionController.js';
import { serviceRecordsDb } from './serviceController.js';
import { addAuditLog } from './auditController.js';

// Seed Customer Profiles
export let ownerProfilesDb = [
  {
    id: 'own-001',
    name: 'Rajesh Sharma',
    phone: '9876543210',
    email: 'rajesh.sharma@example.com',
    address: 'Vastrapur, Ahmedabad, Gujarat',
    notificationPreferences: {
      criticalAlerts: true,
      serviceReminders: true,
      inspectionReports: true,
    },
    createdAt: '2026-02-01T10:00:00Z',
    updatedAt: '2026-11-20T11:00:00Z',
  },
  {
    id: 'own-002',
    name: 'Priya Patel',
    phone: '9823456789',
    email: 'priya.patel@example.com',
    address: 'Navrangpura, Ahmedabad, Gujarat',
    notificationPreferences: {
      criticalAlerts: true,
      serviceReminders: true,
      inspectionReports: true,
    },
    createdAt: '2026-04-12T09:00:00Z',
    updatedAt: '2026-11-10T16:20:00Z',
  },
  {
    id: 'own-003',
    name: 'Vikram Desai',
    phone: '9898123456',
    email: 'vikram.desai@example.com',
    address: 'Bodakdev, Ahmedabad, Gujarat',
    notificationPreferences: {
      criticalAlerts: true,
      serviceReminders: true,
      inspectionReports: true,
    },
    createdAt: '2026-03-10T14:30:00Z',
    updatedAt: '2026-11-18T10:15:00Z',
  },
];

// Helper: Authorize owner and verify vehicle ownership
export function verifyOwnerVehicle(ownerPhoneOrId, vehicleId) {
  const vehicle = vehiclesDb.find(
    (v) =>
      v.id === vehicleId &&
      (v.ownerPhone === ownerPhoneOrId || v.ownerId === ownerPhoneOrId) &&
      !v.isArchived
  );
  return vehicle || null;
}

// GET /api/owner/vehicles
export function getOwnerVehicles(req, res) {
  try {
    const { ownerPhone, ownerId } = req.query;
    const phoneOrId = ownerPhone || ownerId;

    if (!phoneOrId) {
      return res.status(400).json({ success: false, message: 'ownerPhone or ownerId is required.' });
    }

    const customerVehicles = vehiclesDb.filter(
      (v) =>
        (v.ownerPhone === phoneOrId || v.ownerId === phoneOrId) &&
        !v.isArchived
    );

    // Enrich each vehicle with latest health score and critical alerts
    const enriched = customerVehicles.map((veh) => {
      const vInsps = inspectionsDb
        .filter((i) => i.vehicleId === veh.id && i.status !== 'VOIDED')
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      const latestInsp = vInsps[0] || null;

      const criticalAlerts = [];
      if (latestInsp?.alerts) {
        latestInsp.alerts.forEach((a) => {
          if (a.severity === 'CRITICAL') criticalAlerts.push(a);
        });
      }

      return {
        id: veh.id,
        regNumber: veh.regNumber,
        manufacturer: veh.manufacturer,
        model: veh.model,
        variant: veh.variant,
        year: veh.year,
        fuelType: veh.fuelType,
        odometerKm: veh.odometerKm,
        latestHealthScore: latestInsp?.overallHealth ?? null,
        latestCoverage: latestInsp?.coverage ?? 0,
        hasCriticalAlert: criticalAlerts.length > 0,
        criticalAlertsCount: criticalAlerts.length,
        lastInspectionDate: latestInsp?.date ?? null,
      };
    });

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/owner/vehicles/:id/dashboard
export function getOwnerVehicleDashboard(req, res) {
  try {
    const { id } = req.params;
    const { ownerPhone, ownerId } = req.query;
    const phoneOrId = ownerPhone || ownerId;

    const vehicle = verifyOwnerVehicle(phoneOrId, id);
    if (!vehicle) {
      return res.status(403).json({
        success: false,
        message: 'Vehicle not found or you are not authorized to view this vehicle.',
      });
    }

    // Latest finalized/amended inspection
    const vInsps = inspectionsDb
      .filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED')
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const latestInsp = vInsps[0] || null;

    // Latest service record
    const vServices = serviceRecordsDb
      .filter((s) => s.vehicleId === vehicle.id && s.status !== 'VOIDED')
      .sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));
    const latestService = vServices[0] || null;

    // Critical Alerts
    const criticalAlerts = [];
    if (latestInsp?.alerts) {
      latestInsp.alerts.forEach((a) => {
        if (a.severity === 'CRITICAL') {
          criticalAlerts.push(a);
        }
      });
    }

    // Health Category State
    let healthState = 'NO_INSPECTION';
    if (latestInsp) {
      if (criticalAlerts.length > 0) {
        healthState = 'CRITICAL_HAZARD';
      } else if (latestInsp.coverage < 100) {
        healthState = 'INCOMPLETE';
      } else if (latestInsp.overallHealth >= 80) {
        healthState = 'HEALTHY';
      } else if (latestInsp.overallHealth >= 60) {
        healthState = 'NEEDS_ATTENTION';
      } else {
        healthState = 'POOR';
      }
    }

    // Maintenance Due Calculation
    let maintenanceDue = null;
    if (latestService?.nextServiceDueDate || latestService?.nextServiceDueOdometerKm) {
      const now = new Date();
      let isOverdue = false;
      let isDueSoon = false;

      if (latestService.nextServiceDueDate) {
        const dueDate = new Date(latestService.nextServiceDueDate);
        const diffDays = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) isOverdue = true;
        else if (diffDays <= 30) isDueSoon = true;
      }

      if (latestService.nextServiceDueOdometerKm && vehicle.odometerKm) {
        const kmLeft = latestService.nextServiceDueOdometerKm - vehicle.odometerKm;
        if (kmLeft <= 0) isOverdue = true;
        else if (kmLeft <= 1000) isDueSoon = true;
      }

      maintenanceDue = {
        dueDate: latestService.nextServiceDueDate,
        dueOdometerKm: latestService.nextServiceDueOdometerKm,
        isOverdue,
        isDueSoon,
        serviceType: latestService.serviceType,
      };
    }

    res.json({
      success: true,
      data: {
        vehicle: {
          id: vehicle.id,
          regNumber: vehicle.regNumber,
          manufacturer: vehicle.manufacturer,
          model: vehicle.model,
          variant: vehicle.variant,
          year: vehicle.year,
          fuelType: vehicle.fuelType,
          odometerKm: vehicle.odometerKm,
          ownerName: vehicle.ownerName,
        },
        healthState,
        latestInspection: latestInsp,
        latestService: latestService
          ? {
              id: latestService.id,
              serviceDate: latestService.serviceDate,
              serviceType: latestService.serviceType,
              odometerKm: latestService.odometerKm,
              totalCost: latestService.totalCost,
              partsCount: latestService.parts ? latestService.parts.length : 0,
            }
          : null,
        criticalAlerts,
        recommendations: latestInsp?.recommendations || [],
        maintenanceDue,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/owner/vehicles/:id/trends
export function getOwnerVehicleTrends(req, res) {
  try {
    const { id } = req.params;
    const { ownerPhone, ownerId, range = 'all' } = req.query;
    const phoneOrId = ownerPhone || ownerId;

    const vehicle = verifyOwnerVehicle(phoneOrId, id);
    if (!vehicle) {
      return res.status(403).json({ success: false, message: 'Vehicle not found or unauthorized.' });
    }

    let insps = inspectionsDb
      .filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED')
      .sort((a, b) => new Date(a.date) - new Date(b.date)); // chronological order

    // Apply Range Filter
    const now = new Date();
    if (range === '3m') {
      const cut = new Date(now.setMonth(now.getMonth() - 3));
      insps = insps.filter((i) => new Date(i.date) >= cut);
    } else if (range === '6m') {
      const cut = new Date(now.setMonth(now.getMonth() - 6));
      insps = insps.filter((i) => new Date(i.date) >= cut);
    } else if (range === '1y') {
      const cut = new Date(now.setFullYear(now.getFullYear() - 1));
      insps = insps.filter((i) => new Date(i.date) >= cut);
    }

    const dataPoints = insps.map((insp, idx) => {
      const prev = idx > 0 ? insps[idx - 1] : null;
      const scoreDiff = prev && insp.overallHealth != null && prev.overallHealth != null
        ? Math.round((insp.overallHealth - prev.overallHealth) * 10) / 10
        : null;

      return {
        id: insp.id,
        date: insp.date,
        formattedDate: new Date(insp.date).toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        }),
        overallHealth: insp.overallHealth,
        coverage: insp.coverage,
        odometerKm: insp.odometerKm,
        ruleVersion: insp.ruleVersion,
        mechanicName: insp.mechanicName,
        criticalCount: insp.criticalCount || 0,
        scoreDiff,
        components: insp.components || [],
      };
    });

    res.json({
      success: true,
      vehicle: {
        id: vehicle.id,
        regNumber: vehicle.regNumber,
        model: `${vehicle.manufacturer} ${vehicle.model}`,
      },
      range,
      totalPoints: dataPoints.length,
      data: dataPoints,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/owner/vehicles/:id/history
export function getOwnerVehicleHistory(req, res) {
  try {
    const { id } = req.params;
    const { ownerPhone, ownerId, filter = 'ALL' } = req.query;
    const phoneOrId = ownerPhone || ownerId;

    const vehicle = verifyOwnerVehicle(phoneOrId, id);
    if (!vehicle) {
      return res.status(403).json({ success: false, message: 'Vehicle not found or unauthorized.' });
    }

    const timeline = [];

    // Add Inspections
    if (filter === 'ALL' || filter === 'INSPECTIONS') {
      const insps = inspectionsDb.filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED');
      insps.forEach((insp) => {
        timeline.push({
          type: 'INSPECTION',
          id: insp.id,
          date: insp.date,
          odometerKm: insp.odometerKm,
          mechanicName: insp.mechanicName,
          status: insp.status,
          title: `Multi-Point Inspection (${insp.coverage}% Coverage)`,
          overallHealth: insp.overallHealth,
          coverage: insp.coverage,
          notes: insp.notes,
          criticalCount: insp.criticalCount || 0,
          components: insp.components || [],
          alerts: insp.alerts || [],
          recommendations: insp.recommendations || [],
          amendedFromId: insp.amendedFromId,
        });
      });
    }

    // Add Services
    if (filter === 'ALL' || filter === 'SERVICES') {
      const srvs = serviceRecordsDb.filter((s) => s.vehicleId === vehicle.id && s.status !== 'VOIDED');
      srvs.forEach((srv) => {
        timeline.push({
          type: 'SERVICE',
          id: srv.id,
          date: srv.serviceDate,
          odometerKm: srv.odometerKm,
          mechanicName: srv.mechanicName,
          status: srv.status,
          title: srv.serviceType,
          workPerformed: srv.workPerformed,
          parts: srv.parts || [],
          partsCost: srv.partsCost,
          labourCost: srv.labourCost,
          totalCost: srv.totalCost,
          remarks: srv.remarks,
          nextServiceDueDate: srv.nextServiceDueDate,
          nextServiceDueOdometerKm: srv.nextServiceDueOdometerKm,
          correctedFromId: srv.correctedFromId,
        });
      });
    }

    // Sort newest first
    timeline.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({
      success: true,
      vehicle: {
        id: vehicle.id,
        regNumber: vehicle.regNumber,
      },
      count: timeline.length,
      data: timeline,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/owner/vehicles/:id/alerts
export function getOwnerVehicleAlerts(req, res) {
  try {
    const { id } = req.params;
    const { ownerPhone, ownerId } = req.query;
    const phoneOrId = ownerPhone || ownerId;

    const vehicle = verifyOwnerVehicle(phoneOrId, id);
    if (!vehicle) {
      return res.status(403).json({ success: false, message: 'Vehicle not found or unauthorized.' });
    }

    const alerts = [];

    // Inspections alerts
    const vInsps = inspectionsDb.filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED');
    vInsps.forEach((insp) => {
      if (insp.alerts) {
        insp.alerts.forEach((alt) => {
          alerts.push({
            id: alt.id,
            vehicleId: vehicle.id,
            regNumber: vehicle.regNumber,
            type: 'SAFETY_HAZARD',
            severity: alt.severity || 'CRITICAL',
            title: alt.title,
            body: alt.description,
            actionRequired: alt.actionRequired,
            component: alt.component,
            date: insp.date,
            relatedInspectionId: insp.id,
            read: false,
          });
        });
      }
    });

    // Maintenance Due alert
    const vServices = serviceRecordsDb.filter((s) => s.vehicleId === vehicle.id && s.status !== 'VOIDED');
    const latestService = vServices[0];
    if (latestService?.nextServiceDueDate) {
      const now = new Date();
      const dueDate = new Date(latestService.nextServiceDueDate);
      const diffDays = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));

      if (diffDays <= 30) {
        alerts.push({
          id: `alt-due-${vehicle.id}`,
          vehicleId: vehicle.id,
          regNumber: vehicle.regNumber,
          type: 'MAINTENANCE_DUE',
          severity: diffDays < 0 ? 'CRITICAL' : 'WARNING',
          title: diffDays < 0 ? 'Scheduled Service Overdue' : 'Scheduled Service Approaching',
          body: `Next service (${latestService.serviceType}) was due by ${new Date(latestService.nextServiceDueDate).toLocaleDateString('en-IN')}. Current Odo: ${vehicle.odometerKm} km.`,
          actionRequired: 'Book workshop appointment for scheduled maintenance.',
          component: 'General',
          date: new Date().toISOString(),
          relatedServiceId: latestService.id,
          read: false,
        });
      }
    }

    // Sort newest first
    alerts.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({
      success: true,
      count: alerts.length,
      data: alerts,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// PUT /api/owner/profile
export function updateOwnerProfile(req, res) {
  try {
    const { ownerPhone, ownerId, name, email, address, notificationPreferences } = req.body;
    const phoneOrId = ownerPhone || ownerId;

    if (!phoneOrId) {
      return res.status(400).json({ success: false, message: 'ownerPhone or ownerId is required.' });
    }

    const idx = ownerProfilesDb.findIndex((o) => o.phone === phoneOrId || o.id === phoneOrId);
    let owner = null;

    if (idx >= 0) {
      owner = ownerProfilesDb[idx];
      if (name) owner.name = name.trim();
      if (email) owner.email = email.trim().toLowerCase();
      if (address) owner.address = address.trim();
      if (notificationPreferences) {
        owner.notificationPreferences = { ...owner.notificationPreferences, ...notificationPreferences };
      }
      owner.updatedAt = new Date().toISOString();
    } else {
      owner = {
        id: `own-${Date.now()}`,
        name: name ? name.trim() : 'Customer',
        phone: phoneOrId,
        email: email ? email.trim().toLowerCase() : null,
        address: address ? address.trim() : null,
        notificationPreferences: notificationPreferences || {
          criticalAlerts: true,
          serviceReminders: true,
          inspectionReports: true,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      ownerProfilesDb.push(owner);
    }

    // Update vehicles owned by this customer
    vehiclesDb.forEach((v) => {
      if (v.ownerPhone === owner.phone || v.ownerId === owner.id) {
        if (name) v.ownerName = owner.name;
        if (email) v.ownerEmail = owner.email;
        if (address) v.ownerAddress = owner.address;
        v.updatedAt = new Date().toISOString();
      }
    });

    addAuditLog({
      actorId: owner.id,
      actorName: owner.name,
      actorRole: 'OWNER',
      action: 'OWNER_PROFILE_UPDATED',
      entityType: 'USER',
      entityId: owner.id,
      description: `Owner ${owner.name} updated profile details.`,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: owner,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
