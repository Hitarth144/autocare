import React, { useEffect, useState } from 'react';
import { fetchCriticalAlerts } from '../services/supabaseData';
import { AlertTriangle, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';

const SafetyAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAlerts = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchCriticalAlerts();
      setAlerts(data);
    } catch (err) {
      setError(err.message || 'Failed to load safety alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            Safety Alerts
          </h2>
          <p className="text-xs text-slate-400">Critical component findings from Supabase public.inspection_items.</p>
        </div>
        <button
          onClick={loadAlerts}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors flex items-center gap-2 border border-slate-700 w-fit"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
            <span className="text-xs">Loading critical alerts...</span>
          </div>
        ) : alerts.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">No critical safety alerts found.</div>
        ) : (
          <div className="divide-y divide-slate-800/60 text-xs">
            {alerts.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-rose-300">
                    {item.inspection?.vehicle?.registration_number || 'Vehicle'} · {item.component}
                  </div>
                  <div className="text-slate-400 mt-0.5">{item.recommendation || 'Critical inspection finding'}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                  CRITICAL
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SafetyAlerts;
