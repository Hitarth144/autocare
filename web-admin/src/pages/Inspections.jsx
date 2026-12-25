import React, { useEffect, useState } from 'react';
import { fetchAllInspections } from '../services/supabaseData';
import { ClipboardCheck, Search, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';

const Inspections = () => {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadInspections = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAllInspections();
      setInspections(data);
    } catch (err) {
      setError(err.message || 'Failed to load inspections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInspections();
  }, []);

  const filtered = inspections.filter(
    (i) =>
      (i.vehicle?.registration_number || '').toLowerCase().includes(search.toLowerCase()) ||
      (i.status || '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-sky-400" />
            Vehicle Inspections
          </h2>
          <p className="text-xs text-slate-400">Inspections and component items from Supabase.</p>
        </div>
        <button
          onClick={loadInspections}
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

      <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by vehicle registration or status..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">{filtered.length} inspections</span>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
            <span className="text-xs">Loading inspections...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">No inspections found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Vehicle</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Odometer</th>
                  <th className="py-3 px-4">Health Score</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filtered.map((insp) => (
                  <tr key={insp.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-400">
                      {insp.vehicle?.registration_number || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          insp.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {insp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">{insp.odometer_km ?? '—'} km</td>
                    <td className="py-3.5 px-4 font-mono font-bold">
                      {insp.health_score !== null && insp.health_score !== undefined ? `${insp.health_score}/100` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono">{insp.inspection_items?.length || 0}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      {insp.created_at ? new Date(insp.created_at).toLocaleDateString() : '—'}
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

export default Inspections;
