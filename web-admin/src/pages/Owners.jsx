import React, { useState, useEffect } from 'react';
import { initialOwners, initialVehicles, initialMechanics } from '../services/mockData';
import { HealthScoreBadge } from '../components/Badge';
import Modal from '../components/Modal';
import { vehicleApi, customerApi } from '../services/api';
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Car,
  Wrench,
  Edit3,
  Check,
  AlertTriangle,
  ChevronRight,
  ArrowRight,
  X,
  Gauge,
  Calendar,
  Sparkles,
} from 'lucide-react';

const Owners = () => {
  // Seeded from the local mock so the page renders immediately; replaced by
  // the real backend data below as soon as it loads. Previously this page
  // kept its own copy of owners+vehicles in localStorage -- which persisted
  // across refresh in THIS browser, but a customer created here never
  // reached the real backend, so the Vehicles admin page (which reads the
  // real backend) never saw them and couldn't register a car for them. See
  // claude/ml-health-engine-design.md section 17.
  const [owners, setOwners] = useState(initialOwners);
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [mechanics] = useState(initialMechanics);
  const [search, setSearch] = useState('');

  // TWO-STEP PROGRESSIVE DISCLOSURE MODALS:
  // Step 1: Owner Profile Modal (shows full owner info + separate clickable car cards)
  const [isOwnerProfileModalOpen, setIsOwnerProfileModalOpen] = useState(false);
  const [activeOwner, setActiveOwner] = useState(null);

  // Step 2: Selected Car Details & Edit Modal
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [isEditingVehicle, setIsEditingVehicle] = useState(false);

  // Additional Modals: Create Owner & Edit Owner Details
  const [isCreateOwnerModalOpen, setIsCreateOwnerModalOpen] = useState(false);
  const [isEditOwnerModalOpen, setIsEditOwnerModalOpen] = useState(false);

  // Form State for Creating Owner
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [tempPassword, setTempPassword] = useState('Pass@' + Math.floor(1000 + Math.random() * 9000));
  const [createdInfo, setCreatedInfo] = useState(null);

  // Form State for Editing Owner Profile
  const [editOwnerForm, setEditOwnerForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  // Form State for Editing Selected Vehicle
  const [editVehicleForm, setEditVehicleForm] = useState({
    regNumber: '',
    manufacturer: '',
    model: '',
    year: 2023,
    fuelType: 'Petrol',
    odometerKm: '',
    assignedMechanicId: '',
    ownerId: '',
  });

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingOwner, setIsCreatingOwner] = useState(false);

  // Load the real customer list + real fleet from the backend on mount.
  // Falls back to (and keeps showing) the local mock if the backend is
  // unreachable, so the page still works offline.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [ownersRes, vehiclesRes] = await Promise.all([customerApi.getAll(), vehicleApi.getAll()]);
      if (cancelled) return;
      if (ownersRes) setOwners(ownersRes);
      if (vehiclesRes) setVehicles(vehiclesRes);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Helper: Get vehicles belonging to an owner
  const getOwnerVehicles = (owner) => {
    if (!owner) return [];
    return vehicles.filter(
      (v) => v.ownerId === owner.id || v.ownerPhone === owner.phone
    );
  };

  // Search filter for main compact owners list
  const filteredOwners = owners.filter((o) => {
    const q = search.toLowerCase();
    return (
      o.name.toLowerCase().includes(q) ||
      o.phone.includes(q) ||
      o.email.toLowerCase().includes(q) ||
      (o.address && o.address.toLowerCase().includes(q))
    );
  });

  // ==========================================
  // STEP 1: OPEN OWNER PROFILE (NO CARS ON MAIN LIST)
  // ==========================================
  const handleOpenOwnerProfile = (owner) => {
    setActiveOwner(owner);
    setIsOwnerProfileModalOpen(true);
  };

  // ==========================================
  // STEP 2: OPEN CAR DETAILS WHEN CAR CARD IS CLICKED
  // ==========================================
  const handleSelectCar = (vehicle) => {
    setSelectedVehicle(vehicle);
    setIsEditingVehicle(false);
    setEditVehicleForm({
      regNumber: vehicle.regNumber,
      manufacturer: vehicle.manufacturer,
      model: vehicle.model,
      year: vehicle.year,
      fuelType: vehicle.fuelType,
      odometerKm: vehicle.odometerKm,
      assignedMechanicId: vehicle.assignedMechanicId || '',
      ownerId: vehicle.ownerId || activeOwner?.id || '',
    });
    setFormError('');
    setFormSuccess('');
    setIsVehicleModalOpen(true);
  };

  // Save vehicle changes (persists to backend and local state)
  const handleSaveVehicleChanges = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    // Validation
    if (!editVehicleForm.regNumber.trim()) {
      setFormError('Vehicle registration number is required.');
      return;
    }
    if (!editVehicleForm.manufacturer.trim()) {
      setFormError('Manufacturer / Make is required.');
      return;
    }
    if (!editVehicleForm.model.trim()) {
      setFormError('Model is required.');
      return;
    }
    if (editVehicleForm.odometerKm === '' || isNaN(Number(editVehicleForm.odometerKm)) || Number(editVehicleForm.odometerKm) < 0) {
      setFormError('Please enter a valid non-negative odometer reading.');
      return;
    }
    const cleanYear = parseInt(editVehicleForm.year, 10);
    if (isNaN(cleanYear) || cleanYear < 1990 || cleanYear > 2026) {
      setFormError('Please enter a valid manufacturing year (1990 - 2026).');
      return;
    }

    const cleanReg = editVehicleForm.regNumber.trim().toUpperCase();

    // Check duplicate plate against all other cars
    const duplicate = vehicles.find(
      (v) => v.id !== selectedVehicle.id && v.regNumber.trim().toUpperCase() === cleanReg
    );
    if (duplicate) {
      setFormError(`Registration plate "${cleanReg}" is already registered to another car.`);
      return;
    }

    const targetOwner = owners.find((o) => o.id === editVehicleForm.ownerId) || activeOwner;
    const targetMech = mechanics.find(
      (m) => m.id === editVehicleForm.assignedMechanicId || m.mechanicId === editVehicleForm.assignedMechanicId
    );

    const payload = {
      regNumber: cleanReg,
      manufacturer: editVehicleForm.manufacturer.trim(),
      model: editVehicleForm.model.trim(),
      year: cleanYear,
      fuelType: editVehicleForm.fuelType,
      odometerKm: parseInt(editVehicleForm.odometerKm, 10),
      ownerId: targetOwner.id,
      ownerName: targetOwner.name,
      ownerPhone: targetOwner.phone,
      assignedMechanicId: targetMech ? targetMech.id : null,
      assignedMechanicName: targetMech ? targetMech.name : null,
    };

    setIsSaving(true);
    try {
      // Persist to backend API (PUT /api/vehicles/:id)
      await vehicleApi.update(selectedVehicle.id, payload);

      // Update local state
      const updatedVehicle = {
        ...selectedVehicle,
        ...payload,
        updatedAt: new Date().toISOString(),
      };

      const newVehiclesList = vehicles.map((v) => (v.id === selectedVehicle.id ? updatedVehicle : v));
      setVehicles(newVehiclesList);
      setSelectedVehicle(updatedVehicle);

      // Refresh owner vehicle counts
      setOwners(
        owners.map((o) => {
          const count = newVehiclesList.filter((v) => v.ownerId === o.id || v.ownerPhone === o.phone).length;
          return { ...o, vehiclesCount: count };
        })
      );

      setFormSuccess(`Vehicle ${cleanReg} updated and persisted successfully!`);
      setTimeout(() => {
        setIsEditingVehicle(false);
        setIsVehicleModalOpen(false);
        setFormSuccess('');
      }, 900);
    } catch (err) {
      setFormError('Failed to save vehicle: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSaving(false);
    }
  };

  // Open Edit Owner Modal
  const handleOpenEditOwner = (owner) => {
    setActiveOwner(owner);
    setEditOwnerForm({
      name: owner.name,
      phone: owner.phone,
      email: owner.email,
      address: owner.address || '',
    });
    setFormError('');
    setFormSuccess('');
    setIsEditOwnerModalOpen(true);
  };

  // Submit Edit Owner Profile
  const handleUpdateOwner = (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!editOwnerForm.name.trim() || !editOwnerForm.phone.trim()) {
      setFormError('Owner name and mobile number are required.');
      return;
    }

    const cleanPhone = editOwnerForm.phone.trim();
    const duplicate = owners.find((o) => o.id !== activeOwner.id && o.phone === cleanPhone);
    if (duplicate) {
      setFormError('Another owner is already registered with this phone number.');
      return;
    }

    const updatedOwner = {
      ...activeOwner,
      name: editOwnerForm.name.trim(),
      phone: cleanPhone,
      email: editOwnerForm.email.trim().toLowerCase(),
      address: editOwnerForm.address.trim(),
    };

    setOwners(owners.map((o) => (o.id === activeOwner.id ? updatedOwner : o)));
    setActiveOwner(updatedOwner);

    // Cascade name/phone changes to vehicles
    setVehicles(
      vehicles.map((v) =>
        v.ownerId === activeOwner.id || v.ownerPhone === activeOwner.phone
          ? { ...v, ownerName: updatedOwner.name, ownerPhone: updatedOwner.phone }
          : v
      )
    );

    setFormSuccess('Owner profile updated successfully!');
    setTimeout(() => {
      setIsEditOwnerModalOpen(false);
      setFormSuccess('');
    }, 900);
  };

  // Handle Create Owner -- persists to the real backend (POST
  // /api/customers) instead of only this page's local state, so a customer
  // created here actually shows up in the Vehicles page's owner dropdown
  // when registering a car for them. See design doc section 17.
  const handleCreateOwner = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !phone.trim() || !email.trim()) {
      setFormError('Name, phone number, and email are required.');
      return;
    }

    if (phone.trim().length < 10) {
      setFormError('Phone number must be at least 10 digits.');
      return;
    }

    const duplicate = owners.find((o) => o.phone.trim() === phone.trim());
    if (duplicate) {
      setFormError('An owner with this phone number is already registered.');
      return;
    }

    setIsCreatingOwner(true);
    try {
      const created = await customerApi.create({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        address: address.trim() || 'Not specified',
      });

      setOwners([created, ...owners]);
      setCreatedInfo({
        name: created.name,
        phone: created.phone,
        tempPassword: tempPassword,
      });
    } catch (err) {
      setFormError(
        (err && err.message) ||
          (typeof err === 'string' ? err : 'Could not register customer. Please check the backend is running and try again.')
      );
    } finally {
      setIsCreatingOwner(false);
    }
  };

  const handleCloseCreateModal = () => {
    setIsCreateOwnerModalOpen(false);
    setCreatedInfo(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setTempPassword('Pass@' + Math.floor(1000 + Math.random() * 9000));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Vehicle Owners Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Registered customer accounts. Click any owner to view their full profile and manage their vehicles.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError('');
            setIsCreateOwnerModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Owner Account
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Registered Owners</span>
          <p className="text-lg font-black text-slate-900 dark:text-slate-100 mt-0.5">{owners.length} Customers</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Total Customer Fleet</span>
          <p className="text-lg font-black text-sky-600 dark:text-sky-400 mt-0.5">{vehicles.length} Cars</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 col-span-2 sm:col-span-1">
          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Multi-Car Households</span>
          <p className="text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">
            {owners.filter((o) => getOwnerVehicles(o).length > 1).length} Owners
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-1 shrink-0" />
        <input
          type="text"
          placeholder="Search by owner name, phone number, email address, or locality..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none flex-1 min-w-0"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 text-xs"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <span className="text-xs text-slate-500 font-mono pr-2 hidden sm:inline">
          {filteredOwners.length} owners
        </span>
      </div>

      {/* ============================================================ */}
      {/* STEP 1: COMPACT, CLEAN MAIN OWNERS LIST (NO CARS DISPLAYED HERE) */}
      {/* ============================================================ */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 min-w-[200px]">Customer Name</th>
                <th className="py-3 px-4 min-w-[140px]">Phone (Login ID)</th>
                <th className="py-3 px-4 min-w-[180px]">Email Address</th>
                <th className="py-3 px-4 min-w-[160px] hidden md:table-cell">Residential Address</th>
                <th className="py-3 px-4 min-w-[110px] text-center">Registered Fleet</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {filteredOwners.map((owner) => {
                const ownerCarsCount = getOwnerVehicles(owner).length;

                return (
                  <tr
                    key={owner.id}
                    onClick={() => handleOpenOwnerProfile(owner)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
                  >
                    {/* Customer Name */}
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-500/10 group-hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-xs border border-sky-200 dark:border-sky-500/20 shrink-0 transition-colors">
                          {owner.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors truncate">
                            {owner.name}
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">
                            ID: {owner.id}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Phone Number */}
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-800 dark:text-slate-200">
                      <span className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950/60 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {owner.phone}
                      </span>
                    </td>

                    {/* Email */}
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 truncate max-w-[180px]">
                        <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                        <span className="truncate">{owner.email}</span>
                      </span>
                    </td>

                    {/* Address */}
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 truncate max-w-[200px] hidden md:table-cell">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                        <span className="truncate">{owner.address || 'Ahmedabad, Gujarat'}</span>
                      </span>
                    </td>

                    {/* Cars Count Badge */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/20">
                        <Car className="w-3 h-3" />
                        {ownerCarsCount} {ownerCarsCount === 1 ? 'car' : 'cars'}
                      </span>
                    </td>

                    {/* Action: View Details */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenOwnerProfile(owner);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-sky-500/20 text-slate-700 dark:text-slate-300 group-hover:text-sky-700 dark:group-hover:text-sky-300 font-semibold border border-slate-300 dark:border-slate-700 group-hover:border-sky-500/30 transition-all inline-flex items-center gap-1.5 text-xs shadow-sm"
                      >
                        <span>View Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {filteredOwners.length === 0 && (
        <div className="p-12 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
          <Users className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
          <p className="font-medium text-sm">No vehicle owners found.</p>
          <p className="text-xs text-slate-500 mt-1">Try another search term or create a new owner account.</p>
        </div>
      )}

      {/* ============================================================ */}
      {/* STEP 2: OWNER DETAILED PROFILE MODAL (SHOWS REGISTERED CARDS) */}
      {/* ============================================================ */}
      <Modal
        isOpen={isOwnerProfileModalOpen}
        onClose={() => setIsOwnerProfileModalOpen(false)}
        title={activeOwner ? `Owner Profile: ${activeOwner.name}` : 'Owner Profile'}
      >
        {activeOwner && (
          <div className="space-y-5 text-xs">
            {/* Owner Info Summary Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-base border border-sky-200 dark:border-sky-500/20 shadow-inner">
                    {activeOwner.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{activeOwner.name}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      Customer ID: <span className="text-slate-700 dark:text-slate-300">{activeOwner.id}</span>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenEditOwner(activeOwner)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 text-slate-700 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 border border-slate-300 dark:border-slate-700 hover:border-sky-500/30 transition-all font-semibold flex items-center gap-1.5 shadow-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Account
                </button>
              </div>

              {/* Contact Info Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="font-mono">{activeOwner.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{activeOwner.email}</span>
                </div>
                {activeOwner.address && (
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 sm:col-span-2 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{activeOwner.address}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Registered Vehicles Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Registered Vehicles ({getOwnerVehicles(activeOwner).length})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Click any car card to open its complete details and edit specifications.
                  </p>
                </div>
              </div>

              {/* Individual Clickable Car Cards */}
              <div className="space-y-2.5">
                {getOwnerVehicles(activeOwner).length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 text-slate-500">
                    <Car className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
                    <p className="font-medium text-xs">No vehicles currently registered under this owner.</p>
                  </div>
                ) : (
                  getOwnerVehicles(activeOwner).map((car) => (
                    <div
                      key={car.id}
                      onClick={() => handleSelectCar(car)}
                      className="p-3.5 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-sky-50 dark:hover:bg-sky-950/30 border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 transition-all cursor-pointer group flex items-center justify-between gap-3 shadow-md hover:shadow-sky-500/10"
                    >
                      {/* Left: Plate, Make, Model */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 group-hover:bg-sky-100 dark:group-hover:bg-sky-900/40 group-hover:text-sky-700 dark:group-hover:text-sky-200 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 tracking-wider transition-colors">
                            {car.regNumber}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/50">
                            {car.fuelType}
                          </span>
                          {car.hasCriticalAlert && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-1.5 py-0.2 rounded-full">
                              <AlertTriangle className="w-2.5 h-2.5" /> Hazard
                            </span>
                          )}
                        </div>

                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors truncate">
                          {car.manufacturer} {car.model} ({car.year})
                        </div>

                        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 flex-wrap">
                          <span className="font-mono">{car.odometerKm.toLocaleString()} km</span>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                            <Wrench className="w-2.5 h-2.5 text-sky-600 dark:text-sky-400" />
                            {car.assignedMechanicName || 'Unassigned (Pool)'}
                          </span>
                        </div>
                      </div>

                      {/* Right: Health Badge & Action */}
                      <div className="flex items-center gap-3 shrink-0">
                        <HealthScoreBadge score={car.overallHealth} coverage={car.inspectionCoverage} />
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-sky-500/20 text-slate-500 dark:text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 flex items-center justify-center transition-all">
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Close Button */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOwnerProfileModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ============================================================ */}
      {/* STEP 3: SELECTED CAR DETAILS & EDIT MODAL */}
      {/* ============================================================ */}
      <Modal
        isOpen={isVehicleModalOpen}
        onClose={() => {
          setIsVehicleModalOpen(false);
          setIsEditingVehicle(false);
          setFormError('');
          setFormSuccess('');
        }}
        title={
          selectedVehicle
            ? isEditingVehicle
              ? `Edit Vehicle: ${selectedVehicle.regNumber}`
              : `Vehicle Profile: ${selectedVehicle.regNumber}`
            : 'Vehicle'
        }
      >
        {selectedVehicle && (
          <div className="space-y-4 text-xs">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{formSuccess}</span>
              </div>
            )}

            {/* Vehicle Header Card */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-300 dark:border-slate-700 tracking-wider">
                    {selectedVehicle.regNumber}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                    {selectedVehicle.fuelType}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {selectedVehicle.manufacturer} {selectedVehicle.model} ({selectedVehicle.year})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Registered to:{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {activeOwner?.name} ({activeOwner?.phone})
                  </span>
                </p>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <HealthScoreBadge
                  score={selectedVehicle.overallHealth}
                  coverage={selectedVehicle.inspectionCoverage}
                />
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedVehicle.odometerKm.toLocaleString()} km
                </span>
              </div>
            </div>

            {/* Toggle between Overview Details View & Edit Form */}
            {!isEditingVehicle ? (
              /* ================= READ-ONLY DETAILS OVERVIEW ================= */
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Manufacturer</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold mt-0.5 block">{selectedVehicle.manufacturer}</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Model & Variant</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold mt-0.5 block">{selectedVehicle.model}</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Model Year</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold mt-0.5 block">{selectedVehicle.year}</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Current Odometer</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold mt-0.5 block">
                      {selectedVehicle.odometerKm.toLocaleString()} km
                    </span>
                  </div>
                </div>

                {/* Assigned Mechanic Banner */}
                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/40 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Dedicated Assigned Mechanic</span>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {selectedVehicle.assignedMechanicName || 'No Mechanic Assigned (General Pool)'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setIsVehicleModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
                  >
                    Back to Owner Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingVehicle(true)}
                    className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20 flex items-center gap-2"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Vehicle Information
                  </button>
                </div>
              </div>
            ) : (
              /* ================= EDIT INFORMATION FORM ================= */
              <form onSubmit={handleSaveVehicleChanges} className="space-y-4">
                {/* 1. ASSIGNED MECHANIC */}
                <div className="p-3.5 bg-sky-50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/40 rounded-xl space-y-2">
                  <label className="block font-bold text-sky-700 dark:text-sky-300 flex items-center gap-2 text-xs">
                    <Wrench className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Assign or Change Dedicated Mechanic
                  </label>
                  <select
                    value={editVehicleForm.assignedMechanicId}
                    onChange={(e) =>
                      setEditVehicleForm({ ...editVehicleForm, assignedMechanicId: e.target.value })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-sky-200 dark:border-sky-800/60 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-sky-400"
                  >
                    <option value="">-- No Mechanic Assigned (General Pool) --</option>
                    {mechanics.map((mech) => (
                      <option key={mech.id} value={mech.id}>
                        🔧 {mech.name} ({mech.mechanicId || 'ID:' + mech.id}) — {mech.specialization} [{mech.status}]
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. REGISTRATION PLATE & FUEL */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Registration Plate *</label>
                    <input
                      type="text"
                      placeholder="e.g. GJ-01-AB-1234"
                      value={editVehicleForm.regNumber}
                      onChange={(e) =>
                        setEditVehicleForm({ ...editVehicleForm, regNumber: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500 uppercase font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Type *</label>
                    <select
                      value={editVehicleForm.fuelType}
                      onChange={(e) =>
                        setEditVehicleForm({ ...editVehicleForm, fuelType: e.target.value })
                      }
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

                {/* 3. MAKE & MODEL */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacturer / Make *</label>
                    <input
                      type="text"
                      placeholder="e.g. Hyundai, Honda, Tata"
                      value={editVehicleForm.manufacturer}
                      onChange={(e) =>
                        setEditVehicleForm({ ...editVehicleForm, manufacturer: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Model & Variant *</label>
                    <input
                      type="text"
                      placeholder="e.g. Creta SX(O), City ZX"
                      value={editVehicleForm.model}
                      onChange={(e) =>
                        setEditVehicleForm({ ...editVehicleForm, model: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                </div>

                {/* 4. YEAR & ODOMETER */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacturing Year *</label>
                    <input
                      type="number"
                      min="1990"
                      max="2026"
                      value={editVehicleForm.year}
                      onChange={(e) =>
                        setEditVehicleForm({ ...editVehicleForm, year: e.target.value })
                      }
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
                      value={editVehicleForm.odometerKm}
                      onChange={(e) =>
                        setEditVehicleForm({ ...editVehicleForm, odometerKm: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                </div>

                {/* 5. TRANSFER OWNERSHIP */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Vehicle Owner (Transfer Ownership) *
                  </label>
                  <select
                    value={editVehicleForm.ownerId}
                    onChange={(e) =>
                      setEditVehicleForm({ ...editVehicleForm, ownerId: e.target.value })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  >
                    {owners.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.phone}) — {o.vehiclesCount || 1} cars
                      </option>
                    ))}
                  </select>
                </div>

                {/* BUTTONS: CANCEL & SAVE */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditingVehicle(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      {/* ============================================================ */}
      {/* EDIT OWNER ACCOUNT PROFILE MODAL */}
      {/* ============================================================ */}
      <Modal
        isOpen={isEditOwnerModalOpen}
        onClose={() => setIsEditOwnerModalOpen(false)}
        title={activeOwner ? `Edit Owner: ${activeOwner.name}` : 'Edit Owner'}
      >
        {activeOwner && (
          <form onSubmit={handleUpdateOwner} className="space-y-4 text-xs">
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
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Customer Full Name *</label>
              <input
                type="text"
                value={editOwnerForm.name}
                onChange={(e) => setEditOwnerForm({ ...editOwnerForm, name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number (Login ID) *</label>
                <input
                  type="tel"
                  value={editOwnerForm.phone}
                  onChange={(e) => setEditOwnerForm({ ...editOwnerForm, phone: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editOwnerForm.email}
                  onChange={(e) => setEditOwnerForm({ ...editOwnerForm, email: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Residential Address</label>
              <input
                type="text"
                value={editOwnerForm.address}
                onChange={(e) => setEditOwnerForm({ ...editOwnerForm, address: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsEditOwnerModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
              >
                Save Owner Profile
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ============================================================ */}
      {/* CREATE NEW OWNER ACCOUNT MODAL */}
      {/* ============================================================ */}
      <Modal
        isOpen={isCreateOwnerModalOpen}
        onClose={handleCloseCreateModal}
        title="Create New Vehicle Owner Account"
      >
        {createdInfo ? (
          <div className="space-y-4 text-center py-4 text-xs">
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">Owner Account Provisioned!</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Provide the login credentials below to the customer for mobile login.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Owner Name:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{createdInfo.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Mobile Number (Login ID):</span>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{createdInfo.phone}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Temporary Password:</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-500/30">
                  {createdInfo.tempPassword}
                </span>
              </div>
            </div>

            <button
              onClick={handleCloseCreateModal}
              className="w-full py-2.5 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
            >
              Done & Return
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreateOwner} className="space-y-4 text-xs">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number (Login ID) *</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. rahul@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Residential Address</label>
              <input
                type="text"
                placeholder="e.g. 402, Shivalik High Street, Ahmedabad"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                <span>Temporary Password for First Login</span>
                <button
                  type="button"
                  onClick={() => setTempPassword('Pass@' + Math.floor(1000 + Math.random() * 9000))}
                  className="text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 text-[10px]"
                >
                  Regenerate
                </button>
              </label>
              <input
                type="text"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-amber-600 dark:text-amber-400 font-mono font-bold focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseCreateModal}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingOwner}
                className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-sky-500 hover:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isCreatingOwner ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Owners;
