import React, { useState, useEffect } from 'react';
import { initialServices, initialVehicles, initialMechanics } from '../services/mockData';
import Modal from '../components/Modal';
import {
  History,
  Plus,
  Search,
  Wrench,
  Calendar,
  DollarSign,
  FileCheck,
  Car,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  User,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';

const SERVICE_TYPES = [
  'Periodic Scheduled Service',
  'Brake System Overhaul',
  'Tyre Replacement & Alignment',
  'Electrical Repair',
  'Suspension Repair',
  'Engine Repair & Tuning',
  'Transmission Service',
  'AC & Climate Control Service',
  'General Inspection & Diagnostics',
];

const COMPONENTS = [
  'Engine',
  'Brakes',
  'Electrical',
  'Suspension',
  'Transmission',
  'Cooling System',
  'Exhaust System',
  'Tires & Wheels',
  'Body & Chassis',
  'General / Multi-System',
];

const ServiceRecords = () => {
  // Load vehicles from localStorage or mockData
  const [vehicles] = useState(() => {
    const saved = localStorage.getItem('aci_vehicles');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse vehicles from localStorage', e);
      }
    }
    return initialVehicles;
  });

  // Load mechanics from localStorage or mockData
  const [mechanics] = useState(() => {
    const saved = localStorage.getItem('aci_mechanics');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse mechanics from localStorage', e);
      }
    }
    return initialMechanics;
  });

  // Initialize services from localStorage or mockData
  const [services, setServices] = useState(() => {
    const saved = localStorage.getItem('aci_services');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse services from localStorage', e);
      }
    }
    return initialServices;
  });

  // Persist services whenever updated
  useEffect(() => {
    localStorage.setItem('aci_services', JSON.stringify(services));
  }, [services]);

  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [notification, setNotification] = useState(null);

  // Form State for Adding New Record
  const [formData, setFormData] = useState({
    vehicleId: vehicles[0]?.id || '',
    mechanicId: mechanics[0]?.mechanicId || '',
    serviceDate: new Date().toISOString().split('T')[0],
    serviceType: 'Periodic Scheduled Service',
    component: 'Engine',
    workPerformed: '',
    partsReplaced: '',
    cost: '',
    nextServiceDueDate: '',
    remarks: '',
  });

  // Form State for Editing Existing Record
  const [editFormData, setEditFormData] = useState({
    vehicleId: '',
    mechanicId: '',
    serviceDate: '',
    serviceType: 'Periodic Scheduled Service',
    component: 'Engine',
    workPerformed: '',
    partsReplaced: '',
    cost: '',
    nextServiceDueDate: '',
    remarks: '',
  });

  const [formError, setFormError] = useState('');

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 3500);
  };

  const filtered = services.filter((s) => {
    const term = search.toLowerCase();
    return (
      s.regNumber?.toLowerCase().includes(term) ||
      s.serviceType?.toLowerCase().includes(term) ||
      s.mechanicName?.toLowerCase().includes(term) ||
      s.ownerName?.toLowerCase().includes(term) ||
      s.component?.toLowerCase().includes(term) ||
      s.partsReplaced?.toLowerCase().includes(term) ||
      s.workPerformed?.toLowerCase().includes(term)
    );
  });

  // Handler: Add New Service Record
  const handleAddService = (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.workPerformed.trim()) {
      setFormError('Work performed description is required.');
      return;
    }

    const vehicle = vehicles.find((v) => v.id === formData.vehicleId);
    const mechanic = mechanics.find((m) => m.mechanicId === formData.mechanicId);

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
    setIsAddModalOpen(false);
    // Reset form
    setFormData({
      vehicleId: vehicles[0]?.id || '',
      mechanicId: mechanics[0]?.mechanicId || '',
      serviceDate: new Date().toISOString().split('T')[0],
      serviceType: 'Periodic Scheduled Service',
      component: 'Engine',
      workPerformed: '',
      partsReplaced: '',
      cost: '',
      nextServiceDueDate: '',
      remarks: '',
    });
    showNotification('New service record logged successfully!');
  };

  // Handler: Open Edit Modal for a Record
  const handleOpenEditModal = (srv) => {
    setSelectedRecord(srv);
    setEditFormData({
      vehicleId: srv.vehicleId || vehicles[0]?.id || '',
      mechanicId: srv.mechanicId || mechanics[0]?.mechanicId || '',
      serviceDate: srv.serviceDate ? srv.serviceDate.split('T')[0] : new Date().toISOString().split('T')[0],
      serviceType: srv.serviceType || 'Periodic Scheduled Service',
      component: srv.component || 'Engine',
      workPerformed: srv.workPerformed || '',
      partsReplaced: srv.partsReplaced === 'None' ? '' : srv.partsReplaced || '',
      cost: srv.cost ?? '',
      nextServiceDueDate: srv.nextServiceDueDate === 'N/A' ? '' : (srv.nextServiceDueDate?.split('T')[0] || ''),
      remarks: srv.remarks || '',
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  // Handler: Submit Update for Service Record
  const handleUpdateService = (e) => {
    e.preventDefault();
    setFormError('');

    if (!editFormData.workPerformed.trim()) {
      setFormError('Work performed description is required.');
      return;
    }

    const vehicle = vehicles.find((v) => v.id === editFormData.vehicleId);
    const mechanic = mechanics.find((m) => m.mechanicId === editFormData.mechanicId);

    const updated = services.map((s) => {
      if (s.id === selectedRecord.id) {
        return {
          ...s,
          vehicleId: editFormData.vehicleId,
          regNumber: vehicle ? vehicle.regNumber : s.regNumber,
          ownerName: vehicle ? vehicle.ownerName : s.ownerName,
          mechanicId: editFormData.mechanicId,
          mechanicName: mechanic ? mechanic.name : s.mechanicName,
          serviceDate: editFormData.serviceDate,
          serviceType: editFormData.serviceType,
          component: editFormData.component,
          workPerformed: editFormData.workPerformed.trim(),
          partsReplaced: editFormData.partsReplaced.trim() || 'None',
          cost: editFormData.cost !== '' ? parseFloat(editFormData.cost) : 0,
          nextServiceDueDate: editFormData.nextServiceDueDate || 'N/A',
          remarks: editFormData.remarks.trim() || 'Work verified and tested.',
        };
      }
      return s;
    });

    setServices(updated);
    setIsEditModalOpen(false);
    setSelectedRecord(null);
    showNotification('Service record updated successfully!');
  };

  // Handler: Delete Service Record
  const handleDeleteService = (id, regNumber) => {
    if (window.confirm(`Are you sure you want to delete this service record for ${regNumber}?`)) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      showNotification('Service record deleted.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Notification Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-emerald-600 dark:bg-emerald-500/90 text-white dark:text-slate-950 font-bold text-xs rounded-xl shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <History className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Service & Maintenance Logs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recorded mechanical repairs, parts replacement, and scheduled servicing. Independent from physical health scores.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError('');
            setIsAddModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Log Service Record
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by car reg number, service type, component, technician, owner, or parts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {/* Service Records List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <Wrench className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">No service records found</h3>
            <p className="text-xs text-slate-500">
              {search ? 'Try adjusting your search query.' : 'Log your first completed service record to get started.'}
            </p>
          </div>
        ) : (
          filtered.map((srv) => (
            <div
              key={srv.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm"
            >
              {/* Header Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    {srv.regNumber}
                  </span>
                  <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 px-2.5 py-0.5 rounded-full">
                    {srv.serviceType}
                  </span>
                  {srv.component && (
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Layers className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                      {srv.component}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    {srv.serviceDate}
                  </span>
                </div>

                {/* Cost & Action Buttons */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-500/20 flex items-center gap-1">
                    ₹{(srv.cost || 0).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(srv)}
                    className="px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-500/10 hover:bg-sky-600 dark:hover:bg-sky-500 text-sky-600 dark:text-sky-400 hover:text-white dark:hover:text-slate-950 border border-sky-200 dark:border-sky-500/30 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                    title="Edit Service Record"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(srv.id, srv.regNumber)}
                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-rose-500/20 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-300 dark:border-slate-700/60 transition-all active:scale-95"
                    title="Delete Record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Work & Parts Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold uppercase text-[10px] block">Work Performed:</span>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{srv.workPerformed}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold uppercase text-[10px] block">Parts Replaced:</span>
                  <p className="text-slate-800 dark:text-slate-200 font-mono text-[11px] leading-relaxed">{srv.partsReplaced}</p>
                </div>
              </div>

              {/* Remarks */}
              {srv.remarks && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-950/40 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/50">
                  <strong className="text-slate-700 dark:text-slate-300 not-italic">Technician Remarks:</strong> "{srv.remarks}"
                </p>
              )}

              {/* Footer Meta */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-500" />
                    Owner: <strong className="text-slate-800 dark:text-slate-200">{srv.ownerName}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <Wrench className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                    Serviced by: <strong className="text-sky-600 dark:text-sky-400">{srv.mechanicName}</strong>{' '}
                    <span className="text-slate-500">({srv.mechanicId})</span>
                  </span>
                </div>
                {srv.nextServiceDueDate && srv.nextServiceDueDate !== 'N/A' && (
                  <span className="text-amber-600 dark:text-amber-400 font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />
                    Next Service Due: {srv.nextServiceDueDate}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Log New Service */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Log Completed Service Record">
        <form onSubmit={handleAddService} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Vehicle *</label>
              <select
                value={formData.vehicleId}
                onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.regNumber} — {v.model} ({v.ownerName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Servicing Mechanic *</label>
              <select
                value={formData.mechanicId}
                onChange={(e) => setFormData({ ...formData, mechanicId: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {mechanics.map((m) => (
                  <option key={m.mechanicId} value={m.mechanicId}>
                    {m.name} ({m.mechanicId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Date *</label>
              <input
                type="date"
                value={formData.serviceDate}
                onChange={(e) => setFormData({ ...formData, serviceDate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Type *</label>
              <select
                value={formData.serviceType}
                onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {SERVICE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Component / System</label>
              <select
                value={formData.component}
                onChange={(e) => setFormData({ ...formData, component: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {COMPONENTS.map((comp) => (
                  <option key={comp} value={comp}>
                    {comp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Performed Details *</label>
            <textarea
              rows={2}
              placeholder="e.g. Flushed old coolant, pressure tested radiator to 15 PSI, replaced worn lower hose..."
              value={formData.workPerformed}
              onChange={(e) => setFormData({ ...formData, workPerformed: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Parts Replaced</label>
            <input
              type="text"
              placeholder="e.g. Radiator lower hose, 2x Jubilee clips, 3L OAT coolant"
              value={formData.partsReplaced}
              onChange={(e) => setFormData({ ...formData, partsReplaced: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Total Cost (INR)</label>
              <input
                type="number"
                placeholder="e.g. 3500"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Next Service Due Date</label>
              <input
                type="date"
                value={formData.nextServiceDueDate}
                onChange={(e) => setFormData({ ...formData, nextServiceDueDate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Technician Remarks</label>
            <input
              type="text"
              placeholder="e.g. Work verified and road tested. No residual fluid leaks observed."
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
            >
              Save Service Log
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Existing Service Record */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedRecord(null);
        }}
        title={`Edit Service Record — ${selectedRecord?.regNumber || ''}`}
      >
        <form onSubmit={handleUpdateService} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Vehicle *</label>
              <select
                value={editFormData.vehicleId}
                onChange={(e) => setEditFormData({ ...editFormData, vehicleId: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.regNumber} — {v.model} ({v.ownerName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Servicing Mechanic *</label>
              <select
                value={editFormData.mechanicId}
                onChange={(e) => setEditFormData({ ...editFormData, mechanicId: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {mechanics.map((m) => (
                  <option key={m.mechanicId} value={m.mechanicId}>
                    {m.name} ({m.mechanicId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Date *</label>
              <input
                type="date"
                value={editFormData.serviceDate}
                onChange={(e) => setEditFormData({ ...editFormData, serviceDate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Service Type *</label>
              <select
                value={editFormData.serviceType}
                onChange={(e) => setEditFormData({ ...editFormData, serviceType: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {SERVICE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Component / System</label>
              <select
                value={editFormData.component}
                onChange={(e) => setEditFormData({ ...editFormData, component: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {COMPONENTS.map((comp) => (
                  <option key={comp} value={comp}>
                    {comp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Performed Details *</label>
            <textarea
              rows={3}
              placeholder="e.g. Flushed old coolant, pressure tested radiator to 15 PSI, replaced worn lower hose..."
              value={editFormData.workPerformed}
              onChange={(e) => setEditFormData({ ...editFormData, workPerformed: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Parts Replaced</label>
            <input
              type="text"
              placeholder="e.g. Radiator lower hose, 2x Jubilee clips, 3L OAT coolant"
              value={editFormData.partsReplaced}
              onChange={(e) => setEditFormData({ ...editFormData, partsReplaced: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Total Cost (INR)</label>
              <input
                type="number"
                placeholder="e.g. 3500"
                value={editFormData.cost}
                onChange={(e) => setEditFormData({ ...editFormData, cost: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Next Service Due Date</label>
              <input
                type="date"
                value={editFormData.nextServiceDueDate}
                onChange={(e) => setEditFormData({ ...editFormData, nextServiceDueDate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Technician Remarks</label>
            <input
              type="text"
              placeholder="e.g. Work verified and road tested. No residual fluid leaks observed."
              value={editFormData.remarks}
              onChange={(e) => setEditFormData({ ...editFormData, remarks: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedRecord(null);
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ServiceRecords;
