import React, { useEffect, useState } from 'react';
import { Sliders } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const RulesConfig = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadRules = async () => {
      setLoading(true);
      setError('');
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !sessionData?.session?.access_token) throw new Error('Your session has expired.');
        const response = await fetch(`${API_BASE}/api/super-admin/scoring-rules`, {
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok || !json.success) throw new Error(json.message || 'Failed to load scoring rules.');
        setRules(json.rules || []);
      } catch (err) {
        setError(err.message || 'Failed to load scoring rules.');
      } finally {
        setLoading(false);
      }
    };
    loadRules();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sliders className="w-5 h-5 text-amber-500 dark:text-amber-400" />
          Scoring Rules
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Deterministic vehicle health scoring configuration.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-sm dark:shadow-none">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">Loading scoring rules...</div>
        ) : rules.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">No scoring rules configured.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Rule</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                {rules.map((rule) => (
                  <tr key={rule.id}>
                    <td className="px-4 py-3 font-mono text-slate-900 dark:text-slate-100">{rule.rule_key}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{rule.rule_value}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rule.description || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={rule.is_active
                        ? 'rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}>
                        {rule.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default RulesConfig;
