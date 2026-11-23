export const demoOwners = [
  {
    id: 'own-001',
    name: 'Rajesh Sharma',
    phone: '9876543210',
    needsPasswordChange: false,
    vehicles: [
      {
        id: 'veh-001',
        regNumber: 'GJ-01-AB-1234',
        make: 'Hyundai',
        model: 'Creta SX(O)',
        year: 2022,
        fuelType: 'Diesel',
        odometerKm: 34500,
        overallHealth: 88,
        coverage: 100,
        inspectedCount: 8,
        totalComponents: 8,
        hasCriticalAlert: false,
        components: [
          { name: 'Engine', score: 92, status: 'GOOD', measurements: 'Clean synthetic oil, 0 OBD trouble codes, dry sump gasket' },
          { name: 'Battery', score: 88, status: 'GOOD', measurements: '12.5V resting, passed 100A load test, clean terminals' },
          { name: 'Brakes', score: 84, status: 'GOOD', measurements: '6.5mm pad thickness, smooth disc rotors, DOT4 fluid clean' },
          { name: 'Tyres', score: 80, status: 'GOOD', measurements: '4.2mm tread depth, 33 PSI, uniform wear, no sidewall cuts' },
          { name: 'Suspension', score: 90, status: 'GOOD', measurements: 'Hydraulic struts dry, quiet on test track, bushings intact' },
          { name: 'Transmission', score: 95, status: 'GOOD', measurements: 'Crisp gear shifts, fluid level nominal, zero leaks' },
          { name: 'Cooling System', score: 92, status: 'GOOD', measurements: 'Coolant level full, fan activates at 92°C, radiator fins clean' },
          { name: 'Electrical System', score: 90, status: 'GOOD', measurements: 'All exterior lamps working, alternator charging at 14.2V' },
        ],
        alerts: [],
        trends: [
          { date: 'May 2026', score: 94 },
          { date: 'Aug 2026', score: 91 },
          { date: 'Nov 2026', score: 88 },
        ],
        recommendations: [
          { id: 'r-1', title: 'Tyre Rotation Due', priority: 'MEDIUM', action: 'Rotate 4 tyres to balance tread wear pattern', timeframe: 'Next 1,000 km' }
        ],
        services: [
          { id: 's-1', date: '2026-10-10', type: 'Periodic Maintenance', parts: '5W-30 Synthetic Oil, Oil Filter, Air Filter', cost: 5450, mechanic: 'Mechanic #1001' }
        ]
      },
      {
        id: 'veh-002',
        regNumber: 'GJ-01-CD-5678',
        make: 'Honda',
        model: 'City ZX',
        year: 2020,
        fuelType: 'Petrol',
        odometerKm: 58200,
        overallHealth: 64,
        coverage: 87.5,
        inspectedCount: 7,
        totalComponents: 8,
        hasCriticalAlert: true,
        components: [
          { name: 'Brakes', score: 35, status: 'CRITICAL', measurements: '1.8mm pad thickness (Critical legal hazard < 2.0mm!)' },
          { name: 'Tyres', score: 60, status: 'WARNING', measurements: '2.8mm tread, hairline micro-cracking on sidewalls' },
          { name: 'Battery', score: 88, status: 'GOOD', measurements: '12.6V, load test passed, terminals greased' },
          { name: 'Engine', score: 76, status: 'WARNING', measurements: 'Dark oil, slight valve cover gasket misting' },
          { name: 'Cooling System', score: 85, status: 'GOOD', measurements: 'Coolant full, no leak, fan operational' },
          { name: 'Suspension', score: 72, status: 'GOOD', measurements: 'Minor front lower arm bushing play' },
          { name: 'Electrical System', score: 90, status: 'GOOD', measurements: 'All lighting circuits nominal' },
          { name: 'Transmission', score: null, status: 'NOT_INSPECTED', measurements: 'Not inspected during physical session' },
        ],
        alerts: [
          {
            id: 'alt-1',
            title: 'Critical Brake Pad Wear (1.8mm)',
            component: 'Brakes',
            action: 'Immediately replace front brake pad set before high-speed driving',
            detectedAt: '2026-11-15'
          }
        ],
        trends: [
          { date: 'Jan 2026', score: 82 },
          { date: 'Jun 2026', score: 74 },
          { date: 'Nov 2026', score: 64 },
        ],
        recommendations: [
          { id: 'r-2', title: 'Replace Front Brake Pads', priority: 'HIGH', action: 'Install new OEM brake pad set & flush hydraulic lines', timeframe: 'Within 48 hours' }
        ],
        services: [
          { id: 's-2', date: '2026-08-14', type: 'AC System Service', parts: 'R134a Gas, PAG Oil, Cabin Filter', cost: 3800, mechanic: 'Mechanic #1002' }
        ]
      }
    ]
  },
  {
    id: 'own-002',
    name: 'Ananya Desai',
    phone: '9811223344',
    needsPasswordChange: true,
    vehicles: []
  }
];

export const demoMechanics = [
  {
    id: 'mech-1',
    code: '1001',
    name: 'Sunil Verma',
    specialization: 'Master Diagnostic Technician',
    inspectionsToday: 4,
  },
  {
    id: 'mech-2',
    code: '1002',
    name: 'Amit Solanki',
    specialization: 'Brakes & Suspension Expert',
    inspectionsToday: 2,
  },
  {
    id: 'mech-3',
    code: '1003',
    name: 'Farhan Shaikh',
    specialization: 'Electrical & Transmission Tech',
    inspectionsToday: 3,
  }
];

export const notificationsList = [
  { id: 'n-1', title: 'Inspection Completed', body: 'Full 8-component physical inspection report for GJ-01-AB-1234 is ready.', time: '2 hours ago', read: false },
  { id: 'n-2', title: 'CRITICAL SAFETY HAZARD', body: 'Brake pad thickness on GJ-01-CD-5678 measured below 2.0mm safety threshold.', time: '1 day ago', read: false },
  { id: 'n-3', title: 'Maintenance Recommendation', body: 'Tyre rotation recommended within next 1,000 km.', time: '3 days ago', read: true },
];
