import React from 'react';
import { approvedScoringRules } from '../../services/mockData';
import { Sliders, Scale } from 'lucide-react';

const RulesConfig = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            Approved Automotive Scoring Rulesets (v1.0.2)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Deterministic parameter weights, acceptable thresholds, and critical hazard limits. No arbitrary numbers.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 font-bold font-mono">
            Active Engine: Rule-Based v1.0.2
          </span>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-2 shadow-sm dark:shadow-none">
        <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <Scale className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          Mathematical Calculation Formulation:
        </h4>
        <p className="text-slate-700 dark:text-slate-400 font-mono bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
          Component Health = Σ(parameter_weight × parameter_score) / Σ(parameter_weights)
        </p>
        <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-[11px]">
          * Uninspected parameters are excluded from the denominator. If insufficient mandatory parameters are inspected,
          the component is flagged as <strong>"NOT INSPECTED"</strong> and is <strong>never assumed as 100%</strong>.
        </p>
      </div>

      <div className="space-y-4">
        {approvedScoringRules.map((rule, idx) => (
          <div key={idx} className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{rule.component}</h3>
                <span className="text-xs text-sky-700 dark:text-sky-400 font-mono font-semibold bg-sky-50 dark:bg-sky-500/10 px-2 py-0.5 rounded border border-sky-200 dark:border-sky-500/20">
                  Global Weight: {Math.round(rule.weight * 100)}%
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Inspection Parameter</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400">Acceptable Range</th>
                    <th className="py-2.5 px-3 text-amber-600 dark:text-amber-400">Warning Range</th>
                    <th className="py-2.5 px-3 text-rose-600 dark:text-rose-400">Critical Condition (Alert)</th>
                    <th className="py-2.5 px-3 text-right">Param Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                  {rule.parameters.map((p, pIdx) => (
                    <tr key={pIdx}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-200">{p.name}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400">{p.unit}</td>
                      <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-300">{p.acceptable}</td>
                      <td className="py-2.5 px-3 text-amber-700 dark:text-amber-300">{p.warning}</td>
                      <td className="py-2.5 px-3 text-rose-700 dark:text-rose-300 font-semibold">{p.critical}</td>
                      <td className="py-2.5 px-3 font-mono text-right text-slate-500 dark:text-slate-400">
                        {Math.round(p.weight * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RulesConfig;
