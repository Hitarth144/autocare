import { supabase } from '../lib/supabase';

export const INSPECTION_COMPONENTS = [
  'tyre',
  'headlight',
  'windshield',
  'body_panel',
  'battery_terminal',
];

/**
 * Documented Health Score Calculation:
 * - Evaluates all 5 required components: tyre, headlight, windshield, body_panel, battery_terminal.
 * - good = 100, warning = 60, critical = 20, unclear or unchecked = 0.
 * - Unclear or missing components NEVER count as good.
 */
export function calculateHealthScore(items = []) {
  const scoreMap = {
    good: 100,
    warning: 60,
    critical: 20,
    unclear: 0,
  };

  const byComponent = new Map();
  for (const item of items) {
    if (item?.component) {
      byComponent.set(item.component, item.condition || 'unclear');
    }
  }

  let total = 0;
  for (const component of INSPECTION_COMPONENTS) {
    const condition = byComponent.get(component) || 'unclear';
    total += scoreMap[condition] ?? 0;
  }

  return Math.round(total / INSPECTION_COMPONENTS.length);
}

/** 1. Lookup customer by verified email (never by unverified phone) */
export async function lookupCustomerByEmail(email) {
  const { data, error } = await supabase.rpc('lookup_customer_by_email', {
    p_email: email.trim().toLowerCase(),
  });
  if (error) throw error;
  return data?.[0] || null;
}

/** 2. Register a vehicle linked to a confirmed customer account */
export async function registerVehicle({ ownerId, registrationNumber, make, model, year, odometerKm, createdBy }) {
  const { data, error } = await supabase
    .from('vehicles')
    .insert({
      owner_id: ownerId,
      registration_number: registrationNumber.trim().toUpperCase(),
      make: make?.trim() || null,
      model: model?.trim() || null,
      year: year ? Number(year) : null,
      odometer_km: odometerKm ? Number(odometerKm) : 0,
      created_by: createdBy,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** 3. Save draft inspection & items, then approve + create customer notification */
export async function approveInspection({ inspectionId, vehicleId, ownerId, mechanicId, odometerKm, summary, items }) {
  const healthScore = calculateHealthScore(items);

  const { data: inspection, error: inspErr } = await supabase
    .from('inspections')
    .upsert({
      id: inspectionId,
      vehicle_id: vehicleId,
      mechanic_id: mechanicId,
      status: 'approved',
      odometer_km: odometerKm ? Number(odometerKm) : null,
      health_score: healthScore,
      summary: summary || null,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (inspErr) throw inspErr;

  if (items?.length) {
    const rows = items.map((item) => ({
      inspection_id: inspection.id,
      component: item.component,
      condition: item.condition || 'unclear',
      confidence: item.confidence || 'low',
      issues: item.issues || [],
      recommendation: item.recommendation || null,
      image_path: item.image_path || null,
    }));

    const { error: itemsErr } = await supabase
      .from('inspection_items')
      .upsert(rows, { onConflict: 'inspection_id,component' });

    if (itemsErr) throw itemsErr;
  }

  // Update vehicle's latest health_score and odometer_km
  const { error: vehErr } = await supabase
    .from('vehicles')
    .update({
      health_score: healthScore,
      ...(odometerKm ? { odometer_km: Number(odometerKm) } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', vehicleId);

  if (vehErr) throw vehErr;

  // Create notification for the customer on approval
  if (ownerId) {
    const { error: notifErr } = await supabase
      .from('notifications')
      .insert({
        user_id: ownerId,
        vehicle_id: vehicleId,
        inspection_id: inspection.id,
        title: 'Inspection Report Approved',
        message: `Your vehicle inspection has been approved with a health score of ${healthScore}/100.`,
      });

    if (notifErr) throw notifErr;
  }

  return { inspection, healthScore };
}

/** 4. Customer Report: fetch only mechanic-approved inspections for the customer */
export async function fetchCustomerApprovedInspections(vehicleId) {
  const { data, error } = await supabase
    .from('inspections')
    .select('*, inspection_items(*)')
    .eq('vehicle_id', vehicleId)
    .eq('status', 'approved')
    .order('approved_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** 5. Service History: fetch & add service records */
export async function fetchServiceRecords(vehicleId) {
  const { data, error } = await supabase
    .from('service_records')
    .select('*')
    .eq('vehicle_id', vehicleId)
    .order('service_date', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function addServiceRecord({ vehicleId, mechanicId, serviceDate, items, totalCost, billImagePath }) {
  const { data, error } = await supabase
    .from('service_records')
    .insert({
      vehicle_id: vehicleId,
      mechanic_id: mechanicId,
      service_date: serviceDate || new Date().toISOString().slice(0, 10),
      items: items || [],
      total_cost: Number(totalCost) || 0,
      bill_image_path: billImagePath || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
