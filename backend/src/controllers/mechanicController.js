import { vehiclesDb } from './vehicleController.js';

export let mechanicsDb = [
  {
    id: 'mech-1001',
    code: '1001',
    name: 'Ramesh Patel',
    phone: '9876501001',
    specialization: 'Brakes & Suspension Specialist',
    experienceYears: 8,
    activeJobs: 2,
    completedJobsToday: 3,
    status: 'ACTIVE',
    rating: 4.8,
  },
  {
    id: 'mech-1002',
    code: '1002',
    name: 'Suresh Verma',
    phone: '9876501002',
    specialization: 'Engine & Transmission Expert',
    experienceYears: 10,
    activeJobs: 1,
    completedJobsToday: 2,
    status: 'ACTIVE',
    rating: 4.9,
  },
  {
    id: 'mech-1003',
    code: '1003',
    name: 'Vikram Singh',
    phone: '9876501003',
    specialization: 'Electrical & Diagnostic Tech',
    experienceYears: 6,
    activeJobs: 0,
    completedJobsToday: 1,
    status: 'ACTIVE',
    rating: 4.7,
  },
  {
    id: 'mech-1004',
    code: '1004',
    name: 'Amit Kumar',
    phone: '9876501004',
    specialization: 'General Maintenance & AC',
    experienceYears: 5,
    activeJobs: 0,
    completedJobsToday: 4,
    status: 'ACTIVE',
    rating: 4.6,
  },
];

export const getMechanics = (req, res) => {
  res.json({ success: true, count: mechanicsDb.length, data: mechanicsDb });
};

export const getMechanicById = (req, res) => {
  const { id } = req.params;
  const cleanId = String(id).trim();
  const mech = mechanicsDb.find(
    (m) => m.id === cleanId || m.code === cleanId || m.code === cleanId.replace(/[^0-9]/g, '')
  );
  if (!mech) {
    return res.status(404).json({ success: false, message: 'Mechanic profile not found.' });
  }
  res.json({ success: true, data: mech });
};

export const getMechanicJobs = (req, res) => {
  const { code } = req.params;
  const cleanCode = String(code).trim().replace(/[^0-9]/g, '') || code;

  const assigned = vehiclesDb.filter((v) => {
    if (v.isArchived) return false;
    const mId = String(v.assignedMechanicId || v.registeredBy || '').trim();
    return mId === cleanCode || mId === `mech-${cleanCode}`;
  });

  res.json({ success: true, count: assigned.length, data: assigned });
};

export const updateMechanicJobStatus = (req, res) => {
  const { code, vehicleId } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ success: false, message: 'Status is required.' });
  }

  const validStatuses = ['WAITING', 'IN_PROGRESS', 'WAITING_PARTS', 'COMPLETED'];
  const cleanStatus = status.trim().toUpperCase();
  if (!validStatuses.includes(cleanStatus)) {
    return res.status(400).json({
      success: false,
      message: `Invalid job status. Must be one of: ${validStatuses.join(', ')}`,
    });
  }

  const vehicle = vehiclesDb.find((v) => v.id === vehicleId || v.regNumber.toUpperCase() === vehicleId.toUpperCase());
  if (!vehicle) {
    return res.status(404).json({ success: false, message: 'Assigned vehicle not found.' });
  }

  vehicle.jobStatus = cleanStatus;
  vehicle.updatedAt = new Date().toISOString();

  res.json({ success: true, message: `Job status updated to ${cleanStatus}.`, data: vehicle });
};
