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
