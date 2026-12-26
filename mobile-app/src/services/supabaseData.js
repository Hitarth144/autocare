import { supabase } from '../lib/supabase';

export const INSPECTION_COMPONENTS = [
  'engine', 'battery', 'brakes', 'tyres', 'suspension', 'transmission', 'cooling_system', 'electrical_system',
];

const DAMAGE_COMPONENTS = [
  'tyre', 'headlight', 'windshield', 'body_panel', 'battery_terminal',
  'engine', 'battery', 'brakes', 'tyres', 'suspension', 'transmission', 'cooling_system', 'electrical_system',
];

const COMPONENT_LABELS = {
  engine: 'Engine', battery: 'Battery', brakes: 'Brakes', tyres: 'Tyres',
  suspension: 'Suspension', transmission: 'Transmission', cooling_system: 'Cooling System',
  electrical_system: 'Electrical System',
};

function toComponentKey(value = '') {
  const key = String(value).trim().toLowerCase().replace(/[\s-]+/g, '_');
  const aliases = { tyre: 'tyres', cooling: 'cooling_system', electrical: 'electrical_system' };
  return aliases[key] || key;
}

export function mapVehicle(row) {
  const owner = row.profiles || row.owner || null;
  return {
    ...row,
    id: row.id,
    ownerId: row.owner_id,
    regNumber: row.registration_number,
    manufacturer: row.make || '',
    make: row.make || '',
    model: row.model || '',
    odometerKm: Number(row.odometer_km) || 0,
    healthScore: row.health_score ?? null,
    createdBy: row.created_by,
    ownerName: owner?.full_name || '',
    ownerEmail: owner?.email || '',
  };
}

export function mapInspection(row) {
  const items = row.inspection_items || [];
  const components = items.map((item) => {
    const component = toComponentKey(item.component);
    const readings = item.readings && typeof item.readings === 'object' ? item.readings : {};
    const condition = String(item.condition || 'unclear').toLowerCase();
    return {
      ...item,
      name: COMPONENT_LABELS[component] || item.component || 'Unknown system',
      component,
      condition,
      inspected: item.inspected === true || condition !== 'unclear' || Object.keys(readings).length > 0 || item.score != null,
      score: item.score ?? null,
      issues: Array.isArray(item.issues) ? item.issues : [],
      readings,
      recommendation: item.recommendation || '',
    };
  });
  return {
    ...row,
    inspectionId: row.id,
    vehicleId: row.vehicle_id,
    mechanicId: row.mechanic_id,
    status: row.status,
    date: row.approved_at || row.created_at,
    odometerKm: row.odometer_km ?? null,
    overallHealth: row.health_score ?? null,
    coverage: Math.round((new Set(components.map((item) => item.component)).size / INSPECTION_COMPONENTS.length) * 100),
    components,
    recommendations: components.filter((item) => item.recommendation).map((item) => ({ id: item.id, component: item.name, title: item.recommendation, detectedFinding: item.issues.join(', '), recommendedAction: item.recommendation, priority: item.condition.toUpperCase() })),
    alerts: components.filter((item) => ['warning', 'critical'].includes(item.condition)),
  };
}

export function mapServiceRecord(row) {
  return {
    ...row,
    serviceId: row.id,
    vehicleId: row.vehicle_id,
    mechanicId: row.mechanic_id,
    date: row.service_date,
    items: Array.isArray(row.items) ? row.items : [],
    totalCost: Number(row.total_cost) || 0,
    serviceType: row.items?.[0]?.serviceType || row.items?.[0]?.name || 'Service',
  };
}

/** Queries use the active Supabase session; row visibility is enforced by RLS. */
export async function getMyVehicles() {
  const { data, error } = await supabase.from('vehicles').select('*, profiles!vehicles_owner_id_fkey(id,full_name,email)').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapVehicle);
}

export async function getVehicleById(vehicleId) {
  if (!vehicleId) return null;
  const { data, error } = await supabase.from('vehicles').select('*, profiles!vehicles_owner_id_fkey(id,full_name,email)').eq('id', vehicleId).maybeSingle();
  if (error) throw error;
  return data ? mapVehicle(data) : null;
}

