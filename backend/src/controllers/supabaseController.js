import { supabase } from '../lib/supabase.js';

const ok = (res, data, extra = {}) => res.json({ success: true, ...extra, data });
const fail = (res, error, status = 400) =>
  res.status(status).json({ success: false, message: error.message || 'Request failed.' });

async function assertOwnerVehicle(userId, vehicleId) {
  const { data, error } = await supabase
    .from('vehicles')
    .select('id')
    .eq('id', vehicleId)
    .eq('owner_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    const denied = new Error('You cannot access this vehicle.');
    denied.code = 'FORBIDDEN';
    throw denied;
  }
}

export async function searchVehicles(req, res) {
  try {
    let query = supabase
      .from('vehicles')
      .select('*, owner:profiles!vehicles_owner_id_fkey(full_name,email,phone)')
      .order('created_at', { ascending: false });
    if (req.query.includeArchived !== 'true') query = query.eq('is_archived', false);
    const { data, error } = await query;
    if (error) throw error;
    const normalized = String(req.query.query || '').trim().toLowerCase();
    const rows = (data || []).filter((row) => !normalized || [
      row.registration_number,
      row.make,
      row.model,
      row.owner?.full_name,
      row.owner?.phone,
    ].some((value) => String(value || '').toLowerCase().includes(normalized)));
    ok(res, rows, { count: rows.length });
  } catch (error) {
    fail(res, error, error.code === 'FORBIDDEN' ? 403 : 500);
  }
}

export async function getVehicleById(req, res) {
  try {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*, owner:profiles!vehicles_owner_id_fkey(full_name,email,phone)')
      .eq('id', req.params.id)
      .single();
    if (error) throw error;
    return ok(res, data);
  } catch (error) {
    fail(res, error, error.code === 'PGRST116' ? 404 : 500);
  }
}

