// Central Reactive Data Store for AutoCare Mobile
// Provides full in-app state management with pub/sub event broadcasting,
// relational integrity, validation, and audit logging for both Mechanics and Vehicle Owners.
import {
  mobileVehiclesApi,
  mobileInspectionsApi,
  mobileServicesApi,
  mobileOwnerApi,
  checkBackendHealth,
} from './api';

let listeners = [];
function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.warn('Listener error:', e);
    }
  });
}

// 8 Official Inspection Components
export const INSPECTION_COMPONENTS = [
  'Engine',
  'Battery',
  'Brakes',
  'Tyres',
  'Suspension',
  'Transmission',
  'Cooling System',
  'Electrical System',
];

// Seed Customer Profiles
let ownerProfiles = [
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
  },
];

// Seed Vehicles with Admin Assignments
let vehicles = [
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
    ownerAddress: 'Vastrapur, Ahmedabad, Gujarat',
    registeredBy: '1001',
    assignedMechanicId: '1001',
    assignedMechanicName: 'Sunil Verma',
    assignedDate: new Date().toISOString().split('T')[0],
    workDescription: 'Customer reports front brake vibration and squeal during high-speed deceleration.',
    priority: 'HIGH',
    jobStatus: 'WAITING',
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
    ownerAddress: 'Vastrapur, Ahmedabad, Gujarat',
    registeredBy: '1001',
    assignedMechanicId: '1001',
    assignedMechanicName: 'Sunil Verma',
    assignedDate: new Date().toISOString().split('T')[0],
    workDescription: '10,000 km Scheduled Service & comprehensive 8-system health check.',
    priority: 'NORMAL',
    jobStatus: 'IN_PROGRESS',
    createdAt: '2026-02-15T12:00:00Z',
    updatedAt: '2026-11-15T11:00:00Z',
  },
  {
    id: 'veh-005',
    regNumber: 'GJ-01-KL-7890',
    manufacturer: 'Kia',
    model: 'Seltos',
    variant: 'GTX+ 1.5 Turbo',
    year: 2023,
    fuelType: 'Diesel',
    odometerKm: 26400,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-001',
    ownerName: 'Rajesh Sharma',
    ownerPhone: '9876543210',
    ownerEmail: 'rajesh.sharma@example.com',
    ownerAddress: 'Vastrapur, Ahmedabad, Gujarat',
    registeredBy: '1001',
    assignedMechanicId: '1001',
    assignedMechanicName: 'Sunil Verma',
    assignedDate: new Date().toISOString().split('T')[0],
    workDescription: 'Low oil pressure indicator observed on dashboard; inspect lubrication circuit and replace synthetic oil.',
    priority: 'URGENT',
    jobStatus: 'WAITING',
    createdAt: '2026-06-01T10:00:00Z',
    updatedAt: '2026-11-25T11:00:00Z',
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
    ownerAddress: 'Navrangpura, Ahmedabad, Gujarat',
    registeredBy: '1002',
    assignedMechanicId: '1002',
    assignedMechanicName: 'Amit Solanki',
    assignedDate: new Date().toISOString().split('T')[0],
    workDescription: 'Instrument cluster battery warning light active; test high-voltage battery charging circuit and AC cooling.',
    priority: 'URGENT',
    jobStatus: 'WAITING',
    createdAt: '2026-04-12T09:00:00Z',
    updatedAt: '2026-11-10T16:20:00Z',
  },
  {
    id: 'veh-004',
    regNumber: 'GJ-06-MN-4455',
    manufacturer: 'Maruti Suzuki',
    model: 'Baleno',
    variant: 'Alpha 1.2 DualJet',
    year: 2021,
    fuelType: 'Petrol',
    odometerKm: 42100,
    isArchived: false,
    archiveReason: null,
    ownerId: 'own-003',
    ownerName: 'Vikram Desai',
    ownerPhone: '9898123456',
    ownerEmail: 'vikram.desai@example.com',
    ownerAddress: 'Bodakdev, Ahmedabad, Gujarat',
    registeredBy: '1003',
    assignedMechanicId: '1003',
    assignedMechanicName: 'Farhan Shaikh',
    assignedDate: new Date().toISOString().split('T')[0],
    workDescription: 'Steering wheel pulls left under braking; inspect suspension bushings, tyre tread and alignment.',
    priority: 'NORMAL',
    jobStatus: 'WAITING',
    createdAt: '2026-03-10T14:30:00Z',
    updatedAt: '2026-11-18T10:15:00Z',
  },
];

