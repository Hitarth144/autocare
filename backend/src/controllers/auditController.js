// Central Audit Trail Controller
// Implements immutable audit logging for all critical operations:
// Vehicle created/edited/archived, Inspection draft/finalize/amend/void, Service draft/finalize/correct/void.

export let auditLogsDb = [
  {
    id: 'aud-001',
    actorId: '1001',
    actorName: 'Ramesh Patel',
    actorRole: 'MECHANIC',
    action: 'VEHICLE_REGISTERED',
    entityType: 'VEHICLE',
    entityId: 'veh-001',
    vehicleId: 'veh-001',
    description: 'Vehicle GJ-01-AB-1234 (Hyundai Creta) registered for Rajesh Sharma',
    reason: null,
    ipAddress: '127.0.0.1',
    createdAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 'aud-002',
    actorId: '1001',
    actorName: 'Ramesh Patel',
    actorRole: 'MECHANIC',
    action: 'INSPECTION_FINALIZED',
    entityType: 'INSPECTION',
    entityId: 'insp-100',
    vehicleId: 'veh-001',
    description: 'Finalized 8-component inspection for GJ-01-AB-1234. Score: 82/100, Coverage: 100%',
    reason: 'Routine pre-monsoon comprehensive check',
    ipAddress: '127.0.0.1',
    createdAt: '2026-11-18T14:35:00Z',
  },
  {
    id: 'aud-003',
    actorId: '1002',
    actorName: 'Amit Solanki',
    actorRole: 'MECHANIC',
    action: 'INSPECTION_FINALIZED',
    entityType: 'INSPECTION',
    entityId: 'insp-101',
    vehicleId: 'veh-002',
    description: 'Finalized inspection for GJ-01-CD-5678. CRITICAL safety alert triggered on front brake pads',
    reason: 'Customer reported grinding noise during braking',
    ipAddress: '127.0.0.1',
    createdAt: '2026-11-15T11:00:00Z',
  },
];

export function addAuditLog({
  actorId = '1001',
  actorName = 'Ramesh Patel',
  actorRole = 'MECHANIC',
  action,
  entityType,
  entityId,
  vehicleId = null,
  description,
  reason = null,
  ipAddress = '127.0.0.1',
}) {
  const newEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorId,
    actorName,
    actorRole,
    action,
    entityType,
    entityId,
    vehicleId,
    description,
    reason,
    ipAddress,
    createdAt: new Date().toISOString(),
  };

  auditLogsDb.unshift(newEntry);
  return newEntry;
}

export function getAuditLogs(req, res) {
  try {
    const { vehicleId, entityType, actorId, action, limit = 50 } = req.query;

    let logs = [...auditLogsDb];

    if (vehicleId) {
      logs = logs.filter((l) => l.vehicleId === vehicleId);
    }
    if (entityType) {
      logs = logs.filter((l) => l.entityType.toUpperCase() === entityType.toUpperCase());
    }
    if (actorId) {
      logs = logs.filter((l) => l.actorId === actorId);
    }
    if (action) {
      logs = logs.filter((l) => l.action.toUpperCase() === action.toUpperCase());
    }

    // Sort newest first
    logs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = logs.length;
    const paginated = logs.slice(0, Number(limit));

    res.json({
      success: true,
      total,
      data: paginated,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
