import { supabase } from '../lib/supabase';

/** Admin: fetch all registered vehicles with owner profile info */
export async function fetchAllVehicles() {
  const { data, error } = await supabase
    .from('vehicles')
    .select('*, owner:profiles!vehicles_owner_id_fkey(id, full_name, email)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: fetch profiles by role ('customer' | 'mechanic' | 'admin') */
export async function fetchProfilesByRole(role) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, created_at, updated_at')
    .eq('role', role)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: fetch all inspections with vehicle & item details */
export async function fetchAllInspections() {
  const { data, error } = await supabase
    .from('inspections')
    .select('*, vehicle:vehicles(id, registration_number, make, model), inspection_items(*)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: fetch all service records */
export async function fetchAllServiceRecords() {
  const { data, error } = await supabase
    .from('service_records')
    .select('*, vehicle:vehicles(id, registration_number, make, model)')
    .order('service_date', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: fetch critical inspection items as safety alerts */
export async function fetchCriticalAlerts() {
  const { data, error } = await supabase
    .from('inspection_items')
    .select('*, inspection:inspections(id, status, approved_at, vehicle:vehicles(id, registration_number, make, model))')
    .eq('condition', 'critical')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: fetch recommendations derived from inspection_items.recommendation */
export async function fetchItemRecommendations() {
  const { data, error } = await supabase
    .from('inspection_items')
    .select('id, component, condition, recommendation, created_at, inspection:inspections(id, vehicle:vehicles(id, registration_number, make, model))')
    .not('recommendation', 'is', null)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: fetch all car jobs with vehicle, customer, worker, and mechanic details */
export async function fetchAllJobs() {
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      *,
      vehicle:vehicles(id, registration_number, make, model, health_score),
      customer:profiles!jobs_customer_id_fkey(id, full_name, email),
      worker:profiles!jobs_worker_id_fkey(id, full_name, email),
      mechanic:profiles!jobs_mechanic_id_fkey(id, full_name, email)
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Admin: create a worker or mechanic account via the backend service_role endpoint */
export async function createStaffAccount({ apiBaseUrl, full_name, email, password, role }) {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !sessionData?.session?.access_token) {
    throw new Error('Your session has expired. Please log in again.');
  }

  const base = (apiBaseUrl || import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/staff`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionData.session.access_token}`,
    },
    body: JSON.stringify({ full_name, email, password, role }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || `Failed to create ${role} account (HTTP ${res.status}).`);
  }
  return json.staff;
}

/** Admin: fetch workers and mechanics from backend /api/staff */
export async function fetchStaffAccounts(apiBaseUrl) {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !sessionData?.session?.access_token) {
    throw new Error('Your session has expired. Please log in again.');
  }

  const base = (apiBaseUrl || import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/staff`, {
    headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || `Failed to load staff accounts (HTTP ${res.status}).`);
  }
  return json.staff || [];
}

/** Admin: activate or deactivate a worker/mechanic via backend /api/staff/:id/status */
export async function toggleStaffStatus({ apiBaseUrl, id, is_active }) {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !sessionData?.session?.access_token) {
    throw new Error('Your session has expired. Please log in again.');
  }

  const base = (apiBaseUrl || import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/staff/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionData.session.access_token}`,
    },
    body: JSON.stringify({ is_active }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || `Failed to update staff status (HTTP ${res.status}).`);
  }
  return json.staff;
}
