import { vehiclesDb } from './vehicleController.js';
import { addAuditLog } from './auditController.js';

export let serviceRecordsDb = [
  {
    id: 'srv-001',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    mechanicId: '1001',
    mechanicName: 'Ramesh Patel',
    serviceDate: '2026-10-10T10:30:00Z',
    odometerKm: 30000,
    serviceType: 'Periodic Scheduled Service (30,000 km)',
    component: 'General / Engine / Filters',
    workPerformed: 'Replaced engine oil and oil filter. Cleaned air filter and AC cabin filter. Inspected all fluid levels, brake wear, and battery terminal voltage.',
    remarks: 'Vehicle running smoothly. Next transmission fluid flush recommended at 40,000 km.',
    labourCost: 1500,
    parts: [
      {
        id: 'prt-001',
        partName: 'Fully Synthetic 5W-30 Engine Oil (3.5L)',
        partNumber: 'OIL-SYN-5W30',
        quantity: 1,
        unitCost: 2400,
        lineTotal: 2400,
      },
      {
        id: 'prt-002',
        partName: 'Engine Oil Filter Cartridge',
        partNumber: 'FLT-HYU-8821',
        quantity: 1,
        unitCost: 350,
        lineTotal: 350,
      },
      {
        id: 'prt-003',
        partName: 'Air Filter Element',
        partNumber: 'AIR-HYU-1029',
        quantity: 1,
        unitCost: 550,
        lineTotal: 550,
      },
      {
        id: 'prt-004',
        partName: 'Windshield Washer Fluid (1L)',
        partNumber: 'WSH-CONC-01',
        quantity: 2,
        unitCost: 120,
        lineTotal: 240,
      },
    ],
    partsCost: 3540,
    totalCost: 5040,
    status: 'FINALIZED',
    voidReason: null,
    correctedFromId: null,
    nextServiceDueDate: '2027-04-10T00:00:00Z',
    nextServiceDueOdometerKm: 40000,
    invoicePhotoUrl: null,
    createdAt: '2026-10-10T14:00:00Z',
    updatedAt: '2026-10-10T14:00:00Z',
  },
  {
    id: 'srv-002',
    vehicleId: 'veh-002',
    regNumber: 'GJ-01-CD-5678',
    mechanicId: '1002',
    mechanicName: 'Amit Solanki',
    serviceDate: '2026-11-16T09:30:00Z',
    odometerKm: 58200,
    serviceType: 'Brake Overhaul & Fluid Flush',
    component: 'Brakes',
    workPerformed: 'Replaced front ceramic brake pads and resurfaced both front brake rotors. Flushed old DOT 4 brake fluid and bled hydraulic brake lines.',
    remarks: 'Critical brake warning resolved. Brakes tested on rolling dyno; pedal feel firm with prompt deceleration.',
    labourCost: 2200,
    parts: [
      {
        id: 'prt-005',
        partName: 'Front Ceramic Brake Pad Set',
        partNumber: 'BP-HON-CFT-09',
        quantity: 1,
        unitCost: 3200,
        lineTotal: 3200,
      },
      {
        id: 'prt-006',
        partName: 'DOT 4 High Temp Brake Fluid (500ml)',
        partNumber: 'DOT4-HT-500',
        quantity: 2,
        unitCost: 450,
        lineTotal: 900,
      },
      {
        id: 'prt-007',
        partName: 'Brake Caliper Pin Grease Sachet',
        partNumber: 'GRS-CAL-10G',
        quantity: 2,
        unitCost: 80,
        lineTotal: 160,
      },
    ],
    partsCost: 4260,
    totalCost: 6460,
    status: 'FINALIZED',
    voidReason: null,
    correctedFromId: null,
    nextServiceDueDate: '2027-05-16T00:00:00Z',
    nextServiceDueOdometerKm: 68000,
    invoicePhotoUrl: null,
    createdAt: '2026-11-16T12:00:00Z',
    updatedAt: '2026-11-16T12:00:00Z',
  },
];

