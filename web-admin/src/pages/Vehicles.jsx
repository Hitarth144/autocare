import React, { useState, useEffect } from 'react';
import { initialVehicles, initialOwners, initialMechanics } from '../services/mockData';
import { HealthScoreBadge } from '../components/Badge';
import Modal from '../components/Modal';
import { vehicleApi, customerApi } from '../services/api';
import {
  Car,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  User,
  Wrench,
  Edit3,
  Calendar,
  Gauge,
  CheckCircle2,
  Trash2,
  Check,
  ShieldCheck,
  Clock,
} from 'lucide-react';

// Used by the ML Health Engine to judge brake pad wear relative to this
// vehicle's own spec rather than a flat number for every car
// (see claude/ml-health-engine-design.md section 16.5).
const VEHICLE_CLASSES = ['Hatchback', 'Sedan', 'SUV'];

// Used by the ML Health Engine as a wear-rate context signal -- highway
// driving wears brakes/tyres/suspension faster than city driving
// (see claude/ml-health-engine-design.md section 16.8).
const USAGE_TYPES = ['City', 'Highway', 'Mixed'];

const Vehicles = () => {
  // Seeded from the local mock so the page renders immediately; replaced by
  // the real backend data below as soon as it loads. Previously these never
  // left this static mock at all, which is why a vehicle registered here
  // vanished on refresh and a customer added on the Owners page never
  // appeared in this page's owner dropdown -- see
  // claude/ml-health-engine-design.md section 17.
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [mechanics] = useState(initialMechanics);
  const [owners, setOwners] = useState(initialOwners);
  const [search, setSearch] = useState('');
  const [mechanicFilter, setMechanicFilter] = useState('ALL'); // 'ALL' | 'ASSIGNED' | 'UNASSIGNED'
  const [isSavingVehicle, setIsSavingVehicle] = useState(false);

  // Modal States
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  // Form State for Registering New Vehicle
  const [registerFormData, setRegisterFormData] = useState({
    regNumber: '',
    manufacturer: '',
    model: '',
    year: 2023,
    fuelType: 'Petrol',
    vehicleClass: 'Sedan',
    usageType: 'City',
    odometerKm: '',
    ownerId: initialOwners[0]?.id || '',
    assignedMechanicId: '',
  });

  // Form State for Editing Existing Vehicle
  const [editFormData, setEditFormData] = useState({
    regNumber: '',
    manufacturer: '',
    model: '',
    year: 2023,
    fuelType: 'Petrol',
    vehicleClass: 'Sedan',
    usageType: 'City',
    odometerKm: '',
    ownerId: '',
    assignedMechanicId: '',
  });

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Load the real fleet + real customer list from the backend on mount.
  // Falls back to (and keeps showing) the local mock if the backend is
  // unreachable, so the page still works offline -- same convention as the
  // rest of the admin app's api.js calls. Previously these never left the
  // static mock at all, which is why a vehicle registered here vanished on
  // refresh and a customer added on the Owners page never appeared in this
  // page's owner dropdown -- see claude/ml-health-engine-design.md section 17.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [vehiclesRes, ownersRes] = await Promise.all([vehicleApi.getAll(), customerApi.getAll()]);
      if (cancelled) return;
      if (vehiclesRes) setVehicles(vehiclesRes);
      if (ownersRes) {
        setOwners(ownersRes);
        // The mock-seeded default ownerId may not exist in the real list
        // (or the real list may have been empty at the very first render) --
        // repoint the Register form's default selection at a real owner.
        setRegisterFormData((prev) =>
          ownersRes.some((o) => o.id === prev.ownerId) ? prev : { ...prev, ownerId: ownersRes[0]?.id || '' }
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Filter vehicles by search term and mechanic assignment filter
  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch =
      v.regNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.manufacturer.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase()) ||
      v.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      (v.assignedMechanicName && v.assignedMechanicName.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    if (mechanicFilter === 'ASSIGNED') {
      return Boolean(v.assignedMechanicId);
    }
    if (mechanicFilter === 'UNASSIGNED') {
      return !v.assignedMechanicId;
    }
    return true;
  });

  // Open Edit Modal for a Selected Car
  const handleOpenEditModal = (vehicle) => {
    setSelectedVehicle(vehicle);
    setEditFormData({
      regNumber: vehicle.regNumber,
      manufacturer: vehicle.manufacturer,
      model: vehicle.model,
      year: vehicle.year,
      fuelType: vehicle.fuelType,
      vehicleClass: vehicle.vehicleClass || 'Sedan',
      usageType: vehicle.usageType || 'City',
      odometerKm: vehicle.odometerKm,
      ownerId: vehicle.ownerId,
      assignedMechanicId: vehicle.assignedMechanicId || '',
    });
    setFormError('');
    setFormSuccess('');
    setIsEditModalOpen(true);
  };

  // Submit Edit Changes for Selected Vehicle
  const handleUpdateVehicle = (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (
      !editFormData.regNumber.trim() ||
      !editFormData.manufacturer.trim() ||
      !editFormData.model.trim() ||
      editFormData.odometerKm === ''
    ) {
      setFormError('Registration number, make, model, and current odometer are required.');
      return;
    }

    const cleanReg = editFormData.regNumber.trim().toUpperCase();

    // Check duplicate registration number against other cars
    const duplicate = vehicles.find(
      (v) => v.id !== selectedVehicle.id && v.regNumber.trim().toUpperCase() === cleanReg
    );
    if (duplicate) {
      setFormError(`Registration plate "${cleanReg}" is already registered to another car.`);
      return;
    }

    // Resolve owner details
    const selectedOwner = owners.find((o) => o.id === editFormData.ownerId);

    // Resolve assigned mechanic details
    const selectedMech = mechanics.find(
      (m) => m.id === editFormData.assignedMechanicId || m.mechanicId === editFormData.assignedMechanicId
    );

    const updatedVehicle = {
      ...selectedVehicle,
      regNumber: cleanReg,
      manufacturer: editFormData.manufacturer.trim(),
      model: editFormData.model.trim(),
      year: parseInt(editFormData.year, 10),
      fuelType: editFormData.fuelType,
      vehicleClass: editFormData.vehicleClass,
      usageType: editFormData.usageType,
      odometerKm: parseInt(editFormData.odometerKm, 10),
      ownerId: editFormData.ownerId,
      ownerName: selectedOwner ? selectedOwner.name : selectedVehicle.ownerName,
      ownerPhone: selectedOwner ? selectedOwner.phone : selectedVehicle.ownerPhone,
      assignedMechanicId: selectedMech ? selectedMech.id : null,
      assignedMechanicName: selectedMech ? selectedMech.name : null,
      updatedAt: new Date().toISOString(),
    };

    setVehicles(vehicles.map((v) => (v.id === selectedVehicle.id ? updatedVehicle : v)));
    setSelectedVehicle(updatedVehicle);
    setFormSuccess('Vehicle details and mechanic assignment updated successfully!');

    setTimeout(() => {
      setIsEditModalOpen(false);
      setFormSuccess('');
    }, 1000);
  };

  // Archive / Decommission Vehicle
  const handleArchiveVehicle = () => {
    if (!selectedVehicle) return;
    const confirmArchive = window.confirm(
      `Are you sure you want to archive vehicle ${selectedVehicle.regNumber}? Its inspection and service history will be retained, but it will be moved out of active fleet view.`
    );
    if (!confirmArchive) return;

    setVehicles(vehicles.filter((v) => v.id !== selectedVehicle.id));
    setIsEditModalOpen(false);
  };

  // Register New Vehicle -- persists to the real backend (POST /api/vehicles)
  // instead of only the local table, so it survives a refresh and shows up
  // for everyone, not just this browser tab. See section 17 of the design
  // doc for why this was broken before (it never called the backend at all).
  const handleRegisterVehicle = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (
      !registerFormData.regNumber.trim() ||
      !registerFormData.manufacturer.trim() ||
      !registerFormData.model.trim() ||
      !registerFormData.odometerKm
    ) {
      setFormError('All fields marked with an asterisk are required.');
      return;
    }

    const cleanReg = registerFormData.regNumber.trim().toUpperCase();

    // Fast local pre-check for a quicker error message; the backend enforces
    // this too (authoritatively, against the real fleet) regardless.
    const duplicate = vehicles.find((v) => v.regNumber.trim().toUpperCase() === cleanReg);
    if (duplicate) {
      setFormError(`Vehicle registration number "${cleanReg}" is already registered in the system.`);
      return;
    }

    const selectedOwner = owners.find((o) => o.id === registerFormData.ownerId);
    if (!selectedOwner) {
      setFormError('Please select a valid vehicle owner.');
      return;
    }

    // NOTE: mechanic assignment at registration is not yet backed by a real
    // mechanics API on the backend (mechanics only exist as local mock data
    // in this admin app today -- see claude/ml-health-engine-design.md
    // section 17), so it is intentionally NOT sent to the backend here. It
    // will not persist past this session; flagged as a known follow-up.
    const payload = {
      regNumber: cleanReg,
      manufacturer: registerFormData.manufacturer.trim(),
      model: registerFormData.model.trim(),
      year: parseInt(registerFormData.year, 10),
      fuelType: registerFormData.fuelType,
      vehicleClass: registerFormData.vehicleClass,
      usageType: registerFormData.usageType,
      odometerKm: parseInt(registerFormData.odometerKm, 10),
      ownerId: selectedOwner.id,
      ownerName: selectedOwner.name,
      ownerPhone: selectedOwner.phone,
      ownerEmail: selectedOwner.email || '',
      ownerAddress: selectedOwner.address || '',
      registeredBy: 'Admin (Web Portal)',
    };

    setIsSavingVehicle(true);
    try {
      const created = await vehicleApi.create(payload);
      const selectedMech = mechanics.find(
        (m) =>
          m.id === registerFormData.assignedMechanicId || m.mechanicId === registerFormData.assignedMechanicId
      );

      setVehicles([
        {
          ...created,
          ownerId: created.ownerId || selectedOwner.id,
          // Local-only decoration (see NOTE above) until a real mechanics
          // API exists -- not part of what was saved on the backend.
          assignedMechanicId: selectedMech ? selectedMech.id : null,
          assignedMechanicName: selectedMech ? selectedMech.name : null,
        },
        ...vehicles,
      ]);
      setFormSuccess('Vehicle registered successfully and assigned to fleet!');
      setTimeout(() => {
        setIsRegisterModalOpen(false);
        setFormSuccess('');
        setRegisterFormData({
          regNumber: '',
          manufacturer: '',
          model: '',
          year: 2023,
          fuelType: 'Petrol',
          vehicleClass: 'Sedan',
          usageType: 'City',
          odometerKm: '',
          ownerId: owners[0]?.id || '',
          assignedMechanicId: '',
        });
      }, 1100);
    } catch (err) {
      setFormError(
        (err && err.message) ||
          (typeof err === 'string' ? err : 'Could not register vehicle. Please check the backend is running and try again.')
      );
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const assignedCount = vehicles.filter((v) => v.assignedMechanicId).length;
  const unassignedCount = vehicles.length - assignedCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Car className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Vehicle Fleet Registry
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Registered fleet cars linked to verified owners. Click on any car to inspect or edit all specifications and assign mechanics.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError('');
            setFormSuccess('');
            setIsRegisterModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Register New Vehicle
        </button>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Total Fleet</span>
          <p className="text-lg font-black text-slate-900 dark:text-slate-100 mt-0.5">{vehicles.length} Cars</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Mechanic Assigned</span>
          <p className="text-lg font-black text-sky-600 dark:text-sky-400 mt-0.5">{assignedCount} Cars</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Unassigned / Pool</span>
          <p className="text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">{unassignedCount} Cars</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Active Safety Alerts</span>
          <p className="text-lg font-black text-rose-600 dark:text-rose-400 mt-0.5">
            {vehicles.filter((v) => v.hasCriticalAlert).length} Critical
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 flex-1">
          <Search className="w-4 h-4 text-slate-500 ml-2" />
          <input
            type="text"
            placeholder="Search by registration (e.g. GJ-01), make, model, owner, or assigned mechanic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1"
          />
        </div>

        {/* Mechanic Assignment Filter Buttons */}
        <div className="flex items-center gap-1.5 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-2 md:pt-0 md:pl-3">
          <button
            onClick={() => setMechanicFilter('ALL')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors ${
              mechanicFilter === 'ALL'
                ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/40'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800/40'
            }`}
          >
            All ({vehicles.length})
          </button>
          <button
            onClick={() => setMechanicFilter('ASSIGNED')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors ${
              mechanicFilter === 'ASSIGNED'
                ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/40'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800/40'
            }`}
          >
            Assigned ({assignedCount})
          </button>
          <button
            onClick={() => setMechanicFilter('UNASSIGNED')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors ${
              mechanicFilter === 'UNASSIGNED'
                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800/40'
            }`}
          >
            Unassigned ({unassignedCount})
          </button>
        </div>
      </div>

      {/* Vehicle Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVehicles.map((vehicle) => (
          <div
            key={vehicle.id}
            onClick={() => handleOpenEditModal(vehicle)}
            className={`p-5 rounded-2xl bg-white dark:bg-slate-900/70 border ${
              vehicle.hasCriticalAlert
                ? 'border-rose-300 dark:border-rose-500/40 bg-gradient-to-b from-rose-50 dark:from-rose-950/15 to-white dark:to-slate-900/70 hover:border-rose-400'
                : 'border-slate-200 dark:border-slate-800 hover:border-sky-500/50'
            } space-y-4 transition-all duration-200 flex flex-col justify-between cursor-pointer group hover:shadow-xl hover:shadow-sky-500/5 relative`}
          >
            <div>
              {/* Registration & Badges */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800/90 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 tracking-wider group-hover:border-sky-500/40 transition-colors">
                    {vehicle.regNumber}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/50">
                    {vehicle.fuelType}
                  </span>
                  {vehicle.vehicleClass && (
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/50">
                      {vehicle.vehicleClass}
                    </span>
                  )}
                  {vehicle.usageType && (
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/50">
                      {vehicle.usageType}
                    </span>
                  )}
                </div>
                {vehicle.hasCriticalAlert && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-2 py-0.5 rounded-full">
                    <AlertTriangle className="w-3 h-3" />
                    Hazard Alert
                  </span>
                )}
              </div>

              {/* Make & Model */}
              <div className="mt-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors">
                    {vehicle.manufacturer} {vehicle.model}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {vehicle.odometerKm.toLocaleString()} km
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Model Year {vehicle.year}
                </p>
              </div>

              {/* Assigned Mechanic Banner */}
              <div className="mt-3.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                      vehicle.assignedMechanicName
                        ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400'
                        : 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="text-[10px] block uppercase font-bold text-slate-500 leading-none">
                      Assigned Mechanic
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        vehicle.assignedMechanicName ? 'text-slate-800 dark:text-slate-200' : 'text-amber-600 dark:text-amber-400/90'
                      }`}
                    >
                      {vehicle.assignedMechanicName || 'No Mechanic Assigned'}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <Edit3 className="w-3 h-3" /> Edit
                </span>
              </div>

              {/* Owner Info */}
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{vehicle.ownerName}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">{vehicle.ownerPhone}</span>
              </div>
            </div>

            {/* Health Assessment Status & Footer */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Health Assessment:</span>
              <HealthScoreBadge score={vehicle.overallHealth} coverage={vehicle.inspectionCoverage} />
            </div>
          </div>
        ))}
      </div>

      {filteredVehicles.length === 0 && (
        <div className="p-12 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
          <Car className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
          <p className="font-medium text-sm">No vehicles matched your criteria.</p>
          <p className="text-xs text-slate-500 mt-1">Try searching a different keyword or change mechanic filter.</p>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 1: VIEW & EDIT VEHICLE INFORMATION & MECHANIC ASSIGNMENT */}
      {/* ============================================================ */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={selectedVehicle ? `Edit Vehicle: ${selectedVehicle.regNumber}` : 'Edit Vehicle'}
      >
        {selectedVehicle && (
          <form onSubmit={handleUpdateVehicle} className="space-y-4 text-xs">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium">
                {formError}
              </div>
            )}
            {formSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {formSuccess}
              </div>
            )}

            {/* Quick Status Pill */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Current Status</span>
                <span className="text-slate-800 dark:text-slate-200 font-bold text-xs">
                  {selectedVehicle.manufacturer} {selectedVehicle.model} ({selectedVehicle.year})
                </span>
              </div>
              <HealthScoreBadge score={selectedVehicle.overallHealth} coverage={selectedVehicle.inspectionCoverage} />
            </div>

            {/* SECTION 1: ASSIGNED MECHANIC (CORE USER REQUIREMENT) */}
            <div className="p-3.5 bg-sky-50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/40 rounded-xl space-y-2">
              <label className="block font-bold text-sky-700 dark:text-sky-300 flex items-center gap-2 text-xs">
                <Wrench className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Assign or Change Dedicated Mechanic
              </label>
              <select
                value={editFormData.assignedMechanicId}
                onChange={(e) => setEditFormData({ ...editFormData, assignedMechanicId: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-sky-200 dark:border-sky-800/60 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-sky-400"
              >
                <option value="">-- No Mechanic Assigned (General Pool) --</option>
                {mechanics.map((mech) => (
                  <option key={mech.id} value={mech.id}>
                    🔧 {mech.name} ({mech.mechanicId || 'ID:' + mech.id}) — {mech.specialization} [{mech.status}]
                  </option>
                ))}
              </select>
              <span className="text-[10px] text-sky-600 dark:text-sky-400/80 block">
                Assigning a mechanic gives them direct priority for this vehicle's inspections, diagnostic reports, and maintenance records.
              </span>
            </div>

            {/* SECTION 2: VEHICLE SPECIFICATIONS */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Registration Plate *</label>
                <input
                  type="text"
                  placeholder="e.g. GJ-01-AB-1234"
                  value={editFormData.regNumber}
                  onChange={(e) => setEditFormData({ ...editFormData, regNumber: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500 uppercase font-bold"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Type *</label>
                <select
                  value={editFormData.fuelType}
                  onChange={(e) => setEditFormData({ ...editFormData, fuelType: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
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
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacturer / Make *</label>
                <input
                  type="text"
                  placeholder="e.g. Hyundai, Honda, Tata"
                  value={editFormData.manufacturer}
                  onChange={(e) => setEditFormData({ ...editFormData, manufacturer: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Model & Variant *</label>
                <input
                  type="text"
                  placeholder="e.g. Creta SX(O), City ZX"
                  value={editFormData.model}
                  onChange={(e) => setEditFormData({ ...editFormData, model: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacturing Year *</label>
                <input
                  type="number"
                  min="1995"
                  max="2026"
                  value={editFormData.year}
                  onChange={(e) => setEditFormData({ ...editFormData, year: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Odometer (km) *</label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 42000"
                  value={editFormData.odometerKm}
                  onChange={(e) => setEditFormData({ ...editFormData, odometerKm: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Vehicle Class *</label>
              <select
                value={editFormData.vehicleClass}
                onChange={(e) => setEditFormData({ ...editFormData, vehicleClass: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {VEHICLE_CLASSES.map((vc) => (
                  <option key={vc} value={vc}>{vc}</option>
                ))}
              </select>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Used by the health-score model to judge brake pad wear against this vehicle's own spec, not a flat number for every car.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Usage Type *</label>
              <select
                value={editFormData.usageType}
                onChange={(e) => setEditFormData({ ...editFormData, usageType: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {USAGE_TYPES.map((ut) => (
                  <option key={ut} value={ut}>{ut}</option>
                ))}
              </select>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Highway driving wears brakes, tyres and suspension faster than city driving — used by the health-score model as context.
              </span>
            </div>

            {/* SECTION 3: REASSIGN OR CHANGE VEHICLE OWNER */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Registered Vehicle Owner *</label>
              <select
                value={editFormData.ownerId}
                onChange={(e) => setEditFormData({ ...editFormData, ownerId: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              >
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} ({owner.phone}) — {owner.vehiclesCount || 1} cars
                  </option>
                ))}
              </select>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Reassigning this vehicle will transfer its history and health telemetry to the selected customer's mobile app.
              </span>
            </div>

            {/* ACTION BUTTONS */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleArchiveVehicle}
                className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                title="Archive vehicle from active registry"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Archive Car
              </button>

              <div className="flex items-center gap-2">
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
                  Save & Update Car
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 2: REGISTER NEW VEHICLE WITH OPTIONAL MECHANIC ASSIGNMENT */}
      {/* ============================================================ */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="Register Vehicle Under Owner"
      >
        <form onSubmit={handleRegisterVehicle} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium">
              {formError}
            </div>
          )}
          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              {formSuccess}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Vehicle Owner *</label>
            <select
              value={registerFormData.ownerId}
              onChange={(e) => setRegisterFormData({ ...registerFormData, ownerId: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              required
            >
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name} ({owner.phone}) — {owner.vehiclesCount || 1} cars
                </option>
              ))}
            </select>
            <span className="text-[10px] text-slate-500 mt-1 block">Vehicles must belong to an existing verified owner account.</span>
          </div>

          {/* Mechanic Assignment at Registration */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Assigned Mechanic (Optional)</label>
            <select
              value={registerFormData.assignedMechanicId}
              onChange={(e) => setRegisterFormData({ ...registerFormData, assignedMechanicId: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="">-- No Mechanic Assigned (General Pool) --</option>
              {mechanics.map((mech) => (
                <option key={mech.id} value={mech.id}>
                  🔧 {mech.name} ({mech.mechanicId || 'ID:' + mech.id}) — {mech.specialization}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Registration Number *</label>
              <input
                type="text"
                placeholder="e.g. GJ-01-AB-1234"
                value={registerFormData.regNumber}
                onChange={(e) => setRegisterFormData({ ...registerFormData, regNumber: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500 uppercase"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Type *</label>
              <select
                value={registerFormData.fuelType}
                onChange={(e) => setRegisterFormData({ ...registerFormData, fuelType: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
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
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacturer / Make *</label>
              <input
                type="text"
                placeholder="e.g. Hyundai, Honda, Tata"
                value={registerFormData.manufacturer}
                onChange={(e) => setRegisterFormData({ ...registerFormData, manufacturer: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Model *</label>
              <input
                type="text"
                placeholder="e.g. Creta SX, City ZX"
                value={registerFormData.model}
                onChange={(e) => setRegisterFormData({ ...registerFormData, model: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacturing Year *</label>
              <input
                type="number"
                min="1995"
                max="2026"
                value={registerFormData.year}
                onChange={(e) => setRegisterFormData({ ...registerFormData, year: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Odometer (km) *</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 42000"
                value={registerFormData.odometerKm}
                onChange={(e) => setRegisterFormData({ ...registerFormData, odometerKm: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Vehicle Class *</label>
            <select
              value={registerFormData.vehicleClass}
              onChange={(e) => setRegisterFormData({ ...registerFormData, vehicleClass: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              required
            >
              {VEHICLE_CLASSES.map((vc) => (
                <option key={vc} value={vc}>{vc}</option>
              ))}
            </select>
            <span className="text-[10px] text-slate-500 mt-1 block">
              Used by the health-score model to judge brake pad wear against this vehicle's own spec, not a flat number for every car.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Usage Type *</label>
            <select
              value={registerFormData.usageType}
              onChange={(e) => setRegisterFormData({ ...registerFormData, usageType: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              required
            >
              {USAGE_TYPES.map((ut) => (
                <option key={ut} value={ut}>{ut}</option>
              ))}
            </select>
            <span className="text-[10px] text-slate-500 mt-1 block">
              Highway driving wears brakes, tyres and suspension faster than city driving — used by the health-score model as context.
            </span>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingVehicle}
              className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSavingVehicle ? 'Saving...' : 'Save Registration'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Vehicles;
