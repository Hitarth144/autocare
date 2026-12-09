import React, { useState } from 'react';
import { initialInspections } from '../services/mockData';
import { HealthScoreBadge, ComponentStatusBadge } from '../components/Badge';
import Modal from '../components/Modal';
import { ClipboardCheck, Eye, Search, AlertTriangle, CheckCircle, FileText } from 'lucide-react';

const Inspections = () => {
  const [inspections] = useState(initialInspections);
  const [search, setSearch] = useState('');
  const [selectedInspection, setSelectedInspection] = useState(null);

  const filtered = inspections.filter(
    (i) =>
      i.regNumber.toLowerCase().includes(search.toLowerCase()) ||
      i.mechanicName.toLowerCase().includes(search.toLowerCase()) ||
      i.vehicleModel.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Physical Inspection Records
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable physical inspection logs submitted by mechanics. Evaluated by rule versioning engine.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
        <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by registration number, vehicle model, or inspecting mechanic..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filtered.length} inspections
        </span>
      </div>

      {/* Inspections Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-sm dark:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Inspection Date</th>
                <th className="py-3 px-4">Inspecting Mechanic</th>
                <th className="py-3 px-4">Overall Health & Coverage</th>
                <th className="py-3 px-4">Critical Hazards</th>
                <th className="py-3 px-4">Rule Engine Version</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {filtered.map((insp) => (
                <tr key={insp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{insp.regNumber}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">{insp.vehicleModel}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400">
                    {new Date(insp.date).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">{insp.mechanicName}</div>
                    <div className="text-[10px] font-mono text-sky-600 dark:text-sky-400">{insp.mechanicId}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <HealthScoreBadge score={insp.overallHealth} coverage={insp.coverage} />
                  </td>
                  <td className="py-3.5 px-4">
                    {insp.criticalCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-2 py-0.5 rounded-full">
                        <AlertTriangle className="w-3 h-3" />
                        {insp.criticalCount} Critical
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                        <CheckCircle className="w-3.5 h-3.5" /> None
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                      {insp.ruleVersion}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => setSelectedInspection(insp)}
                      className="px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-500/10 hover:bg-sky-100 dark:hover:bg-sky-500/20 border border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-400 font-semibold transition-colors inline-flex items-center gap-1.5 text-xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Measurements
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Inspection Deep Dive */}
      <Modal
        isOpen={!!selectedInspection}
        onClose={() => setSelectedInspection(null)}
        title={`Inspection Report: ${selectedInspection?.regNumber}`}
        maxWidth="max-w-3xl"
      >
        {selectedInspection && (
          <div className="space-y-5 text-xs">
            {/* Meta Header */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Vehicle</span>
                <span className="font-bold text-slate-900 dark:text-slate-200">{selectedInspection.vehicleModel}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Mechanic</span>
                <span className="font-bold text-sky-600 dark:text-sky-400">{selectedInspection.mechanicName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Overall Assessment</span>
                <HealthScoreBadge
                  score={selectedInspection.overallHealth}
                  coverage={selectedInspection.coverage}
                />
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Scoring Rule Version</span>
                <span className="font-mono text-slate-800 dark:text-slate-300 font-bold">{selectedInspection.ruleVersion}</span>
              </div>
            </div>

            {/* Note on roadworthiness */}
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 text-[11px] text-sky-800 dark:text-sky-300 flex items-start gap-2">
              <FileText className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Regulatory Notice:</strong> The health percentage is an empirical condition indicator
                calculated deterministically from mechanic physical readings. It is not an official government certification
                of roadworthiness.
              </span>
            </div>

            {/* Component Cards Breakdown */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                Component Breakdown & Physical Observations ({selectedInspection.components.length} Categories)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedInspection.components.map((comp, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border ${
                      comp.status === 'CRITICAL'
                        ? 'border-rose-200 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/20'
                        : comp.status === 'WARNING'
                        ? 'border-amber-200 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20'
                        : comp.inspected
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                        : 'border-slate-200 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/30 opacity-75'
                    } space-y-2`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-slate-200">{comp.name}</span>
                      <ComponentStatusBadge status={comp.status} />
                    </div>

                    <div className="flex items-baseline justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">Score:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-200">
                        {comp.score !== null ? `${comp.score}%` : 'Not Inspected'}
                      </span>
                    </div>

                    {/* Actual Physical Readings */}
                    {comp.readings ? (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 text-[10px] font-mono space-y-1 text-slate-700 dark:text-slate-300">
                        {Object.entries(comp.readings).map(([key, val]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-slate-500 lowercase">{key.replace(/([A-Z])/g, ' $1')}:</span>
                            <span className="text-slate-900 dark:text-slate-200 font-semibold">{String(val)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-500 italic">
                        No physical readings entered for this component during this inspection.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedInspection(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold transition-colors"
              >
                Close Report
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Inspections;
