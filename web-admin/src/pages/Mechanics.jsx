import React, { useState } from 'react';
import { initialMechanics } from '../services/mockData';
import Modal from '../components/Modal';
import { Wrench, Plus, Search, Shield, Phone, Mail, CheckCircle, XCircle } from 'lucide-react';

const Mechanics = () => {
  const [mechanics, setMechanics] = useState(initialMechanics);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialization, setSpecialization] = useState('Brakes & Suspension Expert');
  const [mechanicId, setMechanicId] = useState(`MECH-AHM-00${initialMechanics.length + 1}`);
  const [password, setPassword] = useState('MechSecure@123');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const filtered = mechanics.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.mechanicId.toLowerCase().includes(search.toLowerCase()) ||
      m.specialization.toLowerCase().includes(search.toLowerCase())
  );

  const toggleStatus = (id) => {
    setMechanics(
      mechanics.map((m) =>
        m.id === id ? { ...m, status: m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : m
      )
    );
  };

  const handleCreateMechanic = (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !phone.trim() || !email.trim() || !mechanicId.trim()) {
      setFormError('All fields including Custom Mechanic ID are required.');
      return;
    }

    const duplicate = mechanics.find(
      (m) => m.mechanicId.trim().toUpperCase() === mechanicId.trim().toUpperCase()
    );
    if (duplicate) {
      setFormError(`Mechanic ID "${mechanicId}" already exists. Each mechanic must have a unique custom identifier.`);
      return;
    }

    const newMechanic = {
      id: `mech-db-${Date.now()}`,
      mechanicId: mechanicId.trim().toUpperCase(),
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      status: 'ACTIVE',
      specialization: specialization,
      inspectionsCompleted: 0,
      createdAt: new Date().toISOString(),
    };

    setMechanics([newMechanic, ...mechanics]);
    setFormSuccess('Mechanic successfully onboarded with Custom ID ' + newMechanic.mechanicId);
    setTimeout(() => {
      setIsModalOpen(false);
      setFormSuccess('');
      setName('');
      setPhone('');
      setEmail('');
      setMechanicId(`MECH-AHM-00${mechanics.length + 2}`);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-sky-400" />
            Mechanic & Technician Roster
          </h2>
          <p className="text-xs text-slate-400">
            Authorized workshop technicians. Mechanics log into the Android app using their custom unique Mechanic ID.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Add Authorized Mechanic
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by mechanic name, custom ID (e.g. MECH-AHM), or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filtered.length} mechanics
        </span>
      </div>

      {/* Mechanics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((mech) => (
          <div
            key={mech.id}
            className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4 hover:border-slate-700 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-sky-300 bg-sky-950/60 border border-sky-800 px-2.5 py-1 rounded-lg">
                  {mech.mechanicId}
                </span>
                <button
                  onClick={() => toggleStatus(mech.id)}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${
                    mech.status === 'ACTIVE'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30'
                  }`}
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
              </div>

              <div className="mt-3">
                <h3 className="text-base font-bold text-slate-100">{mech.name}</h3>
                <p className="text-xs text-sky-400/90 font-medium mt-0.5">{mech.specialization}</p>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span className="font-mono">{mech.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span className="truncate">{mech.email}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">Inspections Completed:</span>
              <span className="font-mono font-bold text-slate-100 bg-slate-800 px-2 py-0.5 rounded">
                {mech.inspectionsCompleted}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Create Mechanic */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Onboard New Mechanic">
        <form onSubmit={handleCreateMechanic} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
              {formError}
            </div>
          )}
          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-medium">
              {formSuccess}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Custom Mechanic ID *</label>
            <input
              type="text"
              placeholder="e.g. MECH-AHM-005"
              value={mechanicId}
              onChange={(e) => setMechanicId(e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-400 font-mono font-bold focus:outline-none focus:border-sky-500 uppercase"
              required
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Unique custom ID used by the technician to log into the Android app.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Technician Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Devendra Parmar"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Phone Number *</label>
              <input
                type="tel"
                placeholder="e.g. 9876500005"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Email *</label>
              <input
                type="email"
                placeholder="e.g. devendra@autocare.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Specialization / Domain</label>
            <select
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="Brakes & Suspension Expert">Brakes & Suspension Expert</option>
              <option value="Engine & Transmission Specialist">Engine & Transmission Specialist</option>
              <option value="Electrical & Diagnostic Tech">Electrical & Diagnostic Tech</option>
              <option value="HVAC & Cooling Systems Specialist">HVAC & Cooling Systems Specialist</option>
              <option value="Master Multi-Point Inspector">Master Multi-Point Inspector</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Initial App Password *</label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-400 font-mono focus:outline-none focus:border-sky-500"
              required
            />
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
              Register Mechanic
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Mechanics;
