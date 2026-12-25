import React, { useEffect, useState } from 'react';
import {
  fetchAllVehicles,
  fetchAllInspections,
  fetchAllServiceRecords,
  fetchProfilesByRole,
  fetchCriticalAlerts,
} from '../services/supabaseData';
import StatCard from '../components/StatCard';
import { Car, Users, Wrench, AlertTriangle, ClipboardCheck, History, Activity, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalVehicles: 0,
    totalOwners: 0,
    totalMechanics: 0,
    activeAlerts: 0,
    completedInspections: 0,
    servicesLogged: 0,
    averageFleetHealth: 0,
  });
  const [recentInspections, setRecentInspections] = useState([]);
  const [criticalAlerts, setCriticalAlerts] = useState([]);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [vehicles, inspections, services, customers, mechanics, alerts] = await Promise.all([
        fetchAllVehicles(),
        fetchAllInspections(),
        fetchAllServiceRecords(),
        fetchProfilesByRole('customer'),
        fetchProfilesByRole('mechanic'),
        fetchCriticalAlerts(),
      ]);

      const scoredVehicles = vehicles.filter((v) => typeof v.health_score === 'number');
      const avgHealth = scoredVehicles.length
        ? Math.round(scoredVehicles.reduce((sum, v) => sum + v.health_score, 0) / scoredVehicles.length)
        : 0;

      setStats({
        totalVehicles: vehicles.length,
        totalOwners: customers.length,
        totalMechanics: mechanics.length,
        activeAlerts: alerts.length,
        completedInspections: inspections.filter((i) => i.status === 'approved').length,
        servicesLogged: services.length,
        averageFleetHealth: avgHealth,
      });
      setRecentInspections(inspections.slice(0, 5));
      setCriticalAlerts(alerts.slice(0, 5));
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Operations Overview</h2>
          <p className="text-xs text-slate-400">Real-time fleet health, inspections, and service metrics from Supabase.</p>
        </div>
        <button
          onClick={loadDashboard}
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

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
          <span className="text-xs">Loading dashboard metrics...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Registered Vehicles" value={stats.totalVehicles} icon={Car} color="sky" />
            <StatCard title="Customers" value={stats.totalOwners} icon={Users} color="emerald" />
            <StatCard title="Mechanics" value={stats.totalMechanics} icon={Wrench} color="amber" />
            <StatCard title="Critical Alerts" value={stats.activeAlerts} icon={AlertTriangle} color="rose" />
            <StatCard title="Approved Inspections" value={stats.completedInspections} icon={ClipboardCheck} color="sky" />
            <StatCard title="Service Records" value={stats.servicesLogged} icon={History} color="emerald" />
            <StatCard title="Avg Fleet Health" value={`${stats.averageFleetHealth}%`} icon={Activity} color="amber" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-200">Recent Inspections</h3>
              {recentInspections.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No inspections recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-800/60 text-xs">
                  {recentInspections.map((insp) => (
                    <div key={insp.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-200">
                          {insp.vehicle?.registration_number || 'Vehicle'} · {insp.vehicle?.make || ''} {insp.vehicle?.model || ''}
                        </div>
                        <div className="text-slate-400">Status: {insp.status}</div>
                      </div>
                      <span className="font-mono font-bold text-sky-400">
                        {insp.health_score !== null && insp.health_score !== undefined ? `${insp.health_score}/100` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-200">Critical Safety Alerts</h3>
              {criticalAlerts.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No critical alerts detected.</p>
              ) : (
                <div className="divide-y divide-slate-800/60 text-xs">
                  {criticalAlerts.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-rose-300">
                          {item.inspection?.vehicle?.registration_number || 'Vehicle'} · {item.component}
                        </div>
                        <div className="text-slate-400">{item.recommendation || 'Critical condition'}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                        CRITICAL
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
