import React, { useState } from 'react';
import { initialAuditLogs } from '../../services/mockData';
import { FileText, Search } from 'lucide-react';

const AuditLogs = () => {
  const [logs] = useState(initialAuditLogs);
  const [search, setSearch] = useState('');

  const filtered = logs.filter(
    (l) =>
      l.actorName.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            Security & Activity Audit Trail
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable log of high-privilege administrative actions, user creation, role modifications, and critical inspections.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
        <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Filter audit trail by actor, action type (e.g. USER_CREATED), or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">{filtered.length} log events</span>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-sm dark:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Target Entity</th>
                <th className="py-3 px-4">Audit Description</th>
                <th className="py-3 px-4">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300 font-mono">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-[11px]">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-sans font-semibold text-slate-900 dark:text-slate-200">
                    <div>{log.actorName}</div>
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-normal">[{log.actorRole}]</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="bg-sky-50 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px] font-bold text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-slate-700">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 text-[11px]">
                    {log.entityType} ({log.entityId})
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-700 dark:text-slate-300 max-w-sm">
                    {log.description}
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-[11px]">
                    {log.ipAddress}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;