// Seed Historical Inspections
let inspections = [
  // Creta Session 3 (Latest)
  {
    id: 'insp-102',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    vehicleModel: 'Hyundai Creta SX(O) (2022)',
    mechanicId: '1001',
    mechanicName: 'Ramesh Patel',
    date: '2026-11-12T14:30:00Z',
    odometerKm: 34800,
    status: 'FINALIZED',
    overallHealth: 88,
    coverage: 100,
    ruleVersion: 'v1.0.2',
    notes: 'Vehicle in prime mechanical health. All 8 systems inspected and tested on calibrated dyno.',
    criticalCount: 0,
    warningCount: 0,
    components: [
      { name: 'Engine', score: 92, status: 'GOOD', inspected: true, readings: { oilCondition: 'Clean Golden', leakObserved: 'None', noise: 'Smooth', obdCodes: '0 Trouble Codes' } },
      { name: 'Battery', score: 88, status: 'GOOD', inspected: true, readings: { voltage: 12.5, loadTestPassed: true, terminalCondition: 'Clean & Greased' } },
      { name: 'Brakes', score: 84, status: 'GOOD', inspected: true, readings: { padThicknessMm: 6.5, discCondition: 'Smooth / Good', fluidMoisture: 'Normal DOT4' } },
      { name: 'Tyres', score: 80, status: 'GOOD', inspected: true, readings: { treadDepthMm: 4.2, pressurePsi: 33, hasBulgeOrCrack: false } },
      { name: 'Suspension', score: 90, status: 'GOOD', inspected: true, readings: { shockLeak: 'None (Dry)', noise: 'Silent', bushingPlay: 'Intact' } },
      { name: 'Transmission', score: 95, status: 'GOOD', inspected: true, readings: { gearShift: 'Crisp DCT', fluid: 'Clean' } },
      { name: 'Cooling System', score: 92, status: 'GOOD', inspected: true, readings: { coolantLevel: 'Full', fanOperation: 'Operational at 92°C', leak: 'None' } },
      { name: 'Electrical System', score: 90, status: 'GOOD', inspected: true, readings: { lights: 'All Functional', chargingVoltage: 14.2 } },
    ],
    alerts: [],
    recommendations: [
      {
        id: 'rec-103',
        vehicleId: 'veh-001',
        component: 'Tyres',
        title: 'Tyre Rotation Due',
        detectedFinding: 'Tyre tread depth at 4.2mm with uniform front-to-rear wear.',
        simpleExplanation: 'Rotating tyres ensures even tread wear and extends tyre lifespan by up to 10,000 km.',
        whyItMatters: 'Uneven tyre wear reduces wet road braking grip and can cause highway vibration.',
        recommendedAction: 'Rotate all 4 tyres front-to-rear at next workshop visit.',
        priority: 'MEDIUM',
        timeframe: 'Next 1,000 km',
        source: 'MECHANIC_INSPECTION',
        status: 'PENDING',
      },
    ],
  },
  // Creta Session 2
  {
    id: 'insp-090',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    vehicleModel: 'Hyundai Creta SX(O) (2022)',
    mechanicId: '1001',
    mechanicName: 'Ramesh Patel',
    date: '2026-08-10T11:00:00Z',
    odometerKm: 28000,
    status: 'FINALIZED',
    overallHealth: 91,
    coverage: 100,
    ruleVersion: 'v1.0.2',
    notes: 'Mid-year inspection completed. Systems operating within manufacturer tolerances.',
    criticalCount: 0,
    warningCount: 0,
    components: [
      { name: 'Engine', score: 94, status: 'GOOD', inspected: true, readings: { oilCondition: 'Clean Golden' } },
      { name: 'Battery', score: 90, status: 'GOOD', inspected: true, readings: { voltage: 12.6 } },
      { name: 'Brakes', score: 88, status: 'GOOD', inspected: true, readings: { padThicknessMm: 7.2 } },
      { name: 'Tyres', score: 85, status: 'GOOD', inspected: true, readings: { treadDepthMm: 5.1 } },
      { name: 'Suspension', score: 92, status: 'GOOD', inspected: true, readings: { shockLeak: 'None' } },
      { name: 'Transmission', score: 95, status: 'GOOD', inspected: true, readings: { gearShift: 'Smooth' } },
      { name: 'Cooling System', score: 94, status: 'GOOD', inspected: true, readings: { coolantLevel: 'Full' } },
      { name: 'Electrical System', score: 92, status: 'GOOD', inspected: true, readings: { lights: 'All Functional' } },
    ],
    alerts: [],
    recommendations: [],
  },
  // Creta Session 1
  {
    id: 'insp-075',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    vehicleModel: 'Hyundai Creta SX(O) (2022)',
    mechanicId: '1002',
    mechanicName: 'Amit Solanki',
    date: '2026-05-02T10:15:00Z',
    odometerKm: 21500,
    status: 'FINALIZED',
    overallHealth: 94,
    coverage: 100,
    ruleVersion: 'v1.0.2',
    notes: 'Baseline inspection following delivery registration. Excellent factory baseline condition.',
    criticalCount: 0,
    warningCount: 0,
    components: [
      { name: 'Engine', score: 96, status: 'GOOD', inspected: true, readings: { oilCondition: 'Factory Fresh' } },
      { name: 'Battery', score: 95, status: 'GOOD', inspected: true, readings: { voltage: 12.7 } },
      { name: 'Brakes', score: 92, status: 'GOOD', inspected: true, readings: { padThicknessMm: 8.5 } },
      { name: 'Tyres', score: 92, status: 'GOOD', inspected: true, readings: { treadDepthMm: 6.8 } },
      { name: 'Suspension', score: 95, status: 'GOOD', inspected: true, readings: { shockLeak: 'None' } },
      { name: 'Transmission', score: 96, status: 'GOOD', inspected: true, readings: { gearShift: 'Crisp' } },
      { name: 'Cooling System', score: 95, status: 'GOOD', inspected: true, readings: { coolantLevel: 'Full' } },
      { name: 'Electrical System', score: 94, status: 'GOOD', inspected: true, readings: { lights: 'All Functional' } },
    ],
    alerts: [],
    recommendations: [],
  },

  // City Session 2 (Latest - with Critical Brake Hazard)
  {
    id: 'insp-101',
    vehicleId: 'veh-002',
    regNumber: 'GJ-01-CD-5678',
    vehicleModel: 'Honda City ZX (2020)',
    mechanicId: '1002',
    mechanicName: 'Amit Solanki',
    date: '2026-11-15T11:00:00Z',
    odometerKm: 58200,
    status: 'FINALIZED',
    overallHealth: 64,
    coverage: 87.5,
    ruleVersion: 'v1.0.2',
    notes: 'Front brake pads severely worn below 2.0mm threshold. Needs urgent replacement before highway trips.',
    criticalCount: 1,
    warningCount: 2,
    components: [
      { name: 'Brakes', score: 35, status: 'CRITICAL', inspected: true, readings: { padThicknessMm: 1.8, discCondition: 'Deep concentric grooving', fluidMoisture: '3.8%' } },
      { name: 'Tyres', score: 60, status: 'WARNING', inspected: true, readings: { treadDepthMm: 2.8, pressurePsi: 31, hasBulgeOrCrack: false, ageMonths: 52 } },
      { name: 'Battery', score: 88, status: 'GOOD', inspected: true, readings: { voltage: 12.6, loadTestPassed: true, terminalCondition: 'Clean & Greased' } },
      { name: 'Engine', score: 76, status: 'WARNING', inspected: true, readings: { oilCondition: 'Dark / Degraded', leakObserved: 'Minor valve cover seepage', noise: 'Normal' } },
      { name: 'Cooling System', score: 85, status: 'GOOD', inspected: true, readings: { coolantLevel: 'Full', fanOperation: 'Operational at 92°C', leak: 'None' } },
      { name: 'Suspension', score: 72, status: 'GOOD', inspected: true, readings: { shockLeak: 'None', bushingPlay: 'Minor front lower arm bushing play' } },
      { name: 'Electrical System', score: 90, status: 'GOOD', inspected: true, readings: { lights: 'All Functional', chargingVoltage: 14.1 } },
      { name: 'Transmission', score: null, status: 'NOT_INSPECTED', inspected: false, readings: null },
    ],
    alerts: [
      {
        id: 'alt-101',
        component: 'Brakes',
        severity: 'CRITICAL',
        title: 'Brake Pad Thickness Below Legal Safety Limit',
        description: 'Front brake pads measured at 1.8mm (safety threshold is 2.0mm). Extreme risk of metal backing contact.',
        actionRequired: 'Replace front brake pad set immediately. Do not operate on highways.',
      },
    ],
    recommendations: [
      {
        id: 'rec-101',
        vehicleId: 'veh-002',
        component: 'Brakes',
        title: 'Critical Front Brake Overhaul',
        detectedFinding: 'Brake pad thickness at 1.8mm with fluid moisture at 3.8%.',
        simpleExplanation: 'Your brake pads have worn down past the 2.0mm safety limit and are grinding close to metal backing.',
        whyItMatters: 'Worn brake pads drastically increase braking distance and will destroy the brake rotor discs if not replaced immediately.',
        recommendedAction: 'Install new OEM front ceramic brake pad set & flush hydraulic lines with high-temp DOT 4 fluid.',
        priority: 'CRITICAL',
        timeframe: 'Immediate (Within 48 hours)',
        source: 'MECHANIC_INSPECTION',
        status: 'PENDING',
      },
      {
        id: 'rec-102',
        vehicleId: 'veh-002',
        component: 'Engine',
        title: 'Engine Oil & Filter Service',
        detectedFinding: 'Dark/degraded engine oil with minor valve cover gasket seepage.',
        simpleExplanation: 'Engine oil is dark and degraded, reducing its lubrication and cooling properties.',
        whyItMatters: 'Old oil causes engine sludge and accelerates internal bearing wear.',
        recommendedAction: 'Perform complete synthetic oil and oil filter change.',
        priority: 'HIGH',
        timeframe: 'Next 500 km',
        source: 'MECHANIC_INSPECTION',
        status: 'PENDING',
      },
    ],
  },
  // City Session 1
  {
    id: 'insp-081',
    vehicleId: 'veh-002',
    regNumber: 'GJ-01-CD-5678',
    vehicleModel: 'Honda City ZX (2020)',
    mechanicId: '1001',
    mechanicName: 'Ramesh Patel',
    date: '2026-06-18T15:00:00Z',
    odometerKm: 49000,
    status: 'FINALIZED',
    overallHealth: 78,
    coverage: 100,
    ruleVersion: 'v1.0.2',
    notes: 'Routine service inspection. Brake pads measured at 3.5mm; monitor for wear.',
    criticalCount: 0,
    warningCount: 1,
    components: [
      { name: 'Brakes', score: 68, status: 'WARNING', inspected: true, readings: { padThicknessMm: 3.5 } },
      { name: 'Tyres', score: 72, status: 'GOOD', inspected: true, readings: { treadDepthMm: 3.8 } },
      { name: 'Battery', score: 90, status: 'GOOD', inspected: true, readings: { voltage: 12.6 } },
      { name: 'Engine', score: 82, status: 'GOOD', inspected: true, readings: { oilCondition: 'Amber' } },
      { name: 'Cooling System', score: 88, status: 'GOOD', inspected: true, readings: { coolantLevel: 'Full' } },
      { name: 'Suspension', score: 80, status: 'GOOD', inspected: true, readings: { shockLeak: 'None' } },
      { name: 'Transmission', score: 85, status: 'GOOD', inspected: true, readings: { gearShift: 'Normal' } },
      { name: 'Electrical System', score: 92, status: 'GOOD', inspected: true, readings: { lights: 'All Functional' } },
    ],
    alerts: [],
    recommendations: [],
  },

  // Nexon EV Session (Draft in progress)
  {
    id: 'insp-103',
    vehicleId: 'veh-003',
    regNumber: 'GJ-27-XY-9012',
    vehicleModel: 'Tata Nexon EV (2023)',
    mechanicId: '1001',
    mechanicName: 'Ramesh Patel',
    date: '2026-11-20T10:00:00Z',
    odometerKm: 18400,
    status: 'DRAFT',
    overallHealth: 85,
    coverage: 50,
    ruleVersion: 'v1.0.2',
    notes: 'Draft inspection paused at Tyres. Resuming after lunch break.',
    criticalCount: 0,
    warningCount: 0,
    components: [
      { name: 'Battery', score: 95, status: 'GOOD', inspected: true, readings: { voltage: 13.8, stateOfHealth: '98%', cellBalance: '0.01V delta' } },
      { name: 'Brakes', score: 80, status: 'GOOD', inspected: true, readings: { padThicknessMm: 5.5, discCondition: 'Good' } },
      { name: 'Tyres', score: 82, status: 'GOOD', inspected: true, readings: { treadDepthMm: 4.8, pressurePsi: 34 } },
      { name: 'Electrical System', score: 94, status: 'GOOD', inspected: true, readings: { lights: 'Functional', diagnostics: 'No DTC faults' } },
      { name: 'Engine', score: null, status: 'NOT_INSPECTED', inspected: false, readings: null },
      { name: 'Suspension', score: null, status: 'NOT_INSPECTED', inspected: false, readings: null },
      { name: 'Transmission', score: null, status: 'NOT_INSPECTED', inspected: false, readings: null },
      { name: 'Cooling System', score: null, status: 'NOT_INSPECTED', inspected: false, readings: null },
    ],
    alerts: [],
    recommendations: [],
  },
];

