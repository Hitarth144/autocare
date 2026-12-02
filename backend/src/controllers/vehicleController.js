import { calculateVehicleHealth } from '../engines/healthEngine.js';

// Central in-memory repository with relational integrity and seed data
export let vehiclesDb = [
  {
    id: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    manufacturer: 'Hyundai',
    model: 'Creta',
    variant: 'SX(O) Turbo',
    year: 2022,
    fuelType: 'Diesel',
    odometerKm: 34800,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-001',
    ownerName: 'Rajesh Sharma',
    ownerPhone: '9876543210',
    ownerEmail: 'rajesh.sharma@example.com',
    ownerAddress: 'Vastrapur, Ahmedabad',
    registeredBy: '1001',
    assignedMechanicId: '1001',
    assignedMechanicName: 'Ramesh Patel',
    jobStatus: 'IN_PROGRESS',
    priority: 'HIGH',
    workDescription: 'Customer reported front brake squeal and 30,000 km general service check.',
    assignedDate: '2026-11-20',
    createdAt: '2026-02-01T10:00:00Z',
    updatedAt: '2026-11-20T11:00:00Z',
  },
  {
    id: 'veh-002',
    regNumber: 'GJ-01-CD-5678',
    manufacturer: 'Honda',
    model: 'City',
    variant: 'ZX i-VTEC',
    year: 2020,
    fuelType: 'Petrol',
    odometerKm: 58200,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-001',
    ownerName: 'Rajesh Sharma',
    ownerPhone: '9876543210',
    ownerEmail: 'rajesh.sharma@example.com',
    ownerAddress: 'Vastrapur, Ahmedabad',
    registeredBy: '1001',
    assignedMechanicId: '1001',
    assignedMechanicName: 'Ramesh Patel',
    jobStatus: 'WAITING',
    priority: 'CRITICAL',
    workDescription: 'Brake pedal feels spongy; urgent multi-point safety assessment required.',
    assignedDate: '2026-11-20',
    createdAt: '2026-02-15T12:00:00Z',
    updatedAt: '2026-11-15T11:00:00Z',
  },
  {
    id: 'veh-003',
    regNumber: 'GJ-27-XY-9012',
    manufacturer: 'Tata',
    model: 'Nexon EV',
    variant: 'Empowered+ Max',
    year: 2023,
    fuelType: 'Electric',
    odometerKm: 18400,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-002',
    ownerName: 'Priya Patel',
    ownerPhone: '9823456789',
    ownerEmail: 'priya.patel@example.com',
    ownerAddress: 'Navrangpura, Ahmedabad',
    registeredBy: '1002',
    assignedMechanicId: '1002',
    assignedMechanicName: 'Suresh Verma',
    jobStatus: 'WAITING',
    priority: 'NORMAL',
    workDescription: 'Scheduled periodic EV inspection and suspension check.',
    assignedDate: '2026-11-20',
    createdAt: '2026-03-01T09:00:00Z',
    updatedAt: '2026-11-05T16:20:00Z',
  },
  {
    id: 'veh-004',
    regNumber: 'GJ-05-MN-3456',
    manufacturer: 'Maruti Suzuki',
    model: 'Swift',
    variant: 'ZXi+ DualTone',
    year: 2019,
    fuelType: 'Petrol',
    odometerKm: 76800,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-003',
    ownerName: 'Vikram Mehta',
    ownerPhone: '9898765432',
    ownerEmail: 'vikram.mehta@example.com',
    ownerAddress: 'Bodakdev, Ahmedabad',
    registeredBy: '1001',
    assignedMechanicId: '1003',
    assignedMechanicName: 'Vikram Singh',
    jobStatus: 'COMPLETED',
    priority: 'NORMAL',
    workDescription: 'Routine engine oil renewal and multi-point health check completed.',
    assignedDate: '2026-11-18',
    createdAt: '2026-03-10T14:30:00Z',
    updatedAt: '2026-11-18T10:15:00Z',
  },
];

export const searchVehicles = (req, res) => {
  const { q = '', includeArchived = 'false', assignedMechanicId, jobStatus } = req.query;
  const query = q.trim().toLowerCase();

  let results = vehiclesDb;
  if (includeArchived !== 'true') {
    results = results.filter((v) => !v.isArchived);
  }

  if (assignedMechanicId) {
    const mId = String(assignedMechanicId).trim();
    results = results.filter((v) => {
      const vMid = String(v.assignedMechanicId || '').trim();
      return vMid === mId || vMid === `mech-${mId}`;
    });
  }

  if (jobStatus) {
    const status = String(jobStatus).trim().toUpperCase();
    results = results.filter((v) => String(v.jobStatus || '').toUpperCase() === status);
  }

  if (query) {
    results = results.filter(
      (v) =>
        v.regNumber.toLowerCase().includes(query) ||
        v.model.toLowerCase().includes(query) ||
        v.manufacturer.toLowerCase().includes(query) ||
        (v.variant && v.variant.toLowerCase().includes(query)) ||
        v.ownerPhone.includes(query) ||
        v.ownerName.toLowerCase().includes(query)
    );
  }

  res.json({ success: true, count: results.length, data: results });
};

export const getVehicleById = (req, res) => {
  const { id } = req.params;
  const vehicle = vehiclesDb.find((v) => v.id === id || v.regNumber.toUpperCase() === id.toUpperCase());
  if (!vehicle) {
    return res.status(404).json({ success: false, message: 'Vehicle not found.' });
  }
  res.json({ success: true, data: vehicle });
};