export async function updateVehicleOdometer(vehicleId, odometerKm) {
  const km = Number(odometerKm);
  if (!Number.isFinite(km) || km < 0) throw new Error('Enter a valid odometer reading.');
  const { data, error } = await supabase.from('vehicles').update({ odometer_km: km, updated_at: new Date().toISOString() }).eq('id', vehicleId).select().single();
  if (error) throw error;
  return mapVehicle(data);
}

export async function searchVehicles(query = '') {
  let request = supabase.from('vehicles').select('*, profiles!vehicles_owner_id_fkey(id,full_name,email)').order('created_at', { ascending: false });
  const clean = String(query).trim();
  if (clean) request = request.ilike('registration_number', `%${clean}%`);
  const { data, error } = await request;
  if (error) throw error;
  return (data || []).map(mapVehicle);
}

export async function getVehicleByRegistration(registrationNumber) {
  const cleanReg = String(registrationNumber).trim().toUpperCase();
  if (!cleanReg) return null;
  const { data, error } = await supabase
    .from('vehicles')
    .select('*, profiles!vehicles_owner_id_fkey(id,full_name,email)')
    .eq('registration_number', cleanReg)
    .maybeSingle();
  if (error) throw new Error(formatSupabaseError(error));
  return data ? mapVehicle(data) : null;
}

/** Resolve ownerId through lookupCustomerByEmail before calling this method. */
export async function registerVehicle({ ownerId, registrationNumber, make, model, year, odometerKm }) {
  if (!ownerId) throw new Error('Select an existing customer account before registering this vehicle.');
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user?.id) throw new Error('Sign in again before registering a vehicle.');
  const { data, error } = await supabase.from('vehicles').insert({
    owner_id: ownerId,
    registration_number: registrationNumber.trim().toUpperCase(),
    make: make?.trim() || null,
    model: model?.trim() || null,
    year: year ? Number(year) : null,
    odometer_km: odometerKm ? Number(odometerKm) : 0,
    created_by: authData.user.id,
  }).select('*, profiles!vehicles_owner_id_fkey(id,full_name,email)').single();
  if (error) throw error;
  return mapVehicle(data);
}

export async function getInspections(vehicleId) {
  let request = supabase.from('inspections').select('*, inspection_items(*)').order('created_at', { ascending: false });
  if (vehicleId) request = request.eq('vehicle_id', vehicleId);
  const { data, error } = await request;
  if (error) throw error;
  return (data || []).map(mapInspection);
}

export async function getMechanicDashboardData() {
  const [vehicles, inspections, services] = await Promise.all([getMyVehicles(), getInspections(), getServiceHistory()]);
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const today = new Date().toDateString();
  const todayCompleted = inspections.filter((row) => row.status === 'approved' && row.approved_at && new Date(row.approved_at).toDateString() === today).length;
  const drafts = inspections.filter((row) => row.status === 'draft');
  const criticalAlerts = inspections.flatMap((inspection) => inspection.components
    .filter((item) => item.condition === 'critical')
    .map((item) => ({ regNumber: vehicleById.get(inspection.vehicleId)?.regNumber || 'Vehicle', component: item.name, title: item.recommendation || item.issues.join(', ') || 'Critical inspection finding' })));
  const recentVehicles = [...vehicles].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6).map((vehicle) => ({
    ...vehicle,
    latestInspection: inspections.find((inspection) => inspection.vehicleId === vehicle.id) || null,
  }));
  const recentActivity = [
    ...inspections.map((row) => ({ id: row.id, description: `${row.status === 'approved' ? 'Approved inspection' : 'Draft inspection'} · ${vehicleById.get(row.vehicleId)?.regNumber || 'Vehicle'}`, createdAt: row.approved_at || row.created_at, actorName: '' })),
    ...services.map((row) => ({ id: row.id, description: `Service record · ${vehicleById.get(row.vehicleId)?.regNumber || 'Vehicle'}`, createdAt: row.date, actorName: '' })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8);
  return {
    todayCompleted,
    inProgressCount: drafts.length,
    criticalAlertsCount: criticalAlerts.length,
    criticalAlerts,
    pendingDrafts: drafts.map((row) => ({ id: row.id, type: 'INSPECTION', vehicleId: row.vehicleId, regNumber: vehicleById.get(row.vehicleId)?.regNumber || 'Vehicle', updatedAt: row.updated_at || row.created_at })),
    recentVehicles,
    recentActivity,
  };
}

