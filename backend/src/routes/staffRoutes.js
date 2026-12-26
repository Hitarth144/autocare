import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('admin', 'super_admin'));

async function writeAuditLog(actor, action, target, description) {
  try {
    const { error } = await supabase.from('audit_logs').insert({
      actor_id: actor?.id || null,
      actor_name: actor?.full_name || actor?.email || 'Admin',
      actor_role: actor?.role || 'admin',
      action,
      entity_type: 'profile',
      entity_id: target?.id || null,
      description,
      metadata: { target_email: target?.email || null, target_role: target?.role || null },
    });
    if (error) console.warn('[staff] Failed to write audit log:', error.message);
  } catch (err) {
    console.warn('[staff] Audit log error:', err.message);
  }
}

/** GET /api/staff — list workers and mechanics */
router.get('/', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, is_active, created_at')
      .in('role', ['worker', 'mechanic'])
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json({ success: true, staff: data || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/** POST /api/staff — create a worker or mechanic account using service_role */
router.post('/', async (req, res) => {
  try {
    const { email, password, full_name, role } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(full_name || '').trim();
    const cleanRole = String(role || '').trim().toLowerCase();

    if (!['worker', 'mechanic'].includes(cleanRole)) {
      return res.status(400).json({ success: false, message: 'Role must be worker or mechanic.' });
    }
    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ success: false, message: 'Full name, email, and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: cleanEmail,
      password: String(password),
      email_confirm: true,
      user_metadata: { full_name: cleanName },
    });

    if (createErr || !created?.user) {
      return res.status(400).json({ success: false, message: createErr?.message || 'Could not create staff user.' });
    }

    // handle_new_user() forces role='customer', so update public.profiles.role explicitly
    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .update({
        full_name: cleanName,
        role: cleanRole,
        is_active: true,
      })
      .eq('id', created.user.id)
      .select('id, full_name, email, role, is_active, created_at')
      .single();

    if (profErr || !profile) {
      // Roll back Auth user if profile update fails
      await supabase.auth.admin.deleteUser(created.user.id).catch((delErr) => {
        console.error('[POST /api/staff] Failed to rollback auth user:', delErr.message);
      });
      return res.status(500).json({
        success: false,
        message: profErr?.message || 'Failed to assign staff role in profiles.',
      });
    }

    await writeAuditLog(
      req.user,
      cleanRole === 'worker' ? 'WORKER_CREATED' : 'MECHANIC_CREATED',
      profile,
      `Created ${cleanRole} account ${profile.email}`,
    );

    return res.status(201).json({ success: true, staff: profile });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/** PATCH /api/staff/:id/status — activate or deactivate a worker/mechanic (never admin/super_admin) */
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body || {};

    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ success: false, message: 'is_active boolean is required.' });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('profiles')
      .select('id, role, email, is_active')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) {
      return res.status(500).json({ success: false, message: fetchErr.message });
    }
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Staff profile not found.' });
    }
    if (!['worker', 'mechanic'].includes(existing.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: cannot modify admin or non-staff accounts from this endpoint.',
      });
    }

    const { data: updated, error: updateErr } = await supabase
      .from('profiles')
      .update({ is_active })
      .eq('id', id)
      .in('role', ['worker', 'mechanic'])
      .select('id, full_name, email, role, is_active, created_at')
      .single();

    if (updateErr) {
      return res.status(500).json({ success: false, message: updateErr.message });
    }

    await supabase.auth.admin
      .updateUserById(id, { ban_duration: is_active ? 'none' : '876000h' })
      .catch((banErr) => console.warn('[PATCH /api/staff/:id/status] Auth ban sync:', banErr.message));

    await writeAuditLog(
      req.user,
      is_active ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
      updated,
      `${is_active ? 'Activated' : 'Deactivated'} ${updated.role} account ${updated.email}`,
    );

    return res.json({ success: true, staff: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
