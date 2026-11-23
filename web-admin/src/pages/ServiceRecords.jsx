import React, { useState } from 'react';
import { initialServices, initialVehicles, initialMechanics } from '../services/mockData';
import Modal from '../components/Modal';
import { History, Plus, Search, Wrench, Calendar, DollarSign, FileCheck, Car } from 'lucide-react';

const ServiceRecords = () => {
  const [services, setServices] = useState(initialServices);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    vehicleId: initialVehicles[0]?.id || '',
    mechanicId: initialMechanics[0]?.mechanicId || '',
    serviceDate: new Date().toISOString().split('T')[0],
    serviceType: 'Periodic Scheduled Service',
    component: 'Engine',
    workPerformed: '',
    partsReplaced: '',
    cost: '',
    nextServiceDueDate: '',
    remarks: '',
  });

  const [formError, setFormError] = useState('');

  const filtered = services.filter(
    (s) =>
      s.regNumber.toLowerCase().includes(search.toLowerCase()) ||
      s.serviceType.toLowerCase().includes(search.toLowerCase()) ||
      s.mechanicName.toLowerCase().includes(search.toLowerCase()) ||
      s.partsReplaced.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddService = (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.workPerformed.trim()) {
      setFormError('Work performed description is required.');
      return;
    }

    const vehicle = initialVehicles.find((v) => v.id === formData.vehicleId);
    const mechanic = initialMechanics.find((m) => m.mechanicId === formData.mechanicId);

    const newRecord = {
      id: `srv-${Date.now()}`,
      vehicleId: formData.vehicleId,
      regNumber: vehicle ? vehicle.regNumber : 'GJ-01-XX-0000',
      ownerName: vehicle ? vehicle.ownerName : 'Vehicle Owner',
      mechanicId: formData.mechanicId,
      mechanicName: mechanic ? mechanic.name : 'Authorized Technician',
      serviceDate: formData.serviceDate,
      serviceType: formData.serviceType,
      component: formData.component,
      workPerformed: formData.workPerformed.trim(),
      partsReplaced: formData.partsReplaced.trim() || 'None',
      cost: formData.cost ? parseFloat(formData.cost) : 0,
      nextServiceDueDate: formData.nextServiceDueDate || 'N/A',
      remarks: formData.remarks.trim() || 'Work verified and tested.',
    };

    setServices([newRecord, ...services]);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <History className="w-5 h-5 text-sky-400" />
            Service & Maintenance Logs
          </h2>
          <p className="text-xs text-slate-400">
            Recorded mechanical repairs, parts replacement, and scheduled servicing. Independent from physical health scores.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Log Service Record
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by car reg number, service type, technician, or replaced parts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filtered.length} service records
        </span>
      </div>

      {/* Service Records Table */}
      <div className="space-y-4">
        {filtered.map((srv) => (
          <div
            key={srv.id}
            className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 hover:border-slate-700 transition-all"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-slate-100 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                  {srv.regNumber}
                </span>
                <span className="text-xs font-semibold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2.5 py-0.5 rounded-full">
                  {srv.serviceType}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  Date: {srv.serviceDate}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  ₹{srv.cost.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                <span className="text-slate-500 font-semibold uppercase text-[10px] block">Work Performed:</span>
                <p className="text-slate-200">{srv.workPerformed}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                <span className="text-slate-500 font-semibold uppercase text-[10px] block">Parts Replaced:</span>
                <p className="text-slate-200 font-mono text-[11px]">{srv.partsReplaced}</p>
              </div>
            </div>

            {srv.remarks && (
              <p className="text-xs text-slate-400 italic">
                <strong>Technician Remarks:</strong> "{srv.remarks}"
              </p>
            )}

            <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span>Owner: <strong className="text-slate-200">{srv.ownerName}</strong></span>
                <span>Serviced by: <strong className="text-sky-400">{srv.mechanicName}</strong> ({srv.mechanicId})</span>
              </div>
              {srv.nextServiceDueDate && (
                <span className="text-amber-400 font-mono">
                  Next Service Due: {srv.nextServiceDueDate}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Log Service */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Log Completed Service Record">
        <form onSubmit={handleAddService} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Vehicle *</label>
              <select
                value={formData.vehicleId}
                onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {initialVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.regNumber} — {v.model}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Servicing Mechanic *</label>
              <select
                value={formData.mechanicId}
                onChange={(e) => setFormData({ ...formData, mechanicId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {initialMechanics.map((m) => (
                  <option key={m.mechanicId} value={m.mechanicId}>
                    {m.name} ({m.mechanicId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Service Date *</label>
              <input
                type="date"
                value={formData.serviceDate}
                onChange={(e) => setFormData({ ...formData, serviceDate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Service Type *</label>
              <select
                value={formData.serviceType}
                onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              >
                <option value="Periodic Scheduled Service">Periodic Scheduled Service</option>
                <option value="Brake System Overhaul">Brake System Overhaul</option>
                <option value="Tyre Replacement & Alignment">Tyre Replacement & Alignment</option>
                <option value="Electrical Repair">Electrical Repair</option>
                <option value="Suspension Repair">Suspension Repair</option>
                <option value="Engine Repair & Tuning">Engine Repair & Tuning</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Work Performed Details *</label>
            <textarea
              rows={2}
              placeholder="e.g. Flushed old coolant, pressure tested radiator to 15 PSI, replaced worn lower hose..."
              value={formData.workPerformed}
              onChange={(e) => setFormData({ ...formData, workPerformed: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Parts Replaced</label>
            <input
              type="text"
              placeholder="e.g. Radiator lower hose, 2x Jubilee clips, 3L OAT coolant"
              value={formData.partsReplaced}
              onChange={(e) => setFormData({ ...formData, partsReplaced: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Total Cost (INR)</label>
              <input
                type="number"
                placeholder="e.g. 3500"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Next Service Due Date</label>
              <input
                type="date"
                value={formData.nextServiceDueDate}
                onChange={(e) => setFormData({ ...formData, nextServiceDueDate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
            >
              Save Service Log
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ServiceRecords;