// Seed Services
let serviceRecords = [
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
      { id: 'prt-001', partName: 'Fully Synthetic 5W-30 Engine Oil (3.5L)', partNumber: 'OIL-SYN-5W30', quantity: 1, unitCost: 2400, lineTotal: 2400 },
      { id: 'prt-002', partName: 'Engine Oil Filter Cartridge', partNumber: 'FLT-HYU-8821', quantity: 1, unitCost: 350, lineTotal: 350 },
      { id: 'prt-003', partName: 'Air Filter Element', partNumber: 'AIR-HYU-1029', quantity: 1, unitCost: 550, lineTotal: 550 },
      { id: 'prt-004', partName: 'Windshield Washer Fluid (1L)', partNumber: 'WSH-CONC-01', quantity: 2, unitCost: 120, lineTotal: 240 },
    ],
    partsCost: 3540,
    totalCost: 5040,
    status: 'FINALIZED',
    voidReason: null,
    correctedFromId: null,
    nextServiceDueDate: '2027-04-10T00:00:00Z',
    nextServiceDueOdometerKm: 40000,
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
      { id: 'prt-005', partName: 'Front Ceramic Brake Pad Set', partNumber: 'BP-HON-CFT-09', quantity: 1, unitCost: 3200, lineTotal: 3200 },
      { id: 'prt-006', partName: 'DOT 4 High Temp Brake Fluid (500ml)', partNumber: 'DOT4-HT-500', quantity: 2, unitCost: 450, lineTotal: 900 },
      { id: 'prt-007', partName: 'Brake Caliper Pin Grease Sachet', partNumber: 'GRS-CAL-10G', quantity: 2, unitCost: 80, lineTotal: 160 },
    ],
    partsCost: 4260,
    totalCost: 6460,
    status: 'FINALIZED',
    voidReason: null,
    correctedFromId: null,
    nextServiceDueDate: '2027-05-16T00:00:00Z',
    nextServiceDueOdometerKm: 68000,
    createdAt: '2026-11-16T12:00:00Z',
    updatedAt: '2026-11-16T12:00:00Z',
  },
];

// Seed Customer Notifications & Alerts
let notifications = [
  {
    id: 'notif-001',
    vehicleId: 'veh-002',
    regNumber: 'GJ-01-CD-5678',
    title: 'Critical Safety Hazard: Brakes',
    body: 'Front brake pad thickness was measured at 1.8mm (below the 2.0mm safety threshold). Immediate pad replacement is required.',
    severity: 'CRITICAL',
    type: 'SAFETY_HAZARD',
    time: '2 hours ago',
    date: '2026-11-15T11:00:00Z',
    read: false,
    relatedInspectionId: 'insp-101',
  },
  {
    id: 'notif-002',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    title: 'Inspection Report Published',
    body: 'Certified multi-point physical inspection completed for your Hyundai Creta. Health Score: 88/100.',
    severity: 'INFO',
    type: 'INSPECTION_COMPLETED',
    time: '3 days ago',
    date: '2026-11-12T14:30:00Z',
    read: true,
    relatedInspectionId: 'insp-102',
  },
  {
    id: 'notif-003',
    vehicleId: 'veh-001',
    regNumber: 'GJ-01-AB-1234',
    title: 'Scheduled Maintenance Due in 5,200 km',
    body: 'Your 40,000 km periodic service is approaching. Plan your workshop appointment before April 2027.',
    severity: 'WARNING',
    type: 'MAINTENANCE_DUE',
    time: '1 week ago',
    date: '2026-11-05T09:00:00Z',
    read: false,
    relatedServiceId: 'srv-001',
  },
];

// Seed Audit Logs
let auditLogs = [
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
    createdAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 'aud-002',
    actorId: '1001',
    actorName: 'Ramesh Patel',
    actorRole: 'MECHANIC',
    action: 'INSPECTION_FINALIZED',
    entityType: 'INSPECTION',
    entityId: 'insp-102',
    vehicleId: 'veh-001',
    description: 'Finalized 8-component inspection for GJ-01-AB-1234. Score: 88/100, Coverage: 100%',
    reason: 'Routine pre-monsoon comprehensive check',
    createdAt: '2026-11-12T14:30:00Z',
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
    createdAt: '2026-11-15T11:00:00Z',
  },
  {
    id: 'aud-004',
    actorId: '1002',
    actorName: 'Amit Solanki',
    actorRole: 'MECHANIC',
    action: 'SERVICE_FINALIZED',
    entityType: 'SERVICE_RECORD',
    entityId: 'srv-002',
    vehicleId: 'veh-002',
    description: 'Finalized service for GJ-01-CD-5678 (Brake Overhaul & Fluid Flush). Total: ₹6,460',
    reason: 'Brake Overhaul & Fluid Flush',
    createdAt: '2026-11-16T12:00:00Z',
  },
];

