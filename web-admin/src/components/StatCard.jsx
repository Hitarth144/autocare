import React from 'react';

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'sky', alert = false }) => {
  const colorStyles = {
    sky: 'bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-500/20',
    emerald: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20',
    amber: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20',
    rose: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20',
    purple: 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/20',
  };

  return (
    <div
      className={`p-5 rounded-2xl bg-white dark:bg-slate-900/60 border shadow-sm dark:shadow-none ${
        alert
          ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50/40 dark:bg-rose-950/10'
          : 'border-slate-200 dark:border-slate-800'
      } backdrop-blur-sm transition-all hover:border-slate-300 dark:hover:border-slate-700`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</p>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tracking-tight">{value}</h3>
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-xl border ${colorStyles[color] || colorStyles.sky}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
