import React, { useState, useEffect } from 'react';
import { initialRecommendations } from '../services/mockData';
import {
  Lightbulb,
  CheckCircle2,
  Clock,
  Edit3,
  Check,
  X,
  Search,
} from 'lucide-react';

const Recommendations = () => {
  const [recs, setRecs] = useState(() => {
    const saved = localStorage.getItem('aci_recommendations');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse recommendations from localStorage', e);
      }
    }
    return initialRecommendations;
  });

  useEffect(() => {
    localStorage.setItem('aci_recommendations', JSON.stringify(recs));
  }, [recs]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingId, setEditingId] = useState(null);
  const [actionText, setActionText] = useState('');
  const [notification, setNotification] = useState(null);

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 3500);
  };

  const updateStatus = (id, newStatus) => {
    setRecs((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
    showNotification(`Status updated to ${newStatus}`);
  };

  const startEditing = (rec, e) => {
    e?.stopPropagation();
    setEditingId(rec.id);
    setActionText(rec.recommendedAction);
  };

  const handleSaveAction = (id, e) => {
    e?.stopPropagation();
    if (!actionText.trim()) return;

    setRecs((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, recommendedAction: actionText.trim() } : r
      )
    );
    setEditingId(null);
    setActionText('');
    showNotification('Recommended action updated successfully!');
  };

  const handleCancelEditing = (e) => {
    e?.stopPropagation();
    setEditingId(null);
    setActionText('');
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'HIGH':
        return (
          <span className="text-[10px] font-bold uppercase bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-2 py-0.5 rounded-full">
            High Priority
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="text-[10px] font-bold uppercase bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 px-2 py-0.5 rounded-full">
            Medium Priority
          </span>
        );
      case 'LOW':
      default:
        return (
          <span className="text-[10px] font-bold uppercase bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 px-2 py-0.5 rounded-full">
            Low Priority
          </span>
        );
    }
  };

  const filteredRecs = recs.filter((r) => {
    const term = search.toLowerCase();
    const matchesSearch =
      r.regNumber?.toLowerCase().includes(term) ||
      r.component?.toLowerCase().includes(term) ||
      r.detectedFinding?.toLowerCase().includes(term) ||
      r.recommendedAction?.toLowerCase().includes(term) ||
      r.priority?.toLowerCase().includes(term);

    if (!matchesSearch) return false;
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-emerald-600 dark:bg-emerald-500/90 text-white dark:text-slate-950 font-bold text-xs rounded-xl shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            Maintenance Recommendation Engine
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Rule-based suggestions generated deterministically from recorded inspection findings and vehicle mileage.
          </p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-3 flex-1">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 ml-2" />
          <input
            type="text"
            placeholder="Search recommendations by reg number, component, finding, or action..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1"
          />
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 self-end sm:self-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200 dark:border-slate-800">
          {['ALL', 'PENDING', 'COMPLETED', 'DISMISSED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
          <span className="text-xs text-slate-500 font-mono pl-2">
            {filteredRecs.length} items
          </span>
        </div>
      </div>

      {/* Recommendations Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRecs.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <Lightbulb className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">No recommendations found</h3>
            <p className="text-xs text-slate-500">
              Try adjusting your search or status filter.
            </p>
          </div>
        ) : (
          filteredRecs.map((rec) => (
            <div
              key={rec.id}
              className={`p-5 rounded-2xl border ${
                rec.status === 'COMPLETED'
                  ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-slate-900/40 opacity-80'
                  : rec.status === 'DISMISSED'
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 opacity-55'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
              } space-y-4 transition-all flex flex-col justify-between shadow-sm dark:shadow-none`}
            >
              <div className="space-y-3">
                {/* Card Header */}
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                    {rec.regNumber}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {rec.component}
                    </span>
                    {getPriorityBadge(rec.priority)}
                  </div>
                </div>

                {/* Finding */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Detected Inspection Finding:</span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 font-medium leading-relaxed">{rec.detectedFinding}</p>
                </div>

                {/* Recommended Action Box */}
                {editingId === rec.id ? (
                  <div
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-sky-500/60 shadow-lg shadow-sky-500/10 space-y-2.5 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                        <Edit3 className="w-3.5 h-3.5" /> Edit Recommended Action:
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">Ctrl+Enter to save</span>
                    </div>

                    <textarea
                      rows={3}
                      autoFocus
                      value={actionText}
                      onChange={(e) => setActionText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          handleSaveAction(rec.id, e);
                        } else if (e.key === 'Escape') {
                          handleCancelEditing(e);
                        }
                      }}
                      placeholder="Type the recommended maintenance action here..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-sky-500 rounded-lg p-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors resize-y leading-relaxed"
                    />

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCancelEditing}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleSaveAction(rec.id, e)}
                        disabled={!actionText.trim()}
                        className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 disabled:opacity-50 text-white dark:text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-sky-500/20 active:scale-95"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save Action
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={(e) => startEditing(rec, e)}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500/50 text-xs cursor-pointer transition-all group/action relative shadow-sm dark:shadow-none"
                    title="Click to edit recommended action"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] uppercase font-bold text-sky-600 dark:text-sky-400 block">
                        Recommended Action:
                      </span>
                      <span className="text-[10px] text-slate-500 group-hover/action:text-sky-600 dark:group-hover/action:text-sky-400 flex items-center gap-1 transition-colors font-medium">
                        <Edit3 className="w-3 h-3" />
                        Click to edit
                      </span>
                    </div>
                    <p className="text-slate-900 dark:text-slate-100 font-semibold leading-relaxed group-hover/action:text-sky-700 dark:group-hover/action:text-sky-200 transition-colors">
                      {rec.recommendedAction}
                    </p>
                  </div>
                )}

                {/* Timeframe */}
                <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Timeframe: <strong>{rec.timeframe}</strong></span>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">
                  Status: <strong className="text-slate-700 dark:text-slate-300">{rec.status}</strong>
                </span>

                {rec.status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateStatus(rec.id, 'DISMISSED')}
                      className="px-2.5 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition-colors"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => updateStatus(rec.id, 'COMPLETED')}
                      className="px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/30 text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Done
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Recommendations;
