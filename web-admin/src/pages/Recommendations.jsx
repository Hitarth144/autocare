import React, { useState } from 'react';
import { initialRecommendations } from '../services/mockData';
import { Lightbulb, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';

const Recommendations = () => {
  const [recs, setRecs] = useState(initialRecommendations);

  const updateStatus = (id, newStatus) => {
    setRecs(recs.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'HIGH':
        return (
          <span className="text-[10px] font-bold uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
            High Priority
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
            Medium Priority
          </span>
        );
      case 'LOW':
      default:
        return (
          <span className="text-[10px] font-bold uppercase bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full">
            Low Priority
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            Maintenance Recommendation Engine
          </h2>
          <p className="text-xs text-slate-400">
            Rule-based suggestions generated deterministically from recorded inspection findings and vehicle mileage.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recs.map((rec) => (
          <div
            key={rec.id}
            className={`p-5 rounded-2xl border ${
              rec.status === 'COMPLETED'
                ? 'border-emerald-500/30 bg-slate-900/40 opacity-75'
                : rec.status === 'DISMISSED'
                ? 'border-slate-800 bg-slate-950/40 opacity-50'
                : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
            } space-y-4 transition-all flex flex-col justify-between`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-200 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                  {rec.regNumber}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded">
                    {rec.component}
                  </span>
                  {getPriorityBadge(rec.priority)}
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Detected Inspection Finding:</span>
                <p className="text-xs text-slate-300 mt-0.5 font-medium">{rec.detectedFinding}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
                <span className="text-[10px] uppercase font-bold text-sky-400 block mb-1">Recommended Action:</span>
                <p className="text-slate-100 font-semibold">{rec.recommendedAction}</p>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-amber-400">
                <Clock className="w-3.5 h-3.5" />
                <span>Timeframe: <strong>{rec.timeframe}</strong></span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-mono">
                Status: <strong className="text-slate-300">{rec.status}</strong>
              </span>

              {rec.status === 'PENDING' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateStatus(rec.id, 'DISMISSED')}
                    className="px-2.5 py-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs transition-colors"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => updateStatus(rec.id, 'COMPLETED')}
                    className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Done
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Recommendations;
