import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('super_admin'));

async function writeAuditLog(actor, action, target, description) {
  try {
    const { error } = await supabase.from('audit_logs').insert({
      actor_id: actor?.id || null,
      actor_name: actor?.full_name || actor?.email || 'Super Admin',
      actor_role: actor?.role || 'super_admin',
      action,
      entity_type: 'profile',
      entity_id: target?.id || null,
      description,
      metadata: { target_email: target?.email || null, target_role: target?.role || 'admin' },
    });
    if (error) {
      console.warn('[super-admin] Failed to write audit log:', error.message);
    }
  } catch (err) {
    console.warn('[super-admin] Audit log error:', err.message);
  }
}

/** GET /api/super-admin/admins — list all admin profiles */
router.get('/admins', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, is_active, created_at')
      .eq('role', 'admin')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[GET /api/super-admin/admins] Supabase error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.json({ success: true, admins: data || [] });
  } catch (err) {
    console.error('[GET /api/super-admin/admins] Unexpected error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/** POST /api/super-admin/admins — create an admin using service_role */
router.post('/admins', async (req, res) => {
  try {
    const { email, password, full_name } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(full_name || '').trim();

    if (!cleanEmail || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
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
      user_metadata: { full_name: cleanName || null },
    });

    if (createErr || !created?.user) {
      console.error('[POST /api/super-admin/admins] createUser error:', createErr);
      return res.status(400).json({
        success: false,
        message: createErr?.message || 'Could not create admin user.',
      });
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .upsert({
        id: created.user.id,
        email: created.user.email,
        full_name: cleanName || null,
        role: 'admin',
        is_active: true,
      })
      .select('id, full_name, email, role, is_active, created_at')
      .single();

    if (profErr) {
      console.error('[POST /api/super-admin/admins] profile upsert error:', profErr);
      return res.status(500).json({ success: false, message: profErr.message });
    }

    await writeAuditLog(
      req.user,
      'ADMIN_CREATED',
      profile,
      `Created admin account ${profile.email}`,
    );

    return res.status(201).json({ success: true, admin: profile });
  } catch (err) {
    console.error('[POST /api/super-admin/admins] Unexpected error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/** PATCH /api/super-admin/admins/:id/disable — disable an admin */
router.patch('/admins/:id/disable', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_active: false })
      .eq('id', id)
      .eq('role', 'admin')
      .select('id, full_name, email, role, is_active')
      .single();

    if (error) {
      console.error('[PATCH /api/super-admin/admins/:id/disable] error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }

    // Block sign-in at Auth level as well
    await supabase.auth.admin.updateUserById(id, { ban_duration: '876000h' }).catch((banErr) => {
      console.warn('[PATCH disable] Auth ban warning:', banErr.message);
    });

    await writeAuditLog(
      req.user,
      'ADMIN_DISABLED',
      data,
      `Disabled admin account ${data.email}`,
    );

    return res.json({ success: true, admin: data });
  } catch (err) {
    console.error('[PATCH /api/super-admin/admins/:id/disable] Unexpected error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/** PATCH /api/super-admin/admins/:id/enable — re-enable a disabled admin */
router.patch('/admins/:id/enable', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_active: true })
      .eq('id', id)
      .eq('role', 'admin')
      .select('id, full_name, email, role, is_active')
      .single();

    if (error) {
      console.error('[PATCH /api/super-admin/admins/:id/enable] error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }

    await supabase.auth.admin.updateUserById(id, { ban_duration: 'none' }).catch((unbanErr) => {
      console.warn('[PATCH enable] Auth unban warning:', unbanErr.message);
    });

    await writeAuditLog(
      req.user,
      'ADMIN_ENABLED',
      data,
      `Re-enabled admin account ${data.email}`,
    );

    return res.json({ success: true, admin: data });
  } catch (err) {
    console.error('[PATCH /api/super-admin/admins/:id/enable] Unexpected error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
