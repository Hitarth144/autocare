import React from 'react';
import { initialStats, initialVehicles, initialSafetyAlerts, initialInspections } from '../services/mockData';
import StatCard from '../components/StatCard';
import { HealthScoreBadge } from '../components/Badge';
import { Car, Wrench, AlertTriangle, ClipboardCheck, ArrowRight, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-50 via-white to-white dark:from-sky-950/60 dark:via-slate-900 dark:to-slate-900 border border-sky-200 dark:border-sky-500/20 p-6 shadow-sm dark:shadow-none">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-1">
              <Activity className="w-4 h-4 animate-spin" />
              Real-time Fleet Intelligence
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Automotive Service & Health Operations</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mt-1">
              Monitor real physical inspections, rule-calculated component health, and instant safety hazards across the vehicle fleet.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/vehicles"
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
            >
              <Car className="w-4 h-4" />
              Manage Fleet
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Vehicles"
          value={initialStats.totalVehicles}
          subtitle="Registered in system"
          icon={Car}
          color="sky"
        />
        <StatCard
          title="Active Critical Alerts"
          value={initialStats.activeAlerts}
          subtitle="Require immediate repair"
          icon={AlertTriangle}
          color="rose"
          alert={true}
        />
        <StatCard
          title="Inspections Completed"
          value={initialStats.completedInspections}
          subtitle="Evaluated by scoring engine"
          icon={ClipboardCheck}
          color="emerald"
        />
        <StatCard
          title="Active Mechanics"
          value={initialStats.totalMechanics}
          subtitle="Authorized technicians"
          icon={Wrench}
          color="amber"
        />
      </div>

      {/* Critical Safety Alerts Section */}
      <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900/60 p-6 space-y-4 shadow-sm dark:shadow-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Critical Safety Conditions Detected</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Independent of vehicle health score — requiring immediate driver action</p>
            </div>
          </div>
          <Link
            to="/safety-alerts"
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 flex items-center gap-1"
          >
            View All ({initialSafetyAlerts.length})
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {initialSafetyAlerts.slice(0, 3).map((alert) => (
            <div key={alert.id} className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                  {alert.regNumber}
                </span>
                <span className="text-[10px] font-bold uppercase bg-rose-100 dark:bg-rose-500/30 text-rose-700 dark:text-rose-200 px-2 py-0.5 rounded-full">
                  {alert.component}
                </span>
              </div>
              <h4 className="text-xs font-bold text-rose-800 dark:text-rose-200">{alert.title}</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">{alert.description}</p>
              <div className="pt-2 border-t border-rose-200 dark:border-rose-500/20 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Owner: {alert.ownerName}</span>
                <span className="text-rose-600 dark:text-rose-400 font-medium">By {alert.mechanicName}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two-Column: Recent Vehicles & Latest Inspections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicles Preview */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Car className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Fleet Health Status
            </h3>
            <Link to="/vehicles" className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 flex items-center gap-1">
              View Fleet
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {initialVehicles.slice(0, 4).map((veh) => (
              <div key={veh.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{veh.regNumber}</span>
                    {veh.hasCriticalAlert && (
                      <span className="text-[10px] bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 px-1.5 py-0.2 rounded border border-rose-200 dark:border-rose-500/30 font-bold">
                        ALERT
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{veh.manufacturer} {veh.model} ({veh.year}) • {veh.odometerKm.toLocaleString()} km</div>
                </div>
                <HealthScoreBadge score={veh.overallHealth} coverage={veh.inspectionCoverage} />
              </div>
            ))}
          </div>
        </div>

        {/* Latest Inspections */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Recent Inspections
            </h3>
            <Link to="/inspections" className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 flex items-center gap-1">
              All Inspections
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {initialInspections.map((insp) => (
              <div key={insp.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{insp.regNumber}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">({insp.vehicleModel})</span>
                  </div>
                  <span className="text-[10px] text-slate-500">{new Date(insp.date).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Mechanic: <strong className="text-slate-900 dark:text-slate-200">{insp.mechanicName}</strong> ({insp.mechanicId})</span>
                  <HealthScoreBadge score={insp.overallHealth} coverage={insp.coverage} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