export const createVehicle = (req, res) => {
  const {
    regNumber,
    manufacturer,
    model,
    variant = '',
    year,
    fuelType,
    odometerKm,
    ownerName,
    ownerPhone,
    ownerEmail = '',
    ownerAddress = '',
    registeredBy = '1001',
    assignedMechanicId = null,
    assignedMechanicName = null,
    workDescription = 'Multi-point vehicle health check and diagnostic inspection',
    jobStatus = 'WAITING',
    priority = 'NORMAL',
  } = req.body;

  if (!regNumber || !manufacturer || !model || !year || !fuelType || odometerKm === undefined || !ownerPhone) {
    return res.status(400).json({
      success: false,
      message: 'Registration number, make, model, year, fuel type, odometer, and customer phone are required.',
    });
  }

  const cleanReg = regNumber.trim().toUpperCase();
  const duplicate = vehiclesDb.find((v) => v.regNumber === cleanReg);
  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: `Vehicle registration number ${cleanReg} is already registered.`,
    });
  }

  const newVehicle = {
    id: `veh-${Date.now()}`,
    regNumber: cleanReg,
    manufacturer: manufacturer.trim(),
    model: model.trim(),
    variant: variant.trim(),
    year: parseInt(year, 10),
    fuelType: fuelType.trim(),
    odometerKm: parseInt(odometerKm, 10),
    isArchived: false,
    archiveReason: null,
    ownerId: `own-${ownerPhone.replace(/[^0-9]/g, '').slice(-4)}`,
    ownerName: (ownerName || 'Customer').trim(),
    ownerPhone: ownerPhone.trim(),
    ownerEmail: ownerEmail.trim().toLowerCase(),
    ownerAddress: ownerAddress.trim(),
    registeredBy: String(registeredBy),
    assignedMechanicId: assignedMechanicId || null,
    assignedMechanicName: assignedMechanicName || null,
    workDescription: String(workDescription || 'Multi-point vehicle health check and diagnostic inspection'),
    jobStatus: String(jobStatus || 'WAITING'),
    priority: String(priority || 'NORMAL'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  vehiclesDb.unshift(newVehicle);
  res.status(201).json({ success: true, message: 'Vehicle registered successfully.', data: newVehicle });
};

export const updateVehicle = (req, res) => {
  const { id } = req.params;
  const idx = vehiclesDb.findIndex((v) => v.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Vehicle not found.' });
  }

  const current = vehiclesDb[idx];
  const {
    regNumber,
    manufacturer,
    model,
    variant,
    year,
    fuelType,
    odometerKm,
    ownerId,
    ownerName,
    ownerPhone,
    ownerEmail,
    ownerAddress,
    assignedMechanicId,
    assignedMechanicName,
    workDescription,
    jobStatus,
    priority,
  } = req.body;

  // If registration number is changed, ensure uniqueness
  if (regNumber && regNumber.trim().toUpperCase() !== current.regNumber) {
    const cleanReg = regNumber.trim().toUpperCase();
    const duplicate = vehiclesDb.find((v) => v.regNumber === cleanReg && v.id !== id);
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Registration number ${cleanReg} is already taken by another vehicle.`,
      });
    }
  }

  // Ensure odometer does not decrease
  if (odometerKm !== undefined && parseInt(odometerKm, 10) < current.odometerKm) {
    return res.status(400).json({
      success: false,
      message: `Updated odometer (${odometerKm} km) cannot be less than current odometer reading (${current.odometerKm} km).`,
    });
  }

  const updated = {
    ...current,
    regNumber: regNumber !== undefined ? regNumber.trim().toUpperCase() : current.regNumber,
    manufacturer: manufacturer !== undefined ? manufacturer.trim() : current.manufacturer,
    model: model !== undefined ? model.trim() : current.model,
    variant: variant !== undefined ? variant.trim() : current.variant,
    year: year !== undefined ? parseInt(year, 10) : current.year,
    fuelType: fuelType !== undefined ? fuelType.trim() : current.fuelType,
    odometerKm: odometerKm !== undefined ? parseInt(odometerKm, 10) : current.odometerKm,
    ownerId: ownerId !== undefined ? ownerId : current.ownerId,
    ownerName: ownerName !== undefined ? ownerName.trim() : current.ownerName,
    ownerPhone: ownerPhone !== undefined ? ownerPhone.trim() : current.ownerPhone,
    ownerEmail: ownerEmail !== undefined ? ownerEmail.trim() : current.ownerEmail,
    ownerAddress: ownerAddress !== undefined ? ownerAddress.trim() : current.ownerAddress,
    assignedMechanicId: assignedMechanicId !== undefined ? assignedMechanicId : current.assignedMechanicId,
    assignedMechanicName: assignedMechanicName !== undefined ? assignedMechanicName : current.assignedMechanicName,
    workDescription: workDescription !== undefined ? String(workDescription) : current.workDescription,
    jobStatus: jobStatus !== undefined ? String(jobStatus) : current.jobStatus,
    priority: priority !== undefined ? String(priority) : current.priority,
    updatedAt: new Date().toISOString(),
  };

  vehiclesDb[idx] = updated;
  res.json({ success: true, message: 'Vehicle updated successfully.', data: updated });
};

export const archiveVehicle = (req, res) => {
  const { id } = req.params;
  const { reason = 'Vehicle decommissioned or sold' } = req.body;
  const idx = vehiclesDb.findIndex((v) => v.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Vehicle not found.' });
  }

  vehiclesDb[idx].isArchived = true;
  vehiclesDb[idx].archiveReason = reason;
  vehiclesDb[idx].updatedAt = new Date().toISOString();

  res.json({
    success: true,
    message: 'Vehicle archived successfully. Historical records preserved.',
    data: vehiclesDb[idx],
  });
};
