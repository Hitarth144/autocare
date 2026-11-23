import React, { useState } from 'react';
import { initialVehicles, initialOwners } from '../services/mockData';
import { HealthScoreBadge } from '../components/Badge';
import Modal from '../components/Modal';
import { Car, Plus, Search, Filter, AlertTriangle, ShieldCheck, User, Calendar, Gauge } from 'lucide-react';

const Vehicles = () => {
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  // Form State for New Vehicle Registration
  const [formData, setFormData] = useState({
    regNumber: '',
    manufacturer: '',
    model: '',
    year: 2023,
    fuelType: 'Petrol',
    odometerKm: '',
    ownerId: initialOwners[0]?.id || '',
  });

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const filteredVehicles = vehicles.filter(
    (v) =>
      v.regNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.manufacturer.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase()) ||
      v.ownerName.toLowerCase().includes(search.toLowerCase())
  );

  const handleRegisterVehicle = (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    // Validation
    if (!formData.regNumber.trim() || !formData.manufacturer.trim() || !formData.model.trim() || !formData.odometerKm) {
      setFormError('All fields are required.');
      return;
    }

    // Check duplicate registration number
    const duplicate = vehicles.find(
      (v) => v.regNumber.trim().toUpperCase() === formData.regNumber.trim().toUpperCase()
    );
    if (duplicate) {
      setFormError(`Vehicle registration number "${formData.regNumber}" is already registered in the system.`);
      return;
    }

    const selectedOwner = initialOwners.find((o) => o.id === formData.ownerId);

    const newVehicle = {
      id: `veh-${Date.now()}`,
      regNumber: formData.regNumber.trim().toUpperCase(),
      manufacturer: formData.manufacturer.trim(),
      model: formData.model.trim(),
      year: parseInt(formData.year, 10),
      fuelType: formData.fuelType,
      odometerKm: parseInt(formData.odometerKm, 10),
      ownerId: formData.ownerId,
      ownerName: selectedOwner ? selectedOwner.name : 'Registered Owner',
      ownerPhone: selectedOwner ? selectedOwner.phone : '',
      overallHealth: null,
      inspectionCoverage: 0,
      inspectedComponentsCount: 0,
      totalComponentsCount: 8,
      hasCriticalAlert: false,
      lastInspectedAt: null,
      registeredBy: 'Admin (Web Portal)',
    };

    setVehicles([newVehicle, ...vehicles]);
    setFormSuccess('Vehicle registered successfully under owner account!');
    setTimeout(() => {
      setIsModalOpen(false);
      setFormSuccess('');
      setFormData({
        regNumber: '',
        manufacturer: '',
        model: '',
        year: 2023,
        fuelType: 'Petrol',
        odometerKm: '',
        ownerId: initialOwners[0]?.id || '',
      });
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Car className="w-5 h-5 text-sky-400" />
            Vehicle Fleet Registry
          </h2>
          <p className="text-xs text-slate-400">
            Registered passenger cars linked to verified owners. Primary keys decoupled from registration identifiers.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Register New Vehicle
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by registration number (e.g. GJ-01), make, model, or owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filteredVehicles.length} of {vehicles.length} cars
        </span>
      </div>

      {/* Vehicle Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVehicles.map((vehicle) => (
          <div
            key={vehicle.id}
            className={`p-5 rounded-2xl bg-slate-900/70 border ${
              vehicle.hasCriticalAlert
                ? 'border-rose-500/40 bg-gradient-to-b from-rose-950/10 to-slate-900/70'
                : 'border-slate-800'
            } space-y-4 hover:border-slate-700 transition-all flex flex-col justify-between`}
          >
            <div>
              {/* Registration & Badges */}
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-slate-100 bg-slate-800/90 px-2.5 py-1 rounded-lg border border-slate-700 tracking-wider">
                  {vehicle.regNumber}
                </span>
                {vehicle.hasCriticalAlert && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
                    <AlertTriangle className="w-3 h-3" />
                    Hazard Alert
                  </span>
                )}
              </div>

              {/* Make & Model */}
              <div className="mt-3">
                <h3 className="text-base font-bold text-slate-100">
                  {vehicle.manufacturer} {vehicle.model}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Year {vehicle.year} • {vehicle.fuelType} • {vehicle.odometerKm.toLocaleString()} km
                </p>
              </div>

              {/* Owner Info */}
              <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>{vehicle.ownerName}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">{vehicle.ownerPhone}</span>
              </div>
            </div>

            {/* Health Assessment Status */}
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Health Assessment:</span>
              <HealthScoreBadge score={vehicle.overallHealth} coverage={vehicle.inspectionCoverage} />
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Register Vehicle */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Register Vehicle Under Owner">
        <form onSubmit={handleRegisterVehicle} className="space-y-4 text-xs">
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
            <label className="block font-semibold text-slate-300 mb-1">Vehicle Owner *</label>
            <select
              value={formData.ownerId}
              onChange={(e) => setFormData({ ...formData, ownerId: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              required
            >
              {initialOwners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name} ({owner.phone}) — {owner.vehiclesCount} cars
                </option>
              ))}
            </select>
            <span className="text-[10px] text-slate-500 mt-1 block">Vehicles must belong to an existing verified owner account.</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Registration Number *</label>
              <input
                type="text"
                placeholder="e.g. GJ-01-AB-1234"
                value={formData.regNumber}
                onChange={(e) => setFormData({ ...formData, regNumber: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-sky-500 uppercase"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Fuel Type *</label>
              <select
                value={formData.fuelType}
                onChange={(e) => setFormData({ ...formData, fuelType: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Manufacturer / Make *</label>
              <input
                type="text"
                placeholder="e.g. Hyundai, Honda, Tata"
                value={formData.manufacturer}
                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Model *</label>
              <input
                type="text"
                placeholder="e.g. Creta SX, City ZX"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Manufacturing Year *</label>
              <input
                type="number"
                min="1995"
                max="2026"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Current Odometer (km) *</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 42000"
                value={formData.odometerKm}
                onChange={(e) => setFormData({ ...formData, odometerKm: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                required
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
              Save Registration
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Vehicles;
