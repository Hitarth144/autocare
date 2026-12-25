import React, { useEffect, useState } from 'react';
import { fetchItemRecommendations } from '../services/supabaseData';
import { Lightbulb, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';

const Recommendations = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRecommendations = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchItemRecommendations();
      setItems(data);
    } catch (err) {
      setError(err.message || 'Failed to load recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            Maintenance Recommendations
          </h2>
          <p className="text-xs text-slate-400">Derived from inspection_items.recommendation in Supabase.</p>
        </div>
        <button
          onClick={loadRecommendations}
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
            <span className="text-xs">Loading recommendations...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">
            No inspection recommendations recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60 text-xs">
            {items.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-slate-200">
                    {item.inspection?.vehicle?.registration_number || 'Vehicle'} · {item.component}
                  </div>
                  <div className="text-slate-400 mt-0.5">{item.recommendation}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase">
                  {item.condition}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Recommendations;
