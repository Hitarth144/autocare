import React, { useState, useEffect } from 'react';
import { initialMechanics } from '../services/mockData';
import Modal from '../components/Modal';
import {
  Wrench,
  Plus,
  Search,
  Shield,
  Phone,
  Mail,
  CheckCircle,
  XCircle,
  Edit3,
  Check,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  UserCheck,
  Eye,
  EyeOff,
  Copy,
} from 'lucide-react';

const SPECIALIZATIONS = [
  'Engine & Transmission Specialist',
  'Brakes & Suspension Expert',
  'Electrical & Diagnostic Tech',
  'HVAC & Cooling Systems Specialist',
  'Master Multi-Point Inspector',
  'General Vehicle Inspector',
];

const Mechanics = () => {
  // Initialize mechanics with localStorage or fallback to initialMechanics, ensuring visible password
  const [mechanics, setMechanics] = useState(() => {
    const saved = localStorage.getItem('aci_mechanics');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m) => ({
          ...m,
          password: m.password && m.password !== '••••••••' ? m.password : 'MechPass@123',
        }));
      } catch (e) {
        return initialMechanics;
      }
    }
    return initialMechanics;
  });

  const [search, setSearch] = useState('');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedMechanic, setSelectedMechanic] = useState(null);

  // Password visibility & copy states
  const [showPassword, setShowPassword] = useState(true);
  const [copiedPassword, setCopiedPassword] = useState(false);

  // Form State for Creating Mechanic
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialization, setSpecialization] = useState('Engine & Transmission Specialist');
  const [mechanicId, setMechanicId] = useState(`MECH-AHM-00${initialMechanics.length + 1}`);
  const [password, setPassword] = useState('MechPass@123');

  // Form State for Editing Mechanic
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    email: '',
    specialization: '',
    mechanicId: '',
    status: 'ACTIVE',
    password: 'MechPass@123',
  });

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Persist mechanics state to localStorage
  useEffect(() => {
    localStorage.setItem('aci_mechanics', JSON.stringify(mechanics));
  }, [mechanics]);

  const filtered = mechanics.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.mechanicId.toLowerCase().includes(search.toLowerCase()) ||
      m.specialization.toLowerCase().includes(search.toLowerCase()) ||
      (m.phone && m.phone.includes(search))
  );

  const toggleStatus = (id, e) => {
    if (e) e.stopPropagation();
    setMechanics(
      mechanics.map((m) =>
        m.id === id ? { ...m, status: m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : m
      )
    );
  };

  // Open Edit Modal when clicking on a mechanic card
  const handleOpenEditModal = (mech) => {
    setSelectedMechanic(mech);
    setShowPassword(true); // Show actual password in clear text by default
    setCopiedPassword(false);
    setEditForm({
      name: mech.name,
      phone: mech.phone || '',
      email: mech.email || '',
      specialization: mech.specialization || 'General Vehicle Inspector',
      mechanicId: mech.mechanicId || '',
      status: mech.status || 'ACTIVE',
      password: mech.password && mech.password !== '••••••••' ? mech.password : 'MechPass@123',
    });
    setFormError('');
    setFormSuccess('');
    setIsEditModalOpen(true);
  };

  // Submit Updates for an existing mechanic
  const handleUpdateMechanic = (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!editForm.name.trim() || !editForm.phone.trim() || !editForm.mechanicId.trim()) {
      setFormError('Technician name, mobile phone, and custom ID are required.');
      return;
    }

    if (!editForm.password.trim()) {
      setFormError('App Login Password is required.');
      return;
    }

    const cleanId = editForm.mechanicId.trim().toUpperCase();

    // Check duplicate mechanicId against other technicians
    const duplicate = mechanics.find(
      (m) => m.id !== selectedMechanic.id && m.mechanicId.trim().toUpperCase() === cleanId
    );
    if (duplicate) {
      setFormError(`Mechanic ID "${cleanId}" is already assigned to another technician.`);
      return;
    }

    const updatedMechanic = {
      ...selectedMechanic,
      name: editForm.name.trim(),
      phone: editForm.phone.trim(),
      email: editForm.email.trim().toLowerCase(),
      specialization: editForm.specialization,
      mechanicId: cleanId,
      status: editForm.status,
      password: editForm.password.trim(),
      updatedAt: new Date().toISOString(),
    };

    const newMechanicsList = mechanics.map((m) => (m.id === selectedMechanic.id ? updatedMechanic : m));
    setMechanics(newMechanicsList);
    setSelectedMechanic(updatedMechanic);

    // Also update any vehicles assigned to this mechanic in localStorage
    try {
      const savedVehicles = localStorage.getItem('aci_vehicles');
      if (savedVehicles) {
        const parsedVehicles = JSON.parse(savedVehicles);
        const updatedVehicles = parsedVehicles.map((v) =>
          v.assignedMechanicId === selectedMechanic.id || v.assignedMechanicId === selectedMechanic.mechanicId
            ? { ...v, assignedMechanicName: updatedMechanic.name, assignedMechanicId: updatedMechanic.id }
            : v
        );
        localStorage.setItem('aci_vehicles', JSON.stringify(updatedVehicles));
      }
    } catch (err) {
      console.warn('Syncing vehicles cache failed:', err);
    }

    setFormSuccess(`Technician ${updatedMechanic.name} updated successfully!`);
    setTimeout(() => {
      setIsEditModalOpen(false);
      setFormSuccess('');
    }, 900);
  };

  // Create new mechanic
  const handleCreateMechanic = (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!name.trim() || !phone.trim() || !email.trim() || !mechanicId.trim() || !password.trim()) {
      setFormError('All fields including Custom Mechanic ID and Password are required.');
      return;
    }

    const cleanId = mechanicId.trim().toUpperCase();
    const duplicate = mechanics.find(
      (m) => m.mechanicId.trim().toUpperCase() === cleanId
    );
    if (duplicate) {
      setFormError(`Mechanic ID "${cleanId}" already exists. Each technician must have a unique identifier.`);
      return;
    }

    const newMechanic = {
      id: `mech-db-${Date.now()}`,
      mechanicId: cleanId,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      status: 'ACTIVE',
      specialization: specialization,
      password: password.trim(),
      inspectionsCompleted: 0,
      createdAt: new Date().toISOString(),
    };

    setMechanics([newMechanic, ...mechanics]);
    setFormSuccess('Mechanic successfully onboarded with Custom ID ' + newMechanic.mechanicId);
    setTimeout(() => {
      setIsCreateModalOpen(false);
      setFormSuccess('');
      setName('');
      setPhone('');
      setEmail('');
      setPassword('MechPass@123');
      setMechanicId(`MECH-AHM-00${mechanics.length + 2}`);
    }, 1100);
  };

  const activeCount = mechanics.filter((m) => m.status === 'ACTIVE').length;
  const inactiveCount = mechanics.length - activeCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Mechanic & Technician Roster
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Authorized workshop technicians. Click on any technician card to view and edit their details and view their mobile login passwords.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError('');
            setFormSuccess('');
            setIsCreateModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Authorized Mechanic
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Total Technicians</span>
          <p className="text-lg font-black text-slate-900 dark:text-slate-100 mt-0.5">{mechanics.length} Mechanics</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Active Status</span>
          <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{activeCount} Active</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 col-span-2 sm:col-span-1">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Inactive / Suspended</span>
          <p className="text-lg font-black text-slate-500 dark:text-slate-400 mt-0.5">{inactiveCount} Inactive</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by technician name, ID (e.g. MECH-AHM), specialization, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filtered.length} of {mechanics.length} technicians
        </span>
      </div>

      {/* Mechanics Grid - CLICK ANY CARD TO EDIT */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((mech) => (
          <div
            key={mech.id}
            onClick={() => handleOpenEditModal(mech)}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 space-y-4 transition-all duration-200 flex flex-col justify-between cursor-pointer group hover:shadow-xl hover:shadow-sky-500/5 relative"
          >
            <div>
              {/* Card Header: Mechanic ID & Status Toggle */}
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/80 group-hover:border-sky-500/60 px-2.5 py-1 rounded-lg tracking-wider transition-colors">
                  {mech.mechanicId}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => toggleStatus(mech.id, e)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${
                      mech.status === 'ACTIVE'
                        ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-500/30'
                        : 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-500/30'
                    }`}
                    title="Click to toggle status"
                  >
                    {mech.status === 'ACTIVE' ? (
                      <>
                        <CheckCircle className="w-3 h-3" /> Active
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3" /> Inactive
                      </>
                    )}
                  </button>

                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-sky-500/20 text-slate-500 dark:text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 flex items-center justify-center transition-colors">
                    <Edit3 className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {/* Technician Info */}
              <div className="mt-3.5 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-sm border border-sky-200 dark:border-sky-500/20 shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                  {mech.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors truncate">
                    {mech.name}
                  </h3>
                  <p className="text-xs text-sky-600 dark:text-sky-400/90 font-medium mt-0.5 truncate">
                    {mech.specialization}
                  </p>
                </div>
              </div>

              {/* Contact Details */}
              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="font-mono text-slate-700 dark:text-slate-300">{mech.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{mech.email}</span>
                </div>
              </div>

              {/* Visible App Password Preview on Card */}
              <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Login Password:</span>
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 px-2 py-0.5 rounded tracking-wide">
                  {mech.password || 'MechPass@123'}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Inspections Completed:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded border border-slate-300 dark:border-slate-700/60">
                {mech.inspectionsCompleted || 0}
              </span>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="p-12 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
          <Wrench className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
          <p className="font-medium text-sm">No technicians matched your search.</p>
          <p className="text-xs text-slate-500 mt-1">Try another name, ID, or specialization domain.</p>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 1: EDIT MECHANIC DETAILS WITH VISIBLE PASSWORD */}
      {/* ============================================================ */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={selectedMechanic ? `Edit Technician: ${selectedMechanic.name}` : 'Edit Mechanic'}
      >
        {selectedMechanic && (
          <form onSubmit={handleUpdateMechanic} className="space-y-4 text-xs">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{formSuccess}</span>
              </div>
            )}

            {/* Header info badge */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-xs border border-sky-200 dark:border-sky-500/20">
                  {selectedMechanic.name.charAt(0)}
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Mechanic System Record
                  </span>
                  <span className="text-slate-800 dark:text-slate-200 font-bold text-xs">{selectedMechanic.name}</span>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                {selectedMechanic.mechanicId}
              </span>
            </div>

            {/* Custom Mechanic ID & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Custom Mechanic ID / Login Code *
                </label>
                <input
                  type="text"
                  placeholder="e.g. MECH-AHM-001 or 1001"
                  value={editForm.mechanicId}
                  onChange={(e) => setEditForm({ ...editForm, mechanicId: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-sky-600 dark:text-sky-400 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Account Status *</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  <option value="ACTIVE">ACTIVE (Authorized for Inspections)</option>
                  <option value="INACTIVE">INACTIVE (Access Suspended)</option>
                </select>
              </div>
            </div>

            {/* Technician Full Name */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Technician Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Sunil Verma"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            {/* Phone & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876500001"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. sunil.verma@autocare.com"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            {/* Specialization / Domain */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Specialization / Domain</label>
              <select
                value={editForm.specialization}
                onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {SPECIALIZATIONS.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            {/* APP LOGIN PASSWORD - CLEARLY VISIBLE WITH SHOW/HIDE & COPY */}
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5 text-xs">
                  <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  App Login Password (Visible) *
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[11px] text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 flex items-center gap-1 font-semibold transition-colors"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Mask
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Reveal
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard && editForm.password) {
                        navigator.clipboard.writeText(editForm.password);
                        setCopiedPassword(true);
                        setTimeout(() => setCopiedPassword(false), 1500);
                      }
                    }}
                    className="text-[11px] text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 flex items-center gap-1 font-semibold transition-colors"
                  >
                    {copiedPassword ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <input
                type={showPassword ? 'text' : 'password'}
                value={editForm.password}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2 text-amber-600 dark:text-amber-400 font-mono font-bold text-sm tracking-wide focus:outline-none focus:border-amber-500"
                placeholder="Enter technician login password"
                required
              />
              <span className="text-[10px] text-amber-600 dark:text-amber-400/80 block">
                The technician enters their Custom Mechanic ID and this exact password on the mobile app to sign in.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 2: ONBOARD NEW MECHANIC */}
      {/* ============================================================ */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Onboard New Mechanic">
        <form onSubmit={handleCreateMechanic} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium">
              {formError}
            </div>
          )}
          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium">
              {formSuccess}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Custom Mechanic ID *</label>
            <input
              type="text"
              placeholder="e.g. MECH-AHM-005 or 1005"
              value={mechanicId}
              onChange={(e) => setMechanicId(e.target.value.toUpperCase())}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-sky-600 dark:text-sky-400 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
              required
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Unique custom ID used by the technician to log into the mobile app.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Technician Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Devendra Parmar"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number *</label>
              <input
                type="tel"
                placeholder="e.g. 9876500005"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email *</label>
              <input
                type="email"
                placeholder="e.g. devendra@autocare.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Specialization / Domain</label>
            <select
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            >
              {SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Initial App Password *</label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-amber-600 dark:text-amber-400 font-mono font-bold focus:outline-none focus:border-sky-500"
              required
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
            >
              Register Mechanic
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Mechanics;
