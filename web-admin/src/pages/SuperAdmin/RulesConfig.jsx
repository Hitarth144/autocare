import React from 'react';
import { Sliders } from 'lucide-react';

const RulesConfig = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sliders className="w-5 h-5 text-amber-500 dark:text-amber-400" />
          Scoring Rules
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Deterministic vehicle health scoring configuration.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-10 text-center space-y-2 shadow-sm dark:shadow-none">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-200">Not configured yet</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          The <span className="font-mono text-sky-600 dark:text-sky-400">public.scoring_rules</span> table has not been created in Supabase migrations yet.
        </p>
      </div>
    </div>
  );
};

export default RulesConfig;
