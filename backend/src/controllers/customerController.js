// Customer Controller: Admin-facing CRUD for customer/owner profiles.
//
// Backed by the SAME ownerProfilesDb that the owner self-service portal
// (ownerController.js) already reads from -- a customer registered here is
// immediately a real, addressable owner for vehicle registration, not a
// page-local mock that disappears on refresh or isn't visible from the
// Vehicles admin page.
//
// Added Dec 2026 to fix: admin could "add" a new customer in the web-admin
// Owners page, but that customer never reached the backend, so the Vehicles
// page's "Vehicle Owner" dropdown (which lists real owners) never showed
// them -- making it impossible to register a car for a newly-added customer.
// See claude/ml-health-engine-design.md section 17 for the full writeup.
import { ownerProfilesDb } from './ownerController.js';
import { vehiclesDb } from './vehicleController.js';
import { addAuditLog } from './auditController.js';

function withVehiclesCount(owner) {
  const vehiclesCount = vehiclesDb.filter(
    (v) => !v.isArchived && (v.ownerId === owner.id || v.ownerPhone === owner.phone)
  ).length;
  return { ...owner, vehiclesCount };
}

export const getAllCustomers = (req, res) => {
  const data = ownerProfilesDb.map(withVehiclesCount);
  res.json({ success: true, count: data.length, data });
};

export const getCustomerById = (req, res) => {
  const { id } = req.params;
  const owner = ownerProfilesDb.find((o) => o.id === id);
  if (!owner) {
    return res.status(404).json({ success: false, message: 'Customer not found.' });
  }
  res.json({ success: true, data: withVehiclesCount(owner) });
};

export const createCustomer = (req, res) => {
  const { name, phone, email, address = '' } = req.body;

  if (!name || !String(name).trim() || !phone || !String(phone).trim() || !email || !String(email).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Name, phone number, and email are required.',
    });
  }

  const cleanPhone = String(phone).trim();
  if (cleanPhone.length < 10) {
    return res.status(400).json({ success: false, message: 'Phone number must be at least 10 digits.' });
  }

  const duplicate = ownerProfilesDb.find((o) => o.phone === cleanPhone);
  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: `A customer with phone number ${cleanPhone} is already registered.`,
    });
  }

  const newCustomer = {
    id: `own-${Date.now()}`,
    name: String(name).trim(),
    phone: cleanPhone,
    email: String(email).trim().toLowerCase(),
    address: String(address).trim() || 'Not specified',
    notificationPreferences: {
      criticalAlerts: true,
      serviceReminders: true,
      inspectionReports: true,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  ownerProfilesDb.unshift(newCustomer);

  addAuditLog({
    actorName: 'Admin',
    actorRole: 'ADMIN',
    action: 'CUSTOMER_REGISTERED',
    entityType: 'CUSTOMER',
    entityId: newCustomer.id,
    description: `Registered new customer ${newCustomer.name} (${newCustomer.phone}).`,
  });

  res.status(201).json({
    success: true,
    message: 'Customer registered successfully.',
    data: withVehiclesCount(newCustomer),
  });
};
