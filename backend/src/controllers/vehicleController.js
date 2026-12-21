import { calculateVehicleHealth } from '../engines/healthEngine.js';

// Used by the ML Health Engine to judge brake pad wear relative to this
// vehicle's own spec rather than a flat number for every car
// (see claude/ml-health-engine-design.md section 16.5).
export const VEHICLE_CLASSES = ['Hatchback', 'Sedan', 'SUV'];

// Used by the ML Health Engine as a wear-rate context signal (highway driving
// wears brakes/tyres/suspension faster than city driving) -- captured once at
// registration, not re-entered per service
// (see claude/ml-health-engine-design.md section 16.8).
export const USAGE_TYPES = ['City', 'Highway', 'Mixed'];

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
    vehicleClass: 'SUV',
    usageType: 'Mixed',
    odometerKm: 34800,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-001',
    ownerName: 'Rajesh Sharma',
    ownerPhone: '9876543210',
    ownerEmail: 'rajesh.sharma@example.com',
    ownerAddress: 'Vastrapur, Ahmedabad',
    registeredBy: '1001',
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
    vehicleClass: 'Sedan',
    usageType: 'City',
    odometerKm: 58200,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-001',
    ownerName: 'Rajesh Sharma',
    ownerPhone: '9876543210',
    ownerEmail: 'rajesh.sharma@example.com',
    ownerAddress: 'Vastrapur, Ahmedabad',
    registeredBy: '1001',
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
    vehicleClass: 'SUV',
    usageType: 'City',
    odometerKm: 18400,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-002',
    ownerName: 'Priya Patel',
    ownerPhone: '9823456789',
    ownerEmail: 'priya.patel@example.com',
    ownerAddress: 'Navrangpura, Ahmedabad',
    registeredBy: '1002',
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
    vehicleClass: 'Hatchback',
    usageType: 'Highway',
    odometerKm: 76800,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-003',
    ownerName: 'Vikram Mehta',
    ownerPhone: '9898765432',
    ownerEmail: 'vikram.mehta@example.com',
    ownerAddress: 'Bodakdev, Ahmedabad',
    registeredBy: '1001',
    createdAt: '2026-03-10T14:30:00Z',
    updatedAt: '2026-11-18T10:15:00Z',
  },
];

export const searchVehicles = (req, res) => {
  const { q = '', includeArchived = 'false' } = req.query;
  const query = q.trim().toLowerCase();

  let results = vehiclesDb;
  if (includeArchived !== 'true') {
    results = results.filter((v) => !v.isArchived);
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
    vehicleClass,
    usageType,
    odometerKm,
    ownerId,
    ownerName,
    ownerPhone,
    ownerEmail = '',
    ownerAddress = '',
    registeredBy = '1001',
  } = req.body;

  if (!regNumber || !manufacturer || !model || !year || !fuelType || odometerKm === undefined || !ownerPhone) {
    return res.status(400).json({
      success: false,
      message: 'Registration number, make, model, year, fuel type, odometer, and customer phone are required.',
    });
  }

  if (vehicleClass && !VEHICLE_CLASSES.includes(vehicleClass)) {
    return res.status(400).json({
      success: false,
      message: `Vehicle class must be one of: ${VEHICLE_CLASSES.join(', ')}.`,
    });
  }

  if (usageType && !USAGE_TYPES.includes(usageType)) {
    return res.status(400).json({
      success: false,
      message: `Usage type must be one of: ${USAGE_TYPES.join(', ')}.`,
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
    vehicleClass: vehicleClass || 'Sedan',
    usageType: usageType || 'City',
    odometerKm: parseInt(odometerKm, 10),
    isArchived: false,
    archiveReason: null,
    // Prefer the real customer profile id when the caller has one (e.g. the
    // web-admin Register Vehicle form, which looks the owner up from the
    // real /api/customers list -- see claude/ml-health-engine-design.md
    // section 17). Falls back to the old phone-derived pseudo-id for any
    // caller that doesn't pass one, so existing behavior is unchanged.
    ownerId: ownerId || `own-${ownerPhone.replace(/[^0-9]/g, '').slice(-4)}`,
    ownerName: (ownerName || 'Customer').trim(),
    ownerPhone: ownerPhone.trim(),
    ownerEmail: ownerEmail.trim().toLowerCase(),
    ownerAddress: ownerAddress.trim(),
    registeredBy: String(registeredBy),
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
    manufacturer,
    model,
    variant,
    year,
    fuelType,
    vehicleClass,
    usageType,
    odometerKm,
    ownerName,
    ownerPhone,
    ownerEmail,
    ownerAddress,
  } = req.body;

  // Ensure odometer does not decrease
  if (odometerKm !== undefined && parseInt(odometerKm, 10) < current.odometerKm) {
    return res.status(400).json({
      success: false,
      message: `Updated odometer (${odometerKm} km) cannot be less than current odometer reading (${current.odometerKm} km).`,
    });
  }

  if (vehicleClass !== undefined && !VEHICLE_CLASSES.includes(vehicleClass)) {
    return res.status(400).json({
      success: false,
      message: `Vehicle class must be one of: ${VEHICLE_CLASSES.join(', ')}.`,
    });
  }

  if (usageType !== undefined && !USAGE_TYPES.includes(usageType)) {
    return res.status(400).json({
      success: false,
      message: `Usage type must be one of: ${USAGE_TYPES.join(', ')}.`,
    });
  }

  const updated = {
    ...current,
    manufacturer: manufacturer !== undefined ? manufacturer.trim() : current.manufacturer,
    model: model !== undefined ? model.trim() : current.model,
    variant: variant !== undefined ? variant.trim() : current.variant,
    year: year !== undefined ? parseInt(year, 10) : current.year,
    fuelType: fuelType !== undefined ? fuelType.trim() : current.fuelType,
    vehicleClass: vehicleClass !== undefined ? vehicleClass : current.vehicleClass,
    usageType: usageType !== undefined ? usageType : current.usageType,
    odometerKm: odometerKm !== undefined ? parseInt(odometerKm, 10) : current.odometerKm,
    ownerName: ownerName !== undefined ? ownerName.trim() : current.ownerName,
    ownerPhone: ownerPhone !== undefined ? ownerPhone.trim() : current.ownerPhone,
    ownerEmail: ownerEmail !== undefined ? ownerEmail.trim() : current.ownerEmail,
    ownerAddress: ownerAddress !== undefined ? ownerAddress.trim() : current.ownerAddress,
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