// Calculation helper for itemized parts and totals
export function calculateServiceTotals(parts = [], labourCost = 0) {
  const sanitizedLabour = Number(labourCost) >= 0 ? Number(labourCost) : 0;
  const processedParts = parts.map((part, index) => {
    const qty = Number(part.quantity) > 0 ? Number(part.quantity) : 1;
    const unitCost = Number(part.unitCost) >= 0 ? Number(part.unitCost) : 0;
    const lineTotal = Math.round(qty * unitCost * 100) / 100;
    return {
      id: part.id || `prt-${Date.now()}-${index}`,
      partName: (part.partName || '').trim(),
      partNumber: part.partNumber ? String(part.partNumber).trim() : '',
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

// Simple non-mechanic explanations for components
export function getComponentExplanation(name, status, readings = {}) {
  switch (name) {
    case 'Engine':
      if (status === 'GOOD') return 'Engine oil is clean and running smooth with 0 active trouble codes.';
      if (status === 'WARNING') return 'Engine oil is degrading with slight seepage. Oil change recommended soon.';
      return 'Engine requires urgent diagnostic inspection due to significant leaks or fault codes.';
    case 'Battery':
      if (status === 'GOOD') return 'Battery holding healthy resting charge with clean, corrosion-free terminals.';
      if (status === 'WARNING') return 'Battery charge is weakening. Cold morning starts may take longer.';
      return 'Battery voltage is critically low or failed load test. Replacement needed.';
    case 'Brakes':
      if (status === 'GOOD') return 'Brake pads have ample friction material and rotors are smooth.';
      if (status === 'WARNING') return 'Brake pads are moderately worn. Plan replacement in the next 3,000 km.';
      return 'Brake pad thickness is below the 2.0mm legal safety threshold. Urgent replacement required.';
    case 'Tyres':
      if (status === 'GOOD') return 'Tread depth is above 4.0mm with safe grip and uniform wear across all wheels.';
      if (status === 'WARNING') return 'Tread depth is getting low (under 3.0mm). Wet road braking distance is increased.';
      return 'Tyre tread is worn past legal limit or has dangerous sidewall bulges. Replacement required.';
    case 'Suspension':
      if (status === 'GOOD') return 'Shock absorbers are dry and quiet, absorbing road impacts smoothly.';
      if (status === 'WARNING') return 'Slight bushing play or mild strut misting noted. Ride may feel slightly stiffer.';
      return 'Shock absorber oil leak or loose suspension mount. Needs mechanical overhaul.';
    case 'Transmission':
      if (status === 'GOOD') return 'Gear transitions are smooth and fluid level is clean with zero leaks.';
      if (status === 'WARNING') return 'Transmission fluid is aging or minor hesitation observed between gears.';
      return 'Transmission fluid burned or severe slippage detected. Immediate service needed.';
    case 'Cooling System':
      if (status === 'GOOD') return 'Radiator coolant is full and electric fan triggers on temperature as designed.';
      if (status === 'WARNING') return 'Coolant level is near low mark or slight hose seepage detected.';
      return 'Coolant empty or radiator leaking. Severe risk of engine overheating.';
    case 'Electrical System':
      if (status === 'GOOD') return 'Alternator charging properly at ~14V and all exterior lights are fully functional.';
      if (status === 'WARNING') return 'Minor electrical irregularity or single bulb out.';
      return 'Alternator charging failure or short circuit detected. Risk of sudden battery drain.';
    default:
      return 'System condition checked during inspection.';
  }
}

// DataStore API
export const dataStore = {
  subscribe(fn) {
    listeners.push(fn);
    return () => {
      listeners = listeners.filter((l) => l !== fn);
    };
  },

  // -----------------------
  // VEHICLE MANAGEMENT
  // -----------------------
  // -----------------------
  // MECHANIC JOB ASSIGNMENTS
  // -----------------------
  getMechanicJobs(mechanicIdentifier, { filter = 'TODAY' } = {}) {
    const mechId = String(mechanicIdentifier || '').trim();
    if (!mechId) return [];

    let assigned = vehicles.filter((v) => {
      if (v.isArchived) return false;
      const mId = String(v.assignedMechanicId || v.registeredBy || '').trim();
      const mName = String(v.assignedMechanicName || '').trim().toLowerCase();
      return (
        mId === mechId ||
        mId === `mech-${mechId}` ||
        mName === mechId.toLowerCase() ||
        (mechId === '1001' && (mId === '1001' || mId === 'mech-1' || mId === 'MECH-AHM-001' || mName.includes('sunil'))) ||
        (mechId === '1002' && (mId === '1002' || mId === 'mech-2' || mId === 'MECH-AHM-002' || mName.includes('amit'))) ||
        (mechId === '1003' && (mId === '1003' || mId === 'mech-3' || mId === 'MECH-AHM-003' || mName.includes('farhan'))) ||
        (mechId === '1004' && (mId === '1004' || mId === 'mech-4' || mId === 'MECH-AHM-004' || mName.includes('karan')))
      );
    });

    return assigned.map((veh) => {
      const vInsps = inspections
        .filter((i) => i.vehicleId === veh.id && i.status !== 'VOIDED')
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      const latestInsp = vInsps[0] || null;

      const vServices = serviceRecords
        .filter((s) => s.vehicleId === veh.id && s.status !== 'VOIDED')
        .sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));
      const latestService = vServices[0] || null;

      const activeDraftInsp = inspections.find((i) => i.vehicleId === veh.id && i.status === 'DRAFT');
      const activeDraftService = serviceRecords.find((s) => s.vehicleId === veh.id && s.status === 'DRAFT');

      let currentJobStatus = veh.jobStatus || 'WAITING';
      if (currentJobStatus !== 'COMPLETED' && (activeDraftInsp || activeDraftService)) {
        currentJobStatus = 'IN_PROGRESS';
      }

      return {
        ...veh,
        jobStatus: currentJobStatus,
        assignedDate: veh.assignedDate || new Date().toISOString().split('T')[0],
        workDescription: veh.workDescription || 'Multi-point vehicle health check and diagnostic inspection',
        priority: veh.priority || 'NORMAL',
        latestHealthScore: latestInsp?.overallHealth ?? null,
        latestCoverage: latestInsp?.coverage ?? 0,
        lastInspectionDate: latestInsp?.date ?? null,
        latestServiceDate: latestService?.serviceDate ?? null,
        draftInspectionId: activeDraftInsp?.id || null,
        draftServiceId: activeDraftService?.id || null,
        inspectionsCount: vInsps.length,
        servicesCount: vServices.length,
      };
    });
  },

  updateJobStatus(vehicleId, status) {
    const veh = vehicles.find((v) => v.id === vehicleId);
    if (veh) {
      veh.jobStatus = status;
      veh.updatedAt = new Date().toISOString();
      notifyListeners();

      // Asynchronously sync status to backend if available
      mobileVehiclesApi.update(veh.id, { jobStatus: status }).catch(() => {});
    }
    return veh;
  },
  getVehicles({ query = '', includeArchived = false } = {}) {
    let list = [...vehicles];
    if (!includeArchived) {
      list = list.filter((v) => !v.isArchived);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (v) =>
          v.regNumber.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          v.manufacturer.toLowerCase().includes(q) ||
          (v.variant && v.variant.toLowerCase().includes(q)) ||
          v.ownerPhone.includes(q) ||
          v.ownerName.toLowerCase().includes(q)
      );
    }
    return list;
  },

  getVehicleById(id) {
    if (!id) return null;
    return vehicles.find(
      (v) => v.id === id || v.regNumber.toUpperCase() === id.toUpperCase()
    ) || null;
  },

  createVehicle(data, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const cleanReg = (data.regNumber || '').trim().toUpperCase();
    if (!cleanReg) throw new Error('Registration number is required.');

    const duplicate = vehicles.find((v) => v.regNumber === cleanReg);
    if (duplicate) {
      throw new Error(`Vehicle ${cleanReg} is already registered.`);
    }

    const cleanPhone = (data.ownerPhone || '').trim();
    if (!cleanPhone) throw new Error('Customer contact number is required.');

    const newVeh = {
      id: `veh-${Date.now()}`,
      regNumber: cleanReg,
      manufacturer: (data.manufacturer || '').trim(),
      model: (data.model || '').trim(),
      variant: (data.variant || '').trim(),
      year: parseInt(data.year, 10) || new Date().getFullYear(),
      fuelType: data.fuelType || 'Petrol',
      // Used by the health-score ML engine to judge brake pad wear relative
      // to this vehicle's own OEM spec instead of a flat number for every
      // car (Hatchback/Sedan/SUV -- see ml-health-engine-design.md section 16.5).
      vehicleClass: data.vehicleClass || 'Sedan',
      // Used by the health-score ML engine as a wear-rate context signal --
      // highway driving wears brakes/tyres/suspension faster than city
      // driving (City/Highway/Mixed -- see ml-health-engine-design.md section 16.8).
      usageType: data.usageType || 'City',
      odometerKm: parseInt(data.odometerKm, 10) || 0,
      isArchived: false,
      archiveReason: null,
      ownerId: `own-${cleanPhone.replace(/[^0-9]/g, '').slice(-4)}`,
      ownerName: (data.ownerName || 'Customer').trim(),
      ownerPhone: cleanPhone,
      ownerEmail: (data.ownerEmail || '').trim().toLowerCase(),
      ownerAddress: (data.ownerAddress || '').trim(),
      registeredBy: String(actor.id),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vehicles.unshift(newVeh);

    // Sync or create owner profile
    const existingOwner = ownerProfiles.find((o) => o.phone === cleanPhone);
    if (existingOwner) {
      if (data.ownerName) existingOwner.name = data.ownerName.trim();
    } else {
      ownerProfiles.push({
        id: newVeh.ownerId,
        name: newVeh.ownerName,
        phone: cleanPhone,
        email: newVeh.ownerEmail,
        address: newVeh.ownerAddress,
        notificationPreferences: {
          criticalAlerts: true,
          serviceReminders: true,
          inspectionReports: true,
        },
        createdAt: new Date().toISOString(),
      });
    }

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'VEHICLE_REGISTERED',
      entityType: 'VEHICLE',
      entityId: newVeh.id,
      vehicleId: newVeh.id,
      description: `Registered new vehicle ${newVeh.regNumber} (${newVeh.manufacturer} ${newVeh.model}) for ${newVeh.ownerName}`,
    });

    notifyListeners();
    return newVeh;
  },

  updateVehicle(id, updates, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const index = vehicles.findIndex((v) => v.id === id);
    if (index === -1) throw new Error('Vehicle not found.');

    const current = vehicles[index];
    if (updates.odometerKm !== undefined) {
      const newOdo = parseInt(updates.odometerKm, 10);
      if (newOdo < current.odometerKm) {
        throw new Error(
          `Updated odometer (${newOdo} km) cannot be less than current odometer (${current.odometerKm} km).`
        );
      }
    }

    const updated = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    vehicles[index] = updated;

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'VEHICLE_EDITED',
      entityType: 'VEHICLE',
      entityId: updated.id,
      vehicleId: updated.id,
      description: `Updated profile details for vehicle ${updated.regNumber}`,
    });

    notifyListeners();
    return updated;
  },

  archiveVehicle(id, reason, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const index = vehicles.findIndex((v) => v.id === id);
    if (index === -1) throw new Error('Vehicle not found.');

    if (!reason || reason.trim().length < 3) {
      throw new Error('A reason is required to archive a vehicle.');
    }

    vehicles[index].isArchived = true;
    vehicles[index].archiveReason = reason.trim();
    vehicles[index].updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'VEHICLE_ARCHIVED',
      entityType: 'VEHICLE',
      entityId: id,
      vehicleId: id,
      description: `Archived vehicle ${vehicles[index].regNumber}. Records preserved.`,
      reason: reason.trim(),
    });

    notifyListeners();
    return vehicles[index];
  },

  // -----------------------
  // OWNER & CUSTOMER ACCESSORS
  // -----------------------
  getOwnerProfile(phoneOrId) {
    if (!phoneOrId) return null;
    return ownerProfiles.find((o) => o.phone === phoneOrId || o.id === phoneOrId) || null;
  },

  updateOwnerProfile(phoneOrId, updates) {
    const idx = ownerProfiles.findIndex((o) => o.phone === phoneOrId || o.id === phoneOrId);
    let owner = null;

    if (idx >= 0) {
      owner = {
        ...ownerProfiles[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      ownerProfiles[idx] = owner;
    } else {
      owner = {
        id: `own-${Date.now()}`,
        name: updates.name || 'Customer',
        phone: phoneOrId,
        email: updates.email || '',
        address: updates.address || '',
        notificationPreferences: updates.notificationPreferences || {
          criticalAlerts: true,
          serviceReminders: true,
          inspectionReports: true,
        },
        createdAt: new Date().toISOString(),
      };
      ownerProfiles.push(owner);
    }

    // Sync vehicle owner display values
    vehicles.forEach((v) => {
      if (v.ownerPhone === owner.phone || v.ownerId === owner.id) {
        if (updates.name) v.ownerName = updates.name;
        if (updates.email) v.ownerEmail = updates.email;
        if (updates.address) v.ownerAddress = updates.address;
      }
    });

    this.addAuditLog({
      actorId: owner.id,
      actorName: owner.name,
      actorRole: 'OWNER',
      action: 'OWNER_PROFILE_UPDATED',
      entityType: 'USER',
      entityId: owner.id,
      description: `Customer ${owner.name} updated account preferences`,
    });

    notifyListeners();
    return owner;
  },

  getOwnerVehicles(phoneOrId) {
    if (!phoneOrId) return [];
    const list = vehicles.filter(
      (v) => (v.ownerPhone === phoneOrId || v.ownerId === phoneOrId) && !v.isArchived
    );

    return list.map((veh) => {
      const vInsps = inspections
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
  },

  getOwnerVehicleDashboard(vehicleId) {
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) return null;

    const vInsps = inspections
      .filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED')
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const latestInsp = vInsps[0] || null;

    const vServices = serviceRecords
      .filter((s) => s.vehicleId === vehicle.id && s.status !== 'VOIDED')
      .sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));
    const latestService = vServices[0] || null;

    // Detect critical safety hazard
    const criticalAlerts = [];
    if (latestInsp?.alerts) {
      latestInsp.alerts.forEach((a) => {
        if (a.severity === 'CRITICAL') criticalAlerts.push(a);
      });
    }

    // Health state classification
    let healthState = 'NO_INSPECTION';
    let healthLabel = 'No Inspection Logged';
    let healthSub = 'Book an inspection at an authorized workshop.';

    if (latestInsp) {
      if (criticalAlerts.length > 0) {
        healthState = 'CRITICAL_HAZARD';
        healthLabel = 'Critical Safety Issue Detected';
        healthSub = 'Immediate attention recommended. Safety hazard flagged independently of score.';
      } else if (latestInsp.coverage < 100) {
        healthState = 'INCOMPLETE';
        healthLabel = `Inspection Incomplete (${latestInsp.coverage}%)`;
        healthSub = `${latestInsp.components.filter((c) => c.inspected).length} of 8 systems inspected. Remaining systems require verification.`;
      } else if (latestInsp.overallHealth >= 80) {
        healthState = 'HEALTHY';
        healthLabel = 'Healthy Condition';
        healthSub = 'All verified physical observations within safe operational parameters.';
      } else if (latestInsp.overallHealth >= 60) {
        healthState = 'NEEDS_ATTENTION';
        healthLabel = 'Needs Attention';
        healthSub = 'Moderate wear identified. Scheduled service recommended soon.';
      } else {
        healthState = 'POOR';
        healthLabel = 'Poor Condition';
        healthSub = 'Substantial mechanical degradation observed across multiple systems.';
      }
    }

    // Enriched 8 components with customer-friendly descriptions
    const componentsAnalysis = INSPECTION_COMPONENTS.map((compName) => {
      const match = latestInsp?.components?.find((c) => c.name === compName);
      const isInspected = match ? match.inspected : false;
      const score = match ? match.score : null;
      const status = match ? match.status : 'NOT_INSPECTED';
      const readings = match ? match.readings : null;

      const explanation = isInspected
        ? getComponentExplanation(compName, status, readings)
        : 'This component was not tested during the physical inspection session.';

      return {
        name: compName,
        inspected: isInspected,
        score,
        status,
        readings,
        explanation,
        lastInspectedDate: latestInsp?.date || null,
      };
    });

    // Upcoming / Overdue Maintenance calculations
    let maintenanceDue = null;
    if (latestService?.nextServiceDueDate || latestService?.nextServiceDueOdometerKm) {
      const now = new Date();
      let isOverdue = false;
      let isDueSoon = false;
      let daysRemaining = null;
      let kmRemaining = null;

      if (latestService.nextServiceDueDate) {
        const dueDate = new Date(latestService.nextServiceDueDate);
        daysRemaining = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
        if (daysRemaining < 0) isOverdue = true;
        else if (daysRemaining <= 30) isDueSoon = true;
      }

      if (latestService.nextServiceDueOdometerKm && vehicle.odometerKm) {
        kmRemaining = latestService.nextServiceDueOdometerKm - vehicle.odometerKm;
        if (kmRemaining <= 0) isOverdue = true;
        else if (kmRemaining <= 1000) isDueSoon = true;
      }

      maintenanceDue = {
        dueDate: latestService.nextServiceDueDate,
        dueOdometerKm: latestService.nextServiceDueOdometerKm,
        isOverdue,
        isDueSoon,
        daysRemaining,
        kmRemaining,
        serviceType: latestService.serviceType,
      };
    }

    return {
      vehicle,
      healthState,
      healthLabel,
      healthSub,
      latestInspection: latestInsp,
      latestService,
      componentsAnalysis,
      criticalAlerts,
      recommendations: latestInsp?.recommendations || [],
      maintenanceDue,
      totalInspectionsCount: vInsps.length,
      totalServicesCount: vServices.length,
    };
  },

  getOwnerVehicleTrends(vehicleId, range = 'all') {
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) return { dataPoints: [], vehicle: null };

    let insps = inspections
      .filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED')
      .sort((a, b) => new Date(a.date) - new Date(b.date)); // Chronological

    const now = new Date();
    if (range === '3m') {
      const cutoff = new Date();
      cutoff.setMonth(now.getMonth() - 3);
      insps = insps.filter((i) => new Date(i.date) >= cutoff);
    } else if (range === '6m') {
      const cutoff = new Date();
      cutoff.setMonth(now.getMonth() - 6);
      insps = insps.filter((i) => new Date(i.date) >= cutoff);
    } else if (range === '1y') {
      const cutoff = new Date();
      cutoff.setFullYear(now.getFullYear() - 1);
      insps = insps.filter((i) => new Date(i.date) >= cutoff);
    }

    const dataPoints = insps.map((insp, idx) => {
      const prev = idx > 0 ? insps[idx - 1] : null;
      const scoreDiff =
        prev && insp.overallHealth != null && prev.overallHealth != null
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

    return {
      vehicle,
      range,
      dataPoints,
    };
  },

  getOwnerVehicleTips(vehicleId, priorityFilter = 'ALL') {
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) return [];

    const tips = [];

    // 1. Physical inspection findings
    const vInsps = inspections.filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED');
    const latestInsp = vInsps.sort((a, b) => new Date(b.date) - new Date(a.date))[0];

    if (latestInsp?.recommendations) {
      latestInsp.recommendations.forEach((rec) => {
        tips.push({
          id: rec.id || `tip-insp-${Math.random()}`,
          vehicleId: vehicle.id,
          title: rec.title || `${rec.component} Maintenance`,
          simpleExplanation:
            rec.simpleExplanation ||
            rec.detectedFinding ||
            'Inspection finding requires scheduled workshop attention.',
          whyItMatters:
            rec.whyItMatters ||
            'Resolving this maintenance item prevents premature component wear and protects vehicle reliability.',
          priority: rec.priority || 'MEDIUM',
          recommendedAction: rec.recommendedAction,
          timeframe: rec.timeframe || 'Next scheduled visit',
          component: rec.component,
          source: 'MECHANIC_INSPECTION',
          sourceLabel: 'Mechanic Physical Inspection',
          status: rec.status || 'PENDING',
        });
      });
    }

    // 2. Scheduled maintenance reminders
    const vServices = serviceRecords.filter((s) => s.vehicleId === vehicle.id && s.status !== 'VOIDED');
    const latestService = vServices.sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate))[0];

    if (latestService?.nextServiceDueDate || latestService?.nextServiceDueOdometerKm) {
      const isDueSoon =
        latestService.nextServiceDueOdometerKm &&
        vehicle.odometerKm &&
        latestService.nextServiceDueOdometerKm - vehicle.odometerKm <= 2000;

      tips.push({
        id: `tip-sched-${vehicle.id}`,
        vehicleId: vehicle.id,
        title: 'Periodic Scheduled Service',
        simpleExplanation: `Your next standard maintenance service (${latestService.serviceType}) is scheduled at ${latestService.nextServiceDueOdometerKm?.toLocaleString() || 'due'} km.`,
        whyItMatters:
          'Regular oil, filter, and fluid replacements are essential to preserve powertrain longevity and fuel economy.',
        priority: isDueSoon ? 'HIGH' : 'LOW',
        recommendedAction: 'Schedule an authorized workshop service appointment.',
        timeframe: latestService.nextServiceDueDate
          ? `By ${new Date(latestService.nextServiceDueDate).toLocaleDateString('en-IN')}`
          : 'At 10,000 km interval',
        component: 'General',
        source: 'SCHEDULED_INTERVAL',
        sourceLabel: 'Maintenance Schedule Reminder',
        status: 'PENDING',
      });
    }

    if (priorityFilter && priorityFilter !== 'ALL') {
      return tips.filter((t) => t.priority.toUpperCase() === priorityFilter.toUpperCase());
    }

    return tips;
  },

  toggleTipCompleted(tipId) {
    inspections.forEach((insp) => {
      if (insp.recommendations) {
        insp.recommendations.forEach((rec) => {
          if (rec.id === tipId) {
            rec.status = rec.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
          }
        });
      }
    });
    notifyListeners();
  },

  getOwnerVehicleHistory(vehicleId, filter = 'ALL') {
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) return [];

    const timeline = [];

    // Inspections
    if (filter === 'ALL' || filter === 'INSPECTIONS') {
      const vInsps = inspections.filter((i) => i.vehicleId === vehicle.id && i.status !== 'VOIDED');
      vInsps.forEach((insp) => {
        timeline.push({
          type: 'INSPECTION',
          id: insp.id,
          date: insp.date,
          odometerKm: insp.odometerKm,
          mechanicName: insp.mechanicName,
          status: insp.status,
          title: `Certified Multi-Point Inspection (${insp.coverage}% Coverage)`,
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

    // Services
    if (filter === 'ALL' || filter === 'SERVICES') {
      const vServices = serviceRecords.filter((s) => s.vehicleId === vehicle.id && s.status !== 'VOIDED');
      vServices.forEach((srv) => {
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
    return timeline;
  },

  getOwnerVehicleAlerts(vehicleId, filter = 'ALL') {
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) return [];

    let list = notifications.filter((n) => n.vehicleId === vehicle.id);

    if (filter === 'UNREAD') {
      list = list.filter((n) => !n.read);
    } else if (filter === 'CRITICAL') {
      list = list.filter((n) => n.severity === 'CRITICAL');
    }

    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    return list;
  },

  markAlertRead(alertId) {
    const alt = notifications.find((n) => n.id === alertId);
    if (alt) {
      alt.read = true;
      notifyListeners();
    }
  },

  markAllAlertsRead(vehicleId) {
    notifications.forEach((n) => {
      if (!vehicleId || n.vehicleId === vehicleId) {
        n.read = true;
      }
    });
    notifyListeners();
  },

  // -----------------------
  // INSPECTION MANAGEMENT
  // -----------------------
  getInspections({ vehicleId, status, mechanicId } = {}) {
    let list = [...inspections];
    if (vehicleId) {
      list = list.filter((i) => i.vehicleId === vehicleId);
    }
    if (status) {
      list = list.filter((i) => i.status.toUpperCase() === status.toUpperCase());
    }
    if (mechanicId) {
      list = list.filter((i) => i.mechanicId === String(mechanicId));
    }
    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    return list;
  },

  getInspectionById(id) {
    return inspections.find((i) => i.id === id) || null;
  },

  saveInspectionDraft(draftData, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const { id, vehicleId, odometerKm, notes, components = [], generalCondition = null } = draftData;
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');

    const inspectedCount = components.filter((c) => c.inspected).length;
    const coverage = Math.round((inspectedCount / 8) * 1000) / 10;

    let existingIndex = id ? inspections.findIndex((i) => i.id === id) : -1;

    const draftRecord = {
      id: id || `insp-${Date.now()}`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      vehicleModel: `${vehicle.manufacturer} ${vehicle.model} ${vehicle.variant || ''} (${vehicle.year})`,
      mechanicId: String(actor.id),
      mechanicName: actor.name,
      date: new Date().toISOString(),
      odometerKm: odometerKm ? parseInt(odometerKm, 10) : vehicle.odometerKm,
      status: 'DRAFT',
      overallHealth: null,
      coverage,
      ruleVersion: 'v1.0.2',
      notes: notes || '',
      criticalCount: 0,
      warningCount: 0,
      components,
      generalCondition,
      alerts: [],
      recommendations: [],
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      inspections[existingIndex] = draftRecord;
    } else {
      inspections.unshift(draftRecord);
    }

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'INSPECTION_DRAFT_SAVED',
      entityType: 'INSPECTION',
      entityId: draftRecord.id,
      vehicleId: vehicle.id,
      description: `Saved inspection draft for ${vehicle.regNumber} (Coverage: ${coverage}%)`,
    });

    notifyListeners();
    return draftRecord;
  },

  finalizeInspection(data, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const {
      id,
      vehicleId,
      odometerKm,
      notes,
      components = [],
      generalCondition = null,
      amendedFromId = null,
      amendReason = null,
    } = data;
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');

    const weights = {
      Brakes: 0.20,
      Tyres: 0.15,
      Engine: 0.20,
      Battery: 0.10,
      Suspension: 0.10,
      Transmission: 0.10,
      'Cooling System': 0.08,
      'Electrical System': 0.07,
    };

    let totalWeight = 0;
    let weightedSum = 0;
    let criticalCount = 0;
    let warningCount = 0;
    let inspectedCount = 0;
    const alerts = [];
    const recommendations = [];

    const processedComponents = components.map((comp) => {
      const isInspected = Boolean(comp.inspected);
      if (!isInspected) {
        return {
          name: comp.name,
          score: null,
          status: 'NOT_INSPECTED',
          inspected: false,
          readings: null,
        };
      }

      inspectedCount += 1;
      const score = typeof comp.score === 'number' ? comp.score : 80;
      let compStatus = 'GOOD';
      if (score < 50) {
        compStatus = 'CRITICAL';
        criticalCount += 1;
      } else if (score < 75) {
        compStatus = 'WARNING';
        warningCount += 1;
      }

      const w = weights[comp.name] || 0.1;
      totalWeight += w;
      weightedSum += score * w;

      // Detect safety alerts and recommendations
      if (comp.name === 'Brakes' && comp.readings && comp.readings.padThicknessMm < 2.0) {
        const altId = `alt-${Date.now()}-brk`;
        alerts.push({
          id: altId,
          component: 'Brakes',
          severity: 'CRITICAL',
          title: 'Brake Pad Thickness Critical (<2.0mm)',
          description: `Brake pad measured at ${comp.readings.padThicknessMm}mm. Danger of rotor destruction and failure.`,
          actionRequired: 'Replace brake pads and inspect rotors immediately.',
        });
        recommendations.push({
          id: `rec-${Date.now()}-brk`,
          vehicleId: vehicle.id,
          component: 'Brakes',
          title: 'Critical Front Brake Overhaul',
          detectedFinding: `Brake pad worn to ${comp.readings.padThicknessMm}mm (Below 2.0mm safety threshold).`,
          simpleExplanation: 'Your brake pads have worn past the 2.0mm safe limit and will soon damage the brake rotors.',
          whyItMatters: 'Extremely thin brake pads cause brake fade and failure under emergency braking.',
          recommendedAction: 'Fit new OEM brake pad set & flush brake fluid.',
          priority: 'CRITICAL',
          timeframe: 'Immediate',
          source: 'MECHANIC_INSPECTION',
          status: 'PENDING',
        });

        // Push to notifications
        notifications.unshift({
          id: `notif-${Date.now()}-brk`,
          vehicleId: vehicle.id,
          regNumber: vehicle.regNumber,
          title: 'Critical Safety Hazard: Brakes',
          body: `Front brake pads measured at ${comp.readings.padThicknessMm}mm. Immediate replacement required.`,
          severity: 'CRITICAL',
          type: 'SAFETY_HAZARD',
          time: 'Just now',
          date: new Date().toISOString(),
          read: false,
          relatedInspectionId: id || 'insp-latest',
        });
      } else if (score < 60) {
        recommendations.push({
          id: `rec-${Date.now()}-${comp.name.toLowerCase()}`,
          vehicleId: vehicle.id,
          component: comp.name,
          title: `${comp.name} Service Recommended`,
          detectedFinding: `${comp.name} performance rated at ${score}/100`,
          simpleExplanation: `Physical inspection detected moderate wear in the ${comp.name} system.`,
          whyItMatters: 'Addressing this early prevents more costly mechanical damage later.',
          recommendedAction: `Inspect and service ${comp.name} components.`,
          priority: 'HIGH',
          timeframe: 'Within 7 days',
          source: 'MECHANIC_INSPECTION',
          status: 'PENDING',
        });
      }

      return {
        name: comp.name,
        score,
        status: compStatus,
        inspected: true,
        readings: comp.readings || null,
      };
    });

    // General Condition (reported symptoms) -- soft, reported observations,
    // not measured thresholds. Flagged as WARNING (not CRITICAL) and kept
    // out of the weighted health score entirely, same as the real backend's
    // safetyEngine.js/recommendationEngine.js (see
    // ml-health-engine-design.md section 16.8).
    if (generalCondition && generalCondition.vibrationReported) {
      alerts.push({
        id: `alt-${Date.now()}-vib`,
        component: 'GENERAL',
        severity: 'WARNING',
        title: 'Vibration Reported While Driving',
        description: 'Vibration was reported during this inspection. Possible causes include wheel balance, tyre condition, brake rotor runout, or suspension wear.',
        actionRequired: 'Perform wheel balancing/alignment check and inspect brakes and suspension for the reported vibration.',
      });
      recommendations.push({
        id: `rec-${Date.now()}-vib`,
        vehicleId: vehicle.id,
        component: 'GENERAL',
        title: 'Investigate Reported Vibration',
        detectedFinding: 'Vibration reported while driving.',
        simpleExplanation: 'You or the mechanic reported vibration while driving this vehicle.',
        whyItMatters: 'Vibration can indicate wheel balance, tyre, brake rotor, or suspension issues that worsen over time.',
        recommendedAction: 'Check wheel balance/alignment and inspect brakes and suspension.',
        priority: 'MEDIUM',
        timeframe: 'Next workshop visit',
        source: 'MECHANIC_INSPECTION',
        status: 'PENDING',
      });
    }

    if (generalCondition && generalCondition.unusualNoiseReported) {
      alerts.push({
        id: `alt-${Date.now()}-noise`,
        component: 'GENERAL',
        severity: 'WARNING',
        title: 'Unusual Noise Reported',
        description: 'An unusual noise was reported during this inspection. Source not yet isolated to a specific component.',
        actionRequired: 'Road-test the vehicle and isolate the noise source (engine, suspension, brakes, or exhaust).',
      });
      recommendations.push({
        id: `rec-${Date.now()}-noise`,
        vehicleId: vehicle.id,
        component: 'GENERAL',
        title: 'Investigate Reported Noise',
        detectedFinding: 'Unusual noise reported.',
        simpleExplanation: 'You or the mechanic reported an unusual noise from this vehicle.',
        whyItMatters: 'Unexplained noises can be an early sign of mechanical wear before it shows up elsewhere.',
        recommendedAction: 'Road-test and isolate the noise source before the next long trip.',
        priority: 'MEDIUM',
        timeframe: 'Next workshop visit',
        source: 'MECHANIC_INSPECTION',
        status: 'PENDING',
      });
    }

    const coverage = Math.round((inspectedCount / 8) * 1000) / 10;
    const overallHealth = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null;

    if (odometerKm && parseInt(odometerKm, 10) > vehicle.odometerKm) {
      vehicle.odometerKm = parseInt(odometerKm, 10);
      vehicle.updatedAt = new Date().toISOString();
    }

    const finalRecord = {
      id: id || `insp-${Date.now()}`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      vehicleModel: `${vehicle.manufacturer} ${vehicle.model} ${vehicle.variant || ''} (${vehicle.year})`,
      mechanicId: String(actor.id),
      mechanicName: actor.name,
      date: new Date().toISOString(),
      odometerKm: odometerKm ? parseInt(odometerKm, 10) : vehicle.odometerKm,
      status: amendedFromId ? 'AMENDED' : 'FINALIZED',
      overallHealth,
      coverage,
      ruleVersion: 'v1.0.2',
      notes: notes || '',
      // Only count CRITICAL-severity alerts here -- WARNING-severity alerts
      // (e.g. reported vibration/noise, see section 16.8) must not inflate
      // the critical-hazard count shown to the customer.
      criticalCount: criticalCount + alerts.filter((a) => a.severity === 'CRITICAL').length,
      warningCount,
      components: processedComponents,
      generalCondition,
      alerts,
      recommendations,
      amendedFromId: amendedFromId || null,
      amendReason: amendReason || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existingIndex = inspections.findIndex((i) => i.id === finalRecord.id);
    if (existingIndex >= 0) {
      inspections[existingIndex] = finalRecord;
    } else {
      inspections.unshift(finalRecord);
    }

    // Add Inspection Published Notification
    notifications.unshift({
      id: `notif-${Date.now()}-pub`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      title: 'New Inspection Report Published',
      body: `Certified multi-point physical inspection completed. Health Score: ${overallHealth != null ? `${overallHealth}/100` : 'Coverage Incomplete'}.`,
      severity: 'INFO',
      type: 'INSPECTION_COMPLETED',
      time: 'Just now',
      date: new Date().toISOString(),
      read: false,
      relatedInspectionId: finalRecord.id,
    });

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: amendedFromId ? 'INSPECTION_AMENDED' : 'INSPECTION_FINALIZED',
      entityType: 'INSPECTION',
      entityId: finalRecord.id,
      vehicleId: vehicle.id,
      description: `${amendedFromId ? 'Amended' : 'Finalized'} inspection for ${vehicle.regNumber}. Health: ${overallHealth}/100, Coverage: ${coverage}%`,
      reason: amendReason || 'Inspection completed',
    });

    notifyListeners();

    // Asynchronously sync inspection to backend if reachable
    mobileInspectionsApi
      .submit({
        vehicleId: vehicle.id,
        mechanicId: String(actor.id),
        mechanicName: actor.name,
        odometerKm: finalRecord.odometerKm,
        status: 'FINALIZED',
        notes: finalRecord.notes,
        rawReadings: finalRecord.components,
      })
      .catch(() => {});

    return finalRecord;
  },

  amendInspection(originalId, { reason, updates }, actor = { id: '1001', name: 'Ramesh Patel' }) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('A detailed reason (at least 5 characters) is required to amend an inspection.');
    }
    const original = this.getInspectionById(originalId);
    if (!original) throw new Error('Original inspection record not found.');

    original.status = 'AMENDED';
    original.updatedAt = new Date().toISOString();

    const newRecordData = {
      ...original,
      ...updates,
      id: `insp-${Date.now()}`,
      amendedFromId: original.id,
      amendReason: reason.trim(),
    };

    return this.finalizeInspection(newRecordData, actor);
  },

  voidInspection(id, reason, actor = { id: '1001', name: 'Ramesh Patel' }) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('A detailed reason (at least 5 characters) is required to void an inspection.');
    }
    const record = this.getInspectionById(id);
    if (!record) throw new Error('Inspection record not found.');

    record.status = 'VOIDED';
    record.voidReason = reason.trim();
    record.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'INSPECTION_VOIDED',
      entityType: 'INSPECTION',
      entityId: record.id,
      vehicleId: record.vehicleId,
      description: `Voided inspection ${record.id} for ${record.regNumber}`,
      reason: reason.trim(),
    });

    notifyListeners();
    return record;
  },

  // -----------------------
  // SERVICE MANAGEMENT
  // -----------------------
  getServices({ vehicleId, status } = {}) {
    let list = [...serviceRecords];
    if (vehicleId) {
      list = list.filter((s) => s.vehicleId === vehicleId);
    }
    if (status) {
      list = list.filter((s) => s.status.toUpperCase() === status.toUpperCase());
    }
    list.sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));
    return list;
  },

  getServiceById(id) {
    return serviceRecords.find((s) => s.id === id) || null;
  },

  saveServiceDraft(serviceData, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const { id, vehicleId, serviceType, component, workPerformed, remarks, labourCost, parts = [], odometerKm, damageFindings = [] } = serviceData;
    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');

    const totals = calculateServiceTotals(parts, labourCost);
    const existingIndex = id ? serviceRecords.findIndex((s) => s.id === id) : -1;

    const draft = {
      id: id || `srv-${Date.now()}`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      mechanicId: String(actor.id),
      mechanicName: actor.name,
      serviceDate: new Date().toISOString(),
      odometerKm: odometerKm ? parseInt(odometerKm, 10) : vehicle.odometerKm,
      serviceType: serviceType || 'General Service',
      component: component || 'General',
      workPerformed: workPerformed || '',
      remarks: remarks || '',
      labourCost: totals.labourCost,
      parts: totals.parts,
      partsCost: totals.partsCost,
      totalCost: totals.totalCost,
      status: 'DRAFT',
      voidReason: null,
      correctedFromId: null,
      nextServiceDueDate: null,
      nextServiceDueOdometerKm: null,
      // Damage findings captured via the Photo & Damage Scan step (DL model), each with its own
      // repair status: [{ id, angle, label, confidence, repairStatus: 'PENDING' | 'REPAIRED' }]
      damageFindings: Array.isArray(damageFindings) ? damageFindings : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      serviceRecords[existingIndex] = draft;
    } else {
      serviceRecords.unshift(draft);
    }

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'SERVICE_DRAFT_CREATED',
      entityType: 'SERVICE_RECORD',
      entityId: draft.id,
      vehicleId: vehicle.id,
      description: `Saved service draft for ${vehicle.regNumber} (${draft.serviceType}). Subtotal: ₹${draft.totalCost}`,
    });

    notifyListeners();
    return draft;
  },

  finalizeService(serviceData, actor = { id: '1001', name: 'Ramesh Patel' }) {
    const {
      id,
      vehicleId,
      serviceDate,
      odometerKm,
      serviceType,
      component,
      workPerformed,
      remarks,
      labourCost,
      parts = [],
      nextServiceDueDate,
      nextServiceDueOdometerKm,
      correctedFromId,
      damageFindings = [],
    } = serviceData;

    const vehicle = this.getVehicleById(vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');

    if (!serviceType || !workPerformed) {
      throw new Error('Service type and work performed description are required.');
    }

    const totals = calculateServiceTotals(parts, labourCost);

    if (odometerKm && parseInt(odometerKm, 10) > vehicle.odometerKm) {
      vehicle.odometerKm = parseInt(odometerKm, 10);
      vehicle.updatedAt = new Date().toISOString();
    }

    const finalRecord = {
      id: id || `srv-${Date.now()}`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      mechanicId: String(actor.id),
      mechanicName: actor.name,
      serviceDate: serviceDate ? new Date(serviceDate).toISOString() : new Date().toISOString(),
      odometerKm: odometerKm ? parseInt(odometerKm, 10) : vehicle.odometerKm,
      serviceType: serviceType.trim(),
      component: (component || 'General').trim(),
      workPerformed: workPerformed.trim(),
      remarks: (remarks || '').trim(),
      labourCost: totals.labourCost,
      parts: totals.parts,
      partsCost: totals.partsCost,
      totalCost: totals.totalCost,
      status: 'FINALIZED',
      voidReason: null,
      correctedFromId: correctedFromId || null,
      nextServiceDueDate: nextServiceDueDate ? new Date(nextServiceDueDate).toISOString() : null,
      nextServiceDueOdometerKm: nextServiceDueOdometerKm ? parseInt(nextServiceDueOdometerKm, 10) : null,
      // Damage findings captured via the Photo & Damage Scan step (DL model), each with its own
      // repair status: [{ id, angle, label, confidence, repairStatus: 'PENDING' | 'REPAIRED' }]
      damageFindings: Array.isArray(damageFindings) ? damageFindings : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const existingIndex = serviceRecords.findIndex((s) => s.id === finalRecord.id);
    if (existingIndex >= 0) {
      serviceRecords[existingIndex] = finalRecord;
    } else {
      serviceRecords.unshift(finalRecord);
    }

    // Add Service Completed Notification for customer
    notifications.unshift({
      id: `notif-${Date.now()}-srv`,
      vehicleId: vehicle.id,
      regNumber: vehicle.regNumber,
      title: 'Service Completed & Invoiced',
      body: `Workshop service completed: ${finalRecord.serviceType}. Total: ₹${finalRecord.totalCost.toLocaleString()}.`,
      severity: 'INFO',
      type: 'SERVICE_COMPLETED',
      time: 'Just now',
      date: new Date().toISOString(),
      read: false,
      relatedServiceId: finalRecord.id,
    });

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: correctedFromId ? 'SERVICE_CORRECTED' : 'SERVICE_FINALIZED',
      entityType: 'SERVICE_RECORD',
      entityId: finalRecord.id,
      vehicleId: vehicle.id,
      description: `Finalized service record for ${vehicle.regNumber} (${finalRecord.serviceType}). Total: ₹${finalRecord.totalCost}`,
      reason: finalRecord.serviceType,
    });

    notifyListeners();

    // Asynchronously sync service to backend if reachable
    mobileServicesApi
      .create({
        vehicleId: vehicle.id,
        mechanicId: String(actor.id),
        mechanicName: actor.name,
        serviceDate: finalRecord.serviceDate,
        odometerKm: finalRecord.odometerKm,
        serviceType: finalRecord.serviceType,
        component: finalRecord.component,
        workPerformed: finalRecord.workPerformed,
        parts: finalRecord.parts,
        labourCost: finalRecord.labourCost,
        partsCost: finalRecord.partsCost,
        totalCost: finalRecord.totalCost,
        nextServiceDueDate: finalRecord.nextServiceDueDate,
        nextServiceDueOdometerKm: finalRecord.nextServiceDueOdometerKm,
        remarks: finalRecord.remarks,
      })
      .catch(() => {});

    return finalRecord;
  },

  correctService(id, { reason, updates }, actor = { id: '1001', name: 'Ramesh Patel' }) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('A detailed reason (at least 5 characters) is required to issue a service correction.');
    }
    const original = this.getServiceById(id);
    if (!original) throw new Error('Original service record not found.');

    original.status = 'CORRECTED';
    original.updatedAt = new Date().toISOString();

    const correctedData = {
      ...original,
      ...updates,
      id: `srv-${Date.now()}`,
      correctedFromId: original.id,
    };

    return this.finalizeService(correctedData, actor);
  },

  voidService(id, reason, actor = { id: '1001', name: 'Ramesh Patel' }) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('A valid reason (at least 5 characters) is required to void a service record.');
    }
    const record = this.getServiceById(id);
    if (!record) throw new Error('Service record not found.');

    record.status = 'VOIDED';
    record.voidReason = reason.trim();
    record.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId: String(actor.id),
      actorName: actor.name,
      action: 'SERVICE_VOIDED',
      entityType: 'SERVICE_RECORD',
      entityId: record.id,
      vehicleId: record.vehicleId,
      description: `Voided service record ${record.id} for ${record.regNumber}`,
      reason: reason.trim(),
    });

    notifyListeners();
    return record;
  },

  // -----------------------
  // AUDIT LOGS
  // -----------------------
  getAuditLogs({ vehicleId, entityType, limit = 50 } = {}) {
    let list = [...auditLogs];
    if (vehicleId) {
      list = list.filter((a) => a.vehicleId === vehicleId);
    }
    if (entityType) {
      list = list.filter((a) => a.entityType.toUpperCase() === entityType.toUpperCase());
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list.slice(0, limit);
  },

  addAuditLog(entry) {
    const log = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: entry.actorId || '1001',
      actorName: entry.actorName || 'Mechanic',
      actorRole: entry.actorRole || 'MECHANIC',
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      vehicleId: entry.vehicleId || null,
      description: entry.description,
      reason: entry.reason || null,
      createdAt: new Date().toISOString(),
    };
    auditLogs.unshift(log);
    return log;
  },

  // -----------------------
  // DASHBOARD METRICS
  // -----------------------
  getDashboardStats() {
    const today = new Date().toISOString().slice(0, 10);
    const todayCompleted = inspections.filter(
      (i) => i.date && i.date.startsWith(today) && (i.status === 'FINALIZED' || i.status === 'AMENDED')
    ).length;

    const inProgressDrafts = inspections.filter((i) => i.status === 'DRAFT');
    const serviceDrafts = serviceRecords.filter((s) => s.status === 'DRAFT');

    const criticalAlerts = [];
    inspections.forEach((insp) => {
      if (insp.status !== 'VOIDED' && insp.alerts) {
        insp.alerts.forEach((alert) => {
          if (alert.severity === 'CRITICAL') {
            criticalAlerts.push({
              ...alert,
              regNumber: insp.regNumber,
              vehicleModel: insp.vehicleModel,
              date: insp.date,
            });
          }
        });
      }
    });

    return {
      todayCompleted,
      inProgressCount: inProgressDrafts.length,
      totalCompleted: inspections.filter((i) => i.status === 'FINALIZED' || i.status === 'AMENDED').length,
      criticalAlertsCount: criticalAlerts.length,
      criticalAlerts,
      pendingDrafts: [
        ...inProgressDrafts.map((d) => ({
          type: 'INSPECTION',
          id: d.id,
          vehicleId: d.vehicleId,
          regNumber: d.regNumber,
          date: d.date,
          coverage: d.coverage,
        })),
        ...serviceDrafts.map((s) => ({
          type: 'SERVICE',
          id: s.id,
          vehicleId: s.vehicleId,
          regNumber: s.regNumber,
          date: s.serviceDate,
          serviceType: s.serviceType,
        })),
      ],
      recentVehicles: vehicles.filter((v) => !v.isArchived).slice(0, 6),
      recentActivity: auditLogs.slice(0, 8),
    };
  },

  // ----------------------------------------
  // BACKEND SYNCHRONIZATION & CONNECTIVITY
  // ----------------------------------------
  async checkBackendConnection() {
    return await checkBackendHealth();
  },

  async syncWithBackend() {
    try {
      const health = await checkBackendHealth();
      if (!health.connected) {
        return { synced: false, reason: 'Backend offline or unreachable' };
      }

      // Fetch active vehicles from backend
      const vRes = await mobileVehiclesApi.getAll();
      if (vRes.success && Array.isArray(vRes.data)) {
        vRes.data.forEach((backendVeh) => {
          const idx = vehicles.findIndex((v) => v.id === backendVeh.id || v.regNumber === backendVeh.regNumber);
          if (idx >= 0) {
            vehicles[idx] = { ...vehicles[idx], ...backendVeh };
          } else {
            vehicles.push(backendVeh);
          }
        });
      }

      // Fetch inspections from backend
      const iRes = await mobileInspectionsApi.getAll();
      if (iRes.success && Array.isArray(iRes.data)) {
        iRes.data.forEach((backendInsp) => {
          const idx = inspections.findIndex((i) => i.id === backendInsp.id);
          if (idx >= 0) {
            inspections[idx] = { ...inspections[idx], ...backendInsp };
          } else {
            inspections.unshift(backendInsp);
          }
        });
      }

      // Fetch service records from backend
      const sRes = await mobileServicesApi.getAll();
      if (sRes.success && Array.isArray(sRes.data)) {
        sRes.data.forEach((backendSrv) => {
          const idx = serviceRecords.findIndex((s) => s.id === backendSrv.id);
          if (idx >= 0) {
            serviceRecords[idx] = { ...serviceRecords[idx], ...backendSrv };
          } else {
            serviceRecords.unshift(backendSrv);
          }
        });
      }

      notifyListeners();
      return {
        synced: true,
        vehiclesCount: vehicles.length,
        inspectionsCount: inspections.length,
        servicesCount: serviceRecords.length,
      };
    } catch (e) {
      console.warn('dataStore.syncWithBackend error:', e);
      return { synced: false, error: e.message };
    }
  },
};
