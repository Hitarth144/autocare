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
