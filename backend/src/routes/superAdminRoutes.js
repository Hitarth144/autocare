import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { recordAuditLog } from '../lib/audit.js';

const router = Router();
router.use(authenticate, requireRole('super_admin'));

/** GET /api/super-admin/admins — list all admin profiles */
router.get('/admins', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, is_active, created_at')
      .eq('role', 'admin')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json({ success: true, admins: data || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/audit-logs', async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 500);
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return res.json({ success: true, auditLogs: data || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/scoring-rules', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('scoring_rules')
      .select('*')
      .order('rule_key', { ascending: true });
    if (error) throw error;
    return res.json({ success: true, rules: data || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/scoring-rules/:id', async (req, res) => {
  try {
    const allowed = ['rule_value', 'metadata', 'description', 'is_active'];
    const updates = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) updates[key] = req.body[key];
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No supported scoring rule fields were provided.' });
    }
    if (Object.prototype.hasOwnProperty.call(updates, 'rule_value') &&
        (typeof updates.rule_value !== 'number' || !Number.isFinite(updates.rule_value))) {
      return res.status(400).json({ success: false, message: 'rule_value must be a finite number.' });
    }

    const { data, error } = await supabase
      .from('scoring_rules')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) throw error;
    await recordAuditLog({
      actor: req.user,
      action: 'SCORING_RULE_UPDATED',
      entityType: 'SCORING_RULE',
      entityId: data.id,
      description: `Updated scoring rule ${data.rule_key}.`,
      metadata: updates,
    });
    return res.json({ success: true, rule: data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/** POST /api/super-admin/admins — create an admin using service_role */
router.post('/admins', async (req, res) => {
  try {
    const { email, password, full_name } = req.body;
    if (!supabase) {
      return res.status(500).json({ success: false, message: 'Backend Supabase credentials are not configured.' });
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'A valid email and password of at least 6 characters are required.',
      });
    }

    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: full_name ? String(full_name).trim() : null },
      app_metadata: { role: 'admin', provisioned_by_super_admin: true },
    });

    if (createErr || !created?.user) {
      return res.status(400).json({ success: false, message: createErr?.message || 'Could not create admin user.' });
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .upsert({
        id: created.user.id,
        email: created.user.email,
        full_name: full_name ? String(full_name).trim() : null,
        role: 'admin',
        is_active: true,
      }, { onConflict: 'id' })
      .select('id, full_name, email, role, is_active, created_at')
      .single();

    if (profErr) {
      await supabase.auth.admin.deleteUser(created.user.id);
      throw profErr;
    }

    if (!profile || profile.role !== 'admin') {
      await supabase.auth.admin.deleteUser(created.user.id);
      throw new Error('The admin profile was not assigned the admin role.');
    }

    const { error: updateAuthErr } = await supabase.auth.admin.updateUserById(created.user.id, {
      app_metadata: {
        role: 'admin',
        provisioned_by_super_admin: true,
      },
      user_metadata: {
        full_name: full_name ? String(full_name).trim() : null,
        role: 'admin',
      },
    });

    if (updateAuthErr) {
      await supabase.auth.admin.deleteUser(created.user.id);
      throw updateAuthErr;
    }

    await recordAuditLog({
      actor: req.user,
      action: 'ADMIN_CREATED',
      entityType: 'ADMIN',
      entityId: profile.id,
      description: `Created admin account ${profile.email}.`,
    });

    return res.status(201).json({ success: true, admin: profile });
  } catch (err) {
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

    if (error) throw error;
    await recordAuditLog({
      actor: req.user,
      action: 'ADMIN_DISABLED',
      entityType: 'ADMIN',
      entityId: id,
      description: `Disabled admin account ${data.email}.`,
    });
    return res.json({ success: true, admin: data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