// Calculation helper strictly enforced on the backend
export function calculateServiceTotals(parts = [], labourCost = 0) {
  const sanitizedLabour = Number(labourCost) >= 0 ? Number(labourCost) : 0;
  
  const processedParts = parts.map((part, index) => {
    const qty = Number(part.quantity) > 0 ? Number(part.quantity) : 1;
    const unitCost = Number(part.unitCost) >= 0 ? Number(part.unitCost) : 0;
    const lineTotal = Math.round(qty * unitCost * 100) / 100;
    return {
      id: part.id || `prt-${Date.now()}-${index}`,
      partName: (part.partName || '').trim(),
      partNumber: part.partNumber ? String(part.partNumber).trim() : null,
      quantity: qty,
      unitCost,
      lineTotal,
    };
  });

  const partsCost = processedParts.reduce((sum, p) => sum + p.lineTotal, 0);
  const roundedPartsCost = Math.round(partsCost * 100) / 100;
  const totalCost = Math.round((roundedPartsCost + sanitizedLabour) * 100) / 100;

  return {
    parts: processedParts,
    partsCost: roundedPartsCost,
    labourCost: sanitizedLabour,
    totalCost,
  };
}

// GET /api/services
export function getServices(req, res) {
  try {
    const { vehicleId, regNumber, status, mechanicId, limit = 50 } = req.query;

    let results = [...serviceRecordsDb];

    if (vehicleId) {
      results = results.filter((s) => s.vehicleId === vehicleId);
    }
    if (regNumber) {
      const q = regNumber.trim().toUpperCase();
      results = results.filter((s) => s.regNumber.toUpperCase() === q);
    }
    if (status) {
      results = results.filter((s) => s.status.toUpperCase() === status.toUpperCase());
    }
    if (mechanicId) {
      results = results.filter((s) => s.mechanicId === mechanicId);
    }

    // Sort newest first
    results.sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));

    res.json({
      success: true,
      total: results.length,
      data: results.slice(0, Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/services/:id
export function getServiceById(req, res) {
  try {
    const { id } = req.params;
    const record = serviceRecordsDb.find((s) => s.id === id);

    if (!record) {
      return res.status(404).json({ success: false, message: `Service record ${id} not found` });
    }

    const vehicle = vehiclesDb.find((v) => v.id === record.vehicleId);

    res.json({
      success: true,
      data: {
        ...record,
        vehicle: vehicle || null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/services
export function createService(req, res) {
  try {
    const {
      vehicleId,
      mechanicId = '1001',
      mechanicName = 'Ramesh Patel',
      serviceDate,
      odometerKm,
      serviceType,
      component,
      workPerformed,
      remarks,
      labourCost = 0,
      parts = [],
      status = 'FINALIZED', // DRAFT or FINALIZED
      nextServiceDueDate,
      nextServiceDueOdometerKm,
      invoicePhotoUrl,
    } = req.body;

    if (!vehicleId) {
      return res.status(400).json({ success: false, message: 'vehicleId is required' });
    }

    const vehicle = vehiclesDb.find((v) => v.id === vehicleId);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: `Vehicle ${vehicleId} not found` });
    }

    if (vehicle.isArchived) {
      return res.status(400).json({
        success: false,
        message: 'Cannot record services on an archived vehicle.',
      });
    }

    if (status === 'FINALIZED') {
      if (!serviceType || !workPerformed) {
        return res.status(400).json({
          success: false,
          message: 'serviceType and workPerformed are required to finalize a service record.',
        });
      }
    }

    // Backend-enforced calculations
    const totals = calculateServiceTotals(parts, labourCost);

    // Update vehicle odometer if higher
    if (odometerKm && Number(odometerKm) > (vehicle.odometerKm || 0)) {
      vehicle.odometerKm = Number(odometerKm);
      vehicle.updatedAt = new Date().toISOString();
    }

    const newRecord = {
      id: `srv-${Date.now()}`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      mechanicId: String(mechanicId),
      mechanicName: String(mechanicName),
      serviceDate: serviceDate ? new Date(serviceDate).toISOString() : new Date().toISOString(),
      odometerKm: odometerKm ? Number(odometerKm) : vehicle.odometerKm,
      serviceType: serviceType || 'General Service',
      component: component || 'General',
      workPerformed: workPerformed || 'Draft service record in progress',
      remarks: remarks || '',
      labourCost: totals.labourCost,
      parts: totals.parts,
      partsCost: totals.partsCost,
      totalCost: totals.totalCost,
      status: status === 'DRAFT' ? 'DRAFT' : 'FINALIZED',
      voidReason: null,
      correctedFromId: null,
      nextServiceDueDate: nextServiceDueDate ? new Date(nextServiceDueDate).toISOString() : null,
      nextServiceDueOdometerKm: nextServiceDueOdometerKm ? Number(nextServiceDueOdometerKm) : null,
      invoicePhotoUrl: invoicePhotoUrl || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    serviceRecordsDb.unshift(newRecord);

    // Record audit log
    addAuditLog({
      actorId: String(mechanicId),
      actorName: String(mechanicName),
      action: status === 'DRAFT' ? 'SERVICE_DRAFT_CREATED' : 'SERVICE_FINALIZED',
      entityType: 'SERVICE_RECORD',
      entityId: newRecord.id,
      vehicleId: vehicle.id,
      description: `${status === 'DRAFT' ? 'Saved draft service' : 'Finalized service'} for ${vehicle.regNumber} (${newRecord.serviceType}). Total: ₹${newRecord.totalCost}`,
      reason: status === 'FINALIZED' ? newRecord.serviceType : null,
    });

    res.status(201).json({
      success: true,
      message: status === 'DRAFT' ? 'Service draft saved successfully' : 'Service record finalized successfully',
      data: newRecord,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// PUT /api/services/:id
export function updateServiceDraft(req, res) {
  try {
    const { id } = req.params;
    const index = serviceRecordsDb.findIndex((s) => s.id === id);

    if (index === -1) {
      return res.status(404).json({ success: false, message: `Service record ${id} not found` });
    }

    const current = serviceRecordsDb[index];
    if (current.status !== 'DRAFT') {
      return res.status(400).json({
        success: false,
        message: 'Direct modifications are restricted to draft records. For finalized records, please use the controlled correction process.',
      });
    }

    const {
      serviceDate,
      odometerKm,
      serviceType,
      component,
      workPerformed,
      remarks,
      labourCost,
      parts,
      status,
      nextServiceDueDate,
      nextServiceDueOdometerKm,
      invoicePhotoUrl,
      mechanicId = '1001',
      mechanicName = 'Ramesh Patel',
    } = req.body;

    const partsToCalc = parts !== undefined ? parts : current.parts;
    const labourToCalc = labourCost !== undefined ? labourCost : current.labourCost;
    const totals = calculateServiceTotals(partsToCalc, labourToCalc);

    const updated = {
      ...current,
      serviceDate: serviceDate ? new Date(serviceDate).toISOString() : current.serviceDate,
      odometerKm: odometerKm !== undefined ? Number(odometerKm) : current.odometerKm,
      serviceType: serviceType || current.serviceType,
      component: component || current.component,
      workPerformed: workPerformed !== undefined ? workPerformed : current.workPerformed,
      remarks: remarks !== undefined ? remarks : current.remarks,
      labourCost: totals.labourCost,
      parts: totals.parts,
      partsCost: totals.partsCost,
      totalCost: totals.totalCost,
      status: status || current.status,
      nextServiceDueDate: nextServiceDueDate ? new Date(nextServiceDueDate).toISOString() : current.nextServiceDueDate,
      nextServiceDueOdometerKm: nextServiceDueOdometerKm !== undefined ? Number(nextServiceDueOdometerKm) : current.nextServiceDueOdometerKm,
      invoicePhotoUrl: invoicePhotoUrl || current.invoicePhotoUrl,
      updatedAt: new Date().toISOString(),
    };

    serviceRecordsDb[index] = updated;

    addAuditLog({
      actorId: String(mechanicId),
      actorName: String(mechanicName),
      action: updated.status === 'FINALIZED' ? 'SERVICE_FINALIZED' : 'SERVICE_DRAFT_UPDATED',
      entityType: 'SERVICE_RECORD',
      entityId: updated.id,
      vehicleId: updated.vehicleId,
      description: `${updated.status === 'FINALIZED' ? 'Finalized service draft' : 'Updated service draft'} for ${updated.regNumber}`,
    });

    res.json({
      success: true,
      message: updated.status === 'FINALIZED' ? 'Service record finalized' : 'Service draft updated',
      data: updated,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/services/:id/correct - Controlled correction with mandatory reason & audit trail
export function correctService(req, res) {
  try {
    const { id } = req.params;
    const { reason, mechanicId = '1001', mechanicName = 'Ramesh Patel', updates = {} } = req.body;

    if (!reason || reason.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'A detailed reason (at least 5 characters) is required to issue a service record correction.',
      });
    }

    const original = serviceRecordsDb.find((s) => s.id === id);
    if (!original) {
      return res.status(404).json({ success: false, message: `Service record ${id} not found` });
    }

    if (original.status === 'VOIDED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot correct a voided service record.',
      });
    }

    // Mark original as CORRECTED
    original.status = 'CORRECTED';
    original.updatedAt = new Date().toISOString();

    const partsToCalc = updates.parts || original.parts;
    const labourToCalc = updates.labourCost !== undefined ? updates.labourCost : original.labourCost;
    const totals = calculateServiceTotals(partsToCalc, labourToCalc);

    // Create the corrected revision record
    const correctedRecord = {
      ...original,
      id: `srv-${Date.now()}`,
      status: 'FINALIZED',
      serviceType: updates.serviceType || original.serviceType,
      component: updates.component || original.component,
      workPerformed: updates.workPerformed || original.workPerformed,
      remarks: updates.remarks || original.remarks,
      parts: totals.parts,
      labourCost: totals.labourCost,
      partsCost: totals.partsCost,
      totalCost: totals.totalCost,
      correctedFromId: original.id,
      voidReason: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    serviceRecordsDb.unshift(correctedRecord);

    addAuditLog({
      actorId: String(mechanicId),
      actorName: String(mechanicName),
      action: 'SERVICE_CORRECTED',
      entityType: 'SERVICE_RECORD',
      entityId: correctedRecord.id,
      vehicleId: original.vehicleId,
      description: `Issued correction for service record ${original.id}. New ID: ${correctedRecord.id}`,
      reason: reason.trim(),
    });

    res.json({
      success: true,
      message: 'Service record corrected successfully with full audit trail.',
      data: {
        original,
        corrected: correctedRecord,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/services/:id/void - Void record with mandatory reason
export function voidService(req, res) {
  try {
    const { id } = req.params;
    const { reason, mechanicId = '1001', mechanicName = 'Ramesh Patel' } = req.body;

    if (!reason || reason.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'A valid reason (at least 5 characters) is required to void a service record.',
      });
    }

    const record = serviceRecordsDb.find((s) => s.id === id);
    if (!record) {
      return res.status(404).json({ success: false, message: `Service record ${id} not found` });
    }

    if (record.status === 'VOIDED') {
      return res.status(400).json({ success: false, message: 'This record is already voided.' });
    }

    record.status = 'VOIDED';
    record.voidReason = reason.trim();
    record.updatedAt = new Date().toISOString();

    addAuditLog({
      actorId: String(mechanicId),
      actorName: String(mechanicName),
      action: 'SERVICE_VOIDED',
      entityType: 'SERVICE_RECORD',
      entityId: record.id,
      vehicleId: record.vehicleId,
      description: `Voided service record ${record.id} for ${record.regNumber}`,
      reason: reason.trim(),
    });

    res.json({
      success: true,
      message: 'Service record voided successfully',
      data: record,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
