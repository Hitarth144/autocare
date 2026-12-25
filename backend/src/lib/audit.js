import { supabase } from './supabase.js';

export async function recordAuditLog({
  actor,
  action,
  entityType = null,
  entityId = null,
  description = null,
  metadata = {},
}) {
  if (!supabase) return;

  await supabase.from('audit_logs').insert({
    actor_id: actor?.id || null,
    actor_name: actor?.full_name || actor?.name || actor?.email || null,
    actor_role: actor?.role || null,
    action,
    entity_type: entityType,
    entity_id: entityId,
    description,
    metadata,
  });
}
