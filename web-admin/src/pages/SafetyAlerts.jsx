import React, { useState } from 'react';
import { initialSafetyAlerts } from '../services/mockData';
import { AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';

const SafetyAlerts = () => {
  const [alerts, setAlerts] = useState(initialSafetyAlerts);

  const resolveAlert = (id) => {
    setAlerts(
      alerts.map((a) => (a.id === id ? { ...a, status: a.status === 'ACTIVE' ? 'RESOLVED' : 'ACTIVE' } : a))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500 animate-pulse" />
            Active Critical Safety Hazards
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Independent of vehicle health score. High overall health percentages never suppress or conceal critical safety risks.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 font-bold">
            {alerts.filter((a) => a.status === 'ACTIVE').length} Active Hazards
          </span>
        </div>
      </div>

      {/* Safety Notice Callout */}
      <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold">Autonomous Safety Override Principle</h4>
          <p className="text-rose-700/90 dark:text-slate-300 mt-1 leading-relaxed">
            A vehicle with 85% overall calculated health is still deemed unsafe for public roads if a critical hazard
            (e.g., brake pad &lt; 2.0mm or tire sidewall bulge) is active. Mechanics and owners are immediately warned.
          </p>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-5 rounded-2xl border shadow-sm dark:shadow-none ${
              alert.status === 'ACTIVE'
                ? 'border-rose-200 dark:border-rose-500/40 bg-white dark:bg-slate-900/80 dark:shadow-lg dark:shadow-rose-950/20'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 opacity-60'
            } space-y-3 transition-all`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  {alert.regNumber}
                </span>
                <span className="text-xs font-bold uppercase bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-2.5 py-0.5 rounded-full">
                  {alert.component} HAZARD
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                  {new Date(alert.detectedAt).toLocaleString()}
                </span>
              </div>

              <button
                onClick={() => resolveAlert(alert.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  alert.status === 'ACTIVE'
                    ? 'bg-rose-50 dark:bg-rose-500/10 hover:bg-emerald-50 dark:hover:bg-emerald-500/20 text-rose-600 dark:text-rose-400 hover:text-emerald-700 dark:hover:text-emerald-300 border border-rose-200 dark:border-rose-500/30 hover:border-emerald-300 dark:hover:border-emerald-500/40'
                    : 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                }`}
              >
                {alert.status === 'ACTIVE' ? (
                  <>Mark Hazard Resolved</>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5" /> Hazard Resolved
                  </>
                )}
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-rose-700 dark:text-rose-200">{alert.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{alert.description}</p>
            </div>

            {/* Action Required Box */}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-slate-950/80 border border-amber-200 dark:border-slate-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <span className="font-bold text-amber-700 dark:text-amber-400 uppercase text-[10px] tracking-wider shrink-0 mt-0.5">
                Mandatory Action:
              </span>
              <span>{alert.actionRequired}</span>
            </div>

            {/* Metadata Footer */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <span>Owner: <strong className="text-slate-800 dark:text-slate-200">{alert.ownerName}</strong></span>
                <span>Flagged by: <strong className="text-sky-600 dark:text-sky-400">{alert.mechanicName}</strong></span>
              </div>
              <span className="font-mono text-slate-500">Source: {alert.inspectionId}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SafetyAlerts;
