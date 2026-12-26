import { supabase } from '../lib/supabase.js';

export async function authenticate(req, res, next) {
  try {
    if (!supabase) {
      throw new Error('Backend Supabase credentials are not configured.');
    }
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authorization is required.' });
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      return res.status(401).json({ success: false, message: 'Invalid or expired session.' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id,role,full_name,email,is_active')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error('[authenticate] Profile lookup failed:', profileError);
      return res.status(500).json({ success: false, message: profileError.message || 'Could not load profile.' });
    }

    if (!profile) {
      return res.status(403).json({ success: false, message: 'Profile is unavailable.' });
    }

    if (profile.is_active === false) {
      return res.status(403).json({ success: false, message: 'Your account has been disabled.' });
    }

    req.user = profile;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: error.message });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions.' });
    }
    next();
  };
}