export async function createVehicle(req, res) {
  try {
    const body = req.body;
    const { data, error } = await supabase
      .from('vehicles')
      .insert({
        owner_id: body.ownerId,
        registration_number: body.regNumber?.trim().toUpperCase(),
        make: body.manufacturer,
        model: body.model,
        year: body.year ? Number(body.year) : null,
        odometer_km: Number(body.odometerKm || 0),
        created_by: req.user.id,
      })
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (error) {
    fail(res, error);
  }
}

export async function updateVehicle(req, res) {
  try {
    const body = req.body;
    const { data, error } = await supabase
      .from('vehicles')
      .update({
        ...(body.odometerKm != null ? { odometer_km: Number(body.odometerKm) } : {}),
        ...(body.variant != null ? { variant: body.variant } : {}),
        ...(body.fuelType != null ? { fuel_type: body.fuelType } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) throw error;
    return ok(res, data);
  } catch (error) {
    fail(res, error);
  }
}

export async function archiveVehicle(req, res) {
  try {
    const { error } = await supabase
      .from('vehicles')
      .update({
        is_archived: true,
        archive_reason: req.body.reason || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id);
    if (error) throw error;
    ok(res, { id: req.params.id });
  } catch (error) {
    fail(res, error);
  }
}

export async function getInspections(req, res) {
  try {
    let query = supabase
      .from('inspections')
      .select('*, inspection_items(*), vehicle:vehicles(registration_number,make,model), mechanic:profiles!inspections_mechanic_id_fkey(full_name,email)')
      .order('created_at', { ascending: false });
    if (req.query.vehicleId) query = query.eq('vehicle_id', req.query.vehicleId);
    if (req.query.mechanicId) query = query.eq('mechanic_id', req.query.mechanicId);
    const { data, error } = await query;
    if (error) throw error;
    ok(res, data || [], { count: data?.length || 0 });
  } catch (error) {
    fail(res, error, error.code === 'FORBIDDEN' ? 403 : 500);
  }
}

export async function getInspectionById(req, res) {
  try {
    const { data, error } = await supabase
      .from('inspections')
      .select('*, inspection_items(*), vehicle:vehicles(registration_number,make,model), mechanic:profiles!inspections_mechanic_id_fkey(full_name,email)')
      .eq('id', req.params.id)
      .single();
    if (error) throw error;
    ok(res, data);
  } catch (error) {
    fail(res, error, 500);
  }
}

export async function saveDraft(req, res) {
  try {
    const body = req.body;
    const { data, error } = await supabase
      .from('inspections')
      .upsert({
        id: body.id,
        vehicle_id: body.vehicleId,
        mechanic_id: req.user.id,
        status: 'draft',
        odometer_km: body.odometerKm,
        summary: body.notes,
        damage_assessment: body.damageAssessment || {},
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw error;
    if (body.items?.length) {
      const rows = body.items.map((item) => ({
        inspection_id: data.id,
        component: item.component,
        condition: item.condition || 'unclear',
        confidence: item.confidence || 'low',
        score: item.score ?? null,
        issues: item.issues || [],
        recommendation: item.recommendation || null,
        readings: item.readings || {},
        ai_result: item.aiResult || {},
        image_path: item.imagePath || null,
      }));
      const { error: itemError } = await supabase
        .from('inspection_items')
        .upsert(rows, { onConflict: 'inspection_id,component' });
      if (itemError) throw itemError;
    }
    return ok(res, data);
  } catch (error) {
    fail(res, error);
  }
}

export async function submitInspection(req, res) {
  try {
    const body = req.body;
    const draft = await saveDraft({ body, user: req.user }, {
      json: (data) => data,
      status: () => ({ json: (value) => value }),
    });
    const inspectionId = draft?.data?.id || body.id;
    const { data, error } = await supabase
      .from('inspections')
      .update({
        status: 'approved',
        health_score: body.healthScore,
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', inspectionId)
      .select()
      .single();
    if (error) throw error;
    ok(res, data);
  } catch (error) {
    fail(res, error);
  }
}

export async function amendInspection(req, res) {
  return submitInspection(req, res);
}

export async function voidInspection(req, res) {
  try {
    const { error } = await supabase
      .from('inspections')
      .update({
        status: 'VOIDED',
        void_reason: req.body.reason,
        voided_at: new Date().toISOString(),
      })
      .eq('id', req.params.id);
    if (error) throw error;
    ok(res, { id: req.params.id });
  } catch (error) {
    fail(res, error);
  }
}

export async function getServices(req, res) {
  try {
    let query = supabase
      .from('service_records')
      .select('*, vehicle:vehicles(registration_number,make,model), mechanic:profiles!service_records_mechanic_id_fkey(full_name,email)')
      .order('service_date', { ascending: false });
    if (req.query.vehicleId) query = query.eq('vehicle_id', req.query.vehicleId);
    const { data, error } = await query;
    if (error) throw error;
    ok(res, data || [], { count: data?.length || 0 });
  } catch (error) {
    fail(res, error, 500);
  }
}

export async function getServiceById(req, res) {
  try {
    const { data, error } = await supabase
      .from('service_records')
      .select('*, vehicle:vehicles(registration_number,make,model), mechanic:profiles!service_records_mechanic_id_fkey(full_name,email)')
      .eq('id', req.params.id)
      .single();
    if (error) throw error;
    ok(res, data);
  } catch (error) {
    fail(res, error, 500);
  }
}

export async function createService(req, res) {
  try {
    const body = req.body;
    const { data, error } = await supabase
      .from('service_records')
      .insert({
        vehicle_id: body.vehicleId,
        mechanic_id: req.user.id,
        service_date: body.serviceDate,
        odometer_km: body.odometerKm,
        service_type: body.serviceType,
        component: body.component,
        description: body.workPerformed,
        items: body.parts || [],
        labour_cost: body.labourCost || 0,
        parts_cost: body.partsCost || 0,
        total_cost: body.totalCost || 0,
        next_service_due_date: body.nextServiceDueDate || null,
        next_service_due_odometer_km: body.nextServiceDueOdometerKm || null,
        remarks: body.remarks,
        status: body.status || 'FINALIZED',
      })
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (error) {
    fail(res, error);
  }
}

export async function updateServiceDraft(req, res) {
  return createService(req, res);
}

export async function correctService(req, res) {
  return createService(req, res);
}

export async function voidService(req, res) {
  try {
    const { error } = await supabase
      .from('service_records')
      .update({
        status: 'VOIDED',
        void_reason: req.body.reason,
        voided_at: new Date().toISOString(),
      })
      .eq('id', req.params.id);
    if (error) throw error;
    ok(res, { id: req.params.id });
  } catch (error) {
    fail(res, error);
  }
}

export async function getDashboardStats(req, res) {
  try {
    const [vehicles, inspections, services] = await Promise.all([
      supabase.from('vehicles').select('id', { count: 'exact', head: true }),
      supabase.from('inspections').select('id,status', { count: 'exact' }),
      supabase.from('service_records').select('id', { count: 'exact', head: true }),
    ]);
    if (vehicles.error) throw vehicles.error;
    if (inspections.error) throw inspections.error;
    if (services.error) throw services.error;
    ok(res, {
      totalVehicles: vehicles.count || 0,
      totalInspections: inspections.count || 0,
      completedInspections: (inspections.data || []).filter((row) => row.status === 'approved').length,
      totalServices: services.count || 0,
    });
  } catch (error) {
    fail(res, error, 500);
  }
}

export async function getOwnerVehicles(req, res) {
  try {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('owner_id', req.user.id)
      .eq('is_archived', false);
    if (error) throw error;
    ok(res, data || [], { count: data?.length || 0 });
  } catch (error) {
    fail(res, error, 500);
  }
}

export async function getOwnerVehicleDashboard(req, res) {
  try {
    const { data: vehicle, error: vehicleError } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', req.params.id)
      .eq('owner_id', req.user.id)
      .single();
    if (vehicleError) throw vehicleError;
    const { data: inspections, error: inspectionsError } = await supabase
      .from('inspections')
      .select('*, inspection_items(*)')
      .eq('vehicle_id', req.params.id)
      .eq('status', 'approved')
      .order('approved_at', { ascending: false });
    if (inspectionsError) throw inspectionsError;
    ok(res, { vehicle, latestInspection: inspections?.[0] || null });
  } catch (error) {
    fail(res, error, error.code === 'PGRST116' ? 403 : 500);
  }
}

export async function getOwnerVehicleTrends(req, res) {
  try {
    await assertOwnerVehicle(req.user.id, req.params.id);
    const { data, error } = await supabase
      .from('inspections')
      .select('*, inspection_items(*)')
      .eq('vehicle_id', req.params.id)
      .eq('status', 'approved')
      .order('approved_at', { ascending: true });
    if (error) throw error;
    ok(res, data || [], { totalPoints: data?.length || 0 });
  } catch (error) {
    fail(res, error, error.code === 'FORBIDDEN' ? 403 : 500);
  }
}

export async function getOwnerVehicleHistory(req, res) {
  try {
    await assertOwnerVehicle(req.user.id, req.params.id);
    const [inspections, services] = await Promise.all([
      supabase.from('inspections').select('*').eq('vehicle_id', req.params.id).eq('status', 'approved'),
      supabase.from('service_records').select('*').eq('vehicle_id', req.params.id).eq('status', 'FINALIZED'),
    ]);
    if (inspections.error) throw inspections.error;
    if (services.error) throw services.error;
    ok(res, [...(inspections.data || []), ...(services.data || [])]);
  } catch (error) {
    fail(res, error, error.code === 'FORBIDDEN' ? 403 : 500);
  }
}

export async function getOwnerVehicleAlerts(req, res) {
  try {
    await assertOwnerVehicle(req.user.id, req.params.id);
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('vehicle_id', req.params.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    ok(res, data || []);
  } catch (error) {
    fail(res, error, error.code === 'FORBIDDEN' ? 403 : 500);
  }
}

export async function updateOwnerProfile(req, res) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: req.body.name,
        phone: req.body.phone,
        address: req.body.address,
      })
      .eq('id', req.user.id)
      .select()
      .single();
    if (error) throw error;
    ok(res, data);
  } catch (error) {
    fail(res, error);
  }
}

export async function getAuditLogs(req, res) {
  try {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(Number(req.query.limit || 50));
    if (error) throw error;
    ok(res, data || [], { total: data?.length || 0 });
  } catch (error) {
    fail(res, error, 500);
  }
}
