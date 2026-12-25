import React, { useEffect, useState } from 'react';
import { fetchAllVehicles } from '../services/supabaseData';
import { Car, Search, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';

const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadVehicles = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAllVehicles();
      setVehicles(data);
    } catch (err) {
      setError(err.message || 'Failed to load vehicles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const filtered = vehicles.filter(
    (v) =>
      (v.registration_number || '').toLowerCase().includes(search.toLowerCase()) ||
      (v.make || '').toLowerCase().includes(search.toLowerCase()) ||
      (v.model || '').toLowerCase().includes(search.toLowerCase()) ||
      (v.owner?.email || '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Car className="w-5 h-5 text-sky-400" />
            Vehicles Registry
          </h2>
          <p className="text-xs text-slate-400">All registered vehicles from Supabase public.vehicles.</p>
        </div>
        <button
          onClick={loadVehicles}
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
          placeholder="Search by registration number, make, model, or owner email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">{filtered.length} vehicles</span>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
            <span className="text-xs">Loading vehicles...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">No vehicles found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Registration</th>
                  <th className="py-3 px-4">Make & Model</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Odometer</th>
                  <th className="py-3 px-4">Health Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-400">{v.registration_number}</td>
                    <td className="py-3.5 px-4">{[v.make, v.model, v.year].filter(Boolean).join(' ') || '—'}</td>
                    <td className="py-3.5 px-4">{v.owner?.full_name || v.owner?.email || '—'}</td>
                    <td className="py-3.5 px-4 font-mono">{v.odometer_km ?? 0} km</td>
                    <td className="py-3.5 px-4 font-mono font-bold">
                      {v.health_score !== null && v.health_score !== undefined ? `${v.health_score}/100` : '—'}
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

export default Vehicles;