export async function saveInspection({ inspectionId, jobId, vehicleId, mechanicId, odometerKm, summary, items, status = 'draft', damageAssessment }) {
  if (!vehicleId || !mechanicId) throw new Error('A vehicle and signed-in mechanic are required.');
  const normalizedItems = (items || []).map((item) => {
    const component = toComponentKey(item.component || item.name);
    if (!INSPECTION_COMPONENTS.includes(component)) throw new Error(`Unsupported inspection component: ${component}`);
    return {
      inspection_id: inspectionId,
      component,
      condition: item.condition || (Number(item.score) >= 75 ? 'good' : Number(item.score) >= 45 ? 'warning' : 'critical'),
      confidence: item.confidence || 'medium',
      issues: item.issues || [],
      recommendation: item.recommendation || null,
      readings: item.readings || {},
      image_path: item.image_path || item.imagePath || null,
    };
  });
  const missing = INSPECTION_COMPONENTS.filter((component) => !normalizedItems.some((item) => item.component === component));
  if (missing.length) throw new Error(`Inspection must include all eight components. Missing: ${missing.map((key) => COMPONENT_LABELS[key]).join(', ')}.`);

  const healthScore = Math.round(normalizedItems.reduce((sum, item) => sum + ({ good: 100, warning: 60, critical: 20, unclear: 0 }[item.condition] || 0), 0) / INSPECTION_COMPONENTS.length);
  const payload = {
    ...(inspectionId ? { id: inspectionId } : {}),
    ...(jobId ? { job_id: jobId } : {}),
    vehicle_id: vehicleId,
    mechanic_id: mechanicId,
    status,
    odometer_km: odometerKm == null || odometerKm === '' ? null : Number(odometerKm),
    health_score: healthScore,
    summary: summary || null,
    approved_at: status === 'approved' ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
  const { data: inspection, error } = await supabase.from('inspections').upsert(payload).select().single();
  if (error) throw new Error(formatSupabaseError(error));
  const rows = normalizedItems.map((item) => ({ ...item, inspection_id: inspection.id }));
  const { error: itemError } = await supabase.from('inspection_items').upsert(rows, { onConflict: 'inspection_id,component' });
  if (itemError) throw new Error(formatSupabaseError(itemError));
  return { ...inspection, inspection_items: rows, health_score: healthScore };
}

export async function getServiceHistory(vehicleId) {
  let request = supabase.from('service_records').select('*').order('service_date', { ascending: false });
  if (vehicleId) request = request.eq('vehicle_id', vehicleId);
  const { data, error } = await request;
  if (error) throw error;
  return (data || []).map(mapServiceRecord);
}

export async function addServiceRecord({ vehicleId, mechanicId, serviceDate, items, totalCost, billImagePath }) {
  if (!vehicleId || !mechanicId) throw new Error('A vehicle and signed-in mechanic are required.');
  const { data, error } = await supabase.from('service_records').insert({
    vehicle_id: vehicleId,
    mechanic_id: mechanicId,
    service_date: serviceDate || new Date().toISOString().slice(0, 10),
    items: items || [],
    total_cost: Number(totalCost) || 0,
    bill_image_path: billImagePath || null,
  }).select().single();
  if (error) throw error;
  return mapServiceRecord(data);
}

export async function getNotifications(vehicleId) {
  let request = supabase.from('notifications').select('*').order('created_at', { ascending: false });
  if (vehicleId) request = request.eq('vehicle_id', vehicleId);
  const { data, error } = await request;
  if (error) throw error;
  return data || [];
}

export async function fetchJobById(jobId) {
  if (!jobId) throw new Error('A job is required.');
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      *,
      vehicle:vehicles(id,registration_number,make,model,year,odometer_km,health_score)
    `)
    .eq('id', jobId)
    .maybeSingle();
  if (error) throw new Error(formatSupabaseError(error));
  return data;
}

export async function markNotificationRead(notificationId) {
  const { data, error } = await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId).select().single();
  if (error) throw error;
  return data;
}

export async function uploadInspectionPhoto({ uri, vehicleId, inspectionId, fileName, contentType = 'image/jpeg' }) {
  if (!uri || !vehicleId || !inspectionId) throw new Error('Vehicle, inspection and image are required for upload.');
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Could not read the selected photo.');
  const body = await response.arrayBuffer();
  const path = `${vehicleId}/${inspectionId}/${fileName || `${Date.now()}.jpg`}`;
  const { data, error } = await supabase.storage.from('inspection-photos').upload(path, body, { contentType, upsert: true });
  if (error) throw error;
  return data.path;
}

export async function ensureDraftInspection({ inspectionId, vehicleId }) {
  if (!vehicleId) throw new Error('A vehicle is required before saving this inspection.');
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user?.id) throw new Error('Sign in again before saving this inspection.');

  if (inspectionId) {
    const { data: existing, error: lookupError } = await supabase
      .from('inspections')
      .select('id, vehicle_id')
      .eq('id', inspectionId)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existing?.id) {
      if (existing.vehicle_id !== vehicleId) throw new Error('The inspection does not belong to the selected vehicle.');
      return existing.id;
    }
  }

  const { data: draft, error: insertError } = await supabase
    .from('inspections')
    .insert({
      vehicle_id: vehicleId,
      mechanic_id: authData.user.id,
      status: 'draft',
    })
    .select('id')
    .single();
  if (insertError) throw insertError;
  return draft.id;
}

export async function saveDamageAssessment({
  inspectionId,
  vehicleId,
  component,
  predicted_class,
  damage_confidence,
  final_class,
  mechanic_confirmed,
  image_path,
}) {
  const componentKey = toComponentKey(component);
  if (!DAMAGE_COMPONENTS.includes(componentKey)) {
    throw new Error(`Unsupported damage component: ${component || 'unknown'}`);
  }

  const finalClass = String(final_class || predicted_class || 'normal').trim();
  const condition = finalClass === 'normal'
    ? 'good'
    : ['scratch', 'dent'].includes(finalClass)
      ? 'warning'
      : 'critical';
  const confidenceValue = Number(damage_confidence);
  const confidence = Number.isFinite(confidenceValue)
    ? confidenceValue >= 0.75 ? 'high' : confidenceValue >= 0.45 ? 'medium' : 'low'
    : 'low';

  const resolvedInspectionId = await ensureDraftInspection({ inspectionId, vehicleId });
  const payload = {
    inspection_id: resolvedInspectionId,
    component: componentKey,
    condition,
    confidence,
    issues: finalClass === 'normal' ? [] : [finalClass],
    recommendation: finalClass === 'normal' ? null : `Review and repair ${finalClass.replace(/_/g, ' ')} damage.`,
    image_path: image_path || null,
    predicted_class: String(predicted_class || finalClass),
    damage_confidence: Number.isFinite(confidenceValue) ? confidenceValue : null,
    mechanic_confirmed: mechanic_confirmed === true,
    final_class: finalClass,
  };

  const { data, error } = await supabase
    .from('inspection_items')
    .upsert(payload, { onConflict: 'inspection_id,component' })
    .select()
    .single();
  if (error) throw error;
  return { ...data, inspection_id: resolvedInspectionId };
}

export async function lookupCustomerByEmail(email) {
  const { data, error } = await supabase.rpc('lookup_customer_by_email', { p_email: email.trim().toLowerCase() });
  if (error) throw error;
  return data?.[0] || null;
}

// Customer-facing projections are derived only from RLS-visible rows.
export async function getOwnerVehicleSnapshot(vehicleId) {
  const [vehicle, inspections, services, notifications] = await Promise.all([
    getVehicleById(vehicleId), getInspections(vehicleId), getServiceHistory(vehicleId), getNotifications(vehicleId),
  ]);
  if (!vehicle) return null;
  const approved = inspections.filter((row) => row.status === 'approved');
  const latestInspection = approved[0] || null;
  const alerts = notifications.map((row) => ({ ...row, id: row.id, isNotification: true, read: row.is_read, date: row.created_at }))
    .concat((latestInspection?.alerts || []).map((item) => ({
      id: item.id, isNotification: false, read: false, title: `${item.name} needs attention`, message: item.recommendation || item.issues.join(', '),
      date: latestInspection.date, condition: item.condition, component: item.name,
    })));
  const history = [
    ...approved.map((row) => ({ ...row, id: row.id, type: 'INSPECTION', date: row.date, status: row.status })),
    ...services.map((row) => ({ ...row, id: row.id, type: 'SERVICE', date: row.date, status: 'FINALIZED' })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));
  const tips = (latestInspection?.components || []).filter((item) => item.recommendation || item.issues.length)
    .map((item) => ({ id: item.id, component: item.name, title: item.recommendation || `${item.name} attention`, description: item.issues.join(', '), priority: item.condition.toUpperCase(), completed: false }));
  const componentsAnalysis = INSPECTION_COMPONENTS.map((component) => {
    const item = latestInspection?.components.find((candidate) => candidate.component === component);
    const readings = item?.readings && Object.keys(item.readings).length > 0 ? item.readings : null;
    return {
      name: COMPONENT_LABELS[component],
      inspected: Boolean(item?.inspected),
      score: item?.score ?? null,
      status: item?.condition?.toUpperCase() || 'NOT_INSPECTED',
      readings,
      explanation: item?.recommendation || item?.issues.join(', ') || (item ? 'Condition recorded in the inspection.' : 'This component was not tested during the inspection.'),
      lastInspectedDate: latestInspection?.date || null,
    };
  });
  const score = latestInspection?.overallHealth;
  const healthState = score == null ? 'UNKNOWN' : score >= 80 ? 'HEALTHY' : score >= 60 ? 'NEEDS_ATTENTION' : 'POOR';
  const healthLabel = score == null ? 'Not inspected' : score >= 80 ? 'Healthy Condition' : score >= 60 ? 'Needs Attention' : 'Poor Condition';
  return {
    vehicle, inspections: approved, latestInspection, latestService: services[0] || null, services,
    alerts, history, tips, componentsAnalysis, healthState, healthLabel,
    healthSub: latestInspection ? `${latestInspection.components.length} of 8 inspection components recorded.` : 'No approved inspection is available yet.',
    criticalAlerts: alerts.filter((alert) => alert.condition === 'critical'),
    recommendations: tips,
    maintenanceDue: null,
    totalInspectionsCount: approved.length,
    totalServicesCount: services.length,
  };
}

export async function updateProfileName(fullName) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const { data, error } = await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', authData.user.id).select('id,full_name,email,role').single();
  if (error) throw error;
  return data;
}

// --- Worker & Car Job Lifecycle Helpers ---

export async function createJob({ vehicleId, customerId, workerId }) {
  const { data, error } = await supabase
    .from('jobs')
    .insert({
      vehicle_id: vehicleId,
      customer_id: customerId,
      worker_id: workerId,
      status: 'registered',
    })
    .select('*')
    .single();
  if (error) throw new Error(formatSupabaseError(error));
  return data;
}

export async function assignJobMechanic({ jobId, mechanicId }) {
  const { data, error } = await supabase
    .from('jobs')
    .update({ mechanic_id: mechanicId, status: 'assigned' })
    .eq('id', jobId)
    .select('*')
    .single();
  if (error) throw new Error(formatSupabaseError(error));
  return data;
}

export async function startJob(jobId) {
  const { data, error } = await supabase
    .from('jobs')
    .update({ status: 'in_progress' })
    .eq('id', jobId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function completeJobAndNotify({ jobId, vehicleId, customerId, healthScore, inspectionId }) {
  const { data: job, error: jobErr } = await supabase
    .from('jobs')
    .update({ status: 'ready' })
    .eq('id', jobId)
    .select('*')
    .single();
  if (jobErr) throw jobErr;

  if (typeof healthScore === 'number') {
    const { error: vehErr } = await supabase
      .from('vehicles')
      .update({ health_score: healthScore, updated_at: new Date().toISOString() })
      .eq('id', vehicleId);
    if (vehErr) throw vehErr;
  }

  if (customerId) {
    const { error: notifErr } = await supabase
      .from('notifications')
      .insert({
        user_id: customerId,
        vehicle_id: vehicleId,
        inspection_id: inspectionId || null,
        title: 'Vehicle Ready for Pickup',
        message: `Your vehicle service and inspection are complete${typeof healthScore === 'number' ? ` (Health Score: ${healthScore}/100)` : ''}.`,
      });
    if (notifErr) throw notifErr;
  }

  return job;
}

export async function markJobDelivered(jobId) {
  const { data, error } = await supabase
    .from('jobs')
    .update({ status: 'delivered' })
    .eq('id', jobId)
    .select('*')
    .single();
  if (error) throw new Error(formatSupabaseError(error));
  return data;
}

export async function fetchJobsForCurrentUser(workerId) {
  if (!workerId) throw new Error('A signed-in worker is required.');
  const { data, error } = await supabase
    .from('jobs')
    .select('*, vehicle:vehicles(id,registration_number,make,model,health_score)')
    .eq('worker_id', workerId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(formatSupabaseError(error));
  return data || [];
}

export function formatSupabaseError(error) {
  if (!error) return 'Unknown Supabase error.';
  const message = error.message || 'Supabase request failed.';
  const code = error.code ? `code: ${error.code}` : null;
  const details = error.details ? `details: ${error.details}` : null;
  const hint = error.hint ? `hint: ${error.hint}` : null;
  const status = error.status ? `status: ${error.status}` : null;
  return [message, code, details, hint, status].filter(Boolean).join(' | ');
}

export async function fetchActiveMechanics() {
  const { data, error } = await supabase.rpc('list_active_mechanics');
  if (error) throw new Error(formatSupabaseError(error));
  return data || [];
}

export async function fetchMechanicJobs(mechanicId) {
  if (!mechanicId) throw new Error('A signed-in mechanic is required.');
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      *,
      vehicle:vehicles(id,registration_number,make,model,year,odometer_km,health_score)
    `)
    .eq('mechanic_id', mechanicId)
    .neq('status', 'delivered')
    .order('assigned_at', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error(formatSupabaseError(error));
  return data || [];
}

export async function ensureJobInspection({ jobId, vehicleId, mechanicId }) {
  if (!jobId || !vehicleId || !mechanicId) {
    throw new Error('Job, vehicle and mechanic are required.');
  }

  const { data: existing, error: lookupError } = await supabase
    .from('inspections')
    .select('id,job_id,status')
    .eq('job_id', jobId)
    .eq('mechanic_id', mechanicId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lookupError) throw new Error(formatSupabaseError(lookupError));
  if (existing?.id) return existing;

  const { data: created, error: createError } = await supabase
    .from('inspections')
    .insert({
      job_id: jobId,
      vehicle_id: vehicleId,
      mechanic_id: mechanicId,
      status: 'draft',
    })
    .select('id,job_id,status')
    .single();
  if (createError) throw new Error(formatSupabaseError(createError));
  return created;
}

export async function fetchCustomerTotalSpend(customerId) {
  const { data, error } = await supabase.rpc('get_customer_total_spend', {
    p_customer_id: customerId,
  });
  if (error) throw error;
  return Number(data) || 0;
}
