import React, { useState } from 'react';
import { initialOwners } from '../services/mockData';
import Modal from '../components/Modal';
import { Users, Plus, Search, Phone, Mail, MapPin, KeyRound, CheckCircle2, Car } from 'lucide-react';

const Owners = () => {
  const [owners, setOwners] = useState(initialOwners);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [tempPassword, setTempPassword] = useState('Pass@' + Math.floor(1000 + Math.random() * 9000));
  const [formError, setFormError] = useState('');
  const [createdInfo, setCreatedInfo] = useState(null);

  const filteredOwners = owners.filter(
    (o) =>
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.phone.includes(search) ||
      o.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateOwner = (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !phone.trim() || !email.trim()) {
      setFormError('Name, phone number, and email are required.');
      return;
    }

    if (phone.length < 10) {
      setFormError('Phone number must be at least 10 digits.');
      return;
    }

    const duplicate = owners.find((o) => o.phone.trim() === phone.trim());
    if (duplicate) {
      setFormError('An owner with this phone number is already registered.');
      return;
    }

    const newOwner = {
      id: `own-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      address: address.trim() || 'Not specified',
      vehiclesCount: 0,
      createdAt: new Date().toISOString(),
    };

    setOwners([newOwner, ...owners]);
    setCreatedInfo({
      name: newOwner.name,
      phone: newOwner.phone,
      tempPassword: tempPassword,
    });
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCreatedInfo(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setTempPassword('Pass@' + Math.floor(1000 + Math.random() * 9000));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            Vehicle Owners Management
          </h2>
          <p className="text-xs text-slate-400">
            Registered customer accounts. Owners authenticate on Android using phone number and temporary password.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Create Owner Account
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Search by owner name, registered phone number, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none flex-1"
        />
        <span className="text-xs text-slate-500 font-mono pr-2">
          {filteredOwners.length} owners
        </span>
      </div>

      {/* Owners Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Owner Name</th>
                <th className="py-3 px-4">Mobile Number (Login ID)</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Vehicles Registered</th>
                <th className="py-3 px-4">Address</th>
                <th className="py-3 px-4">Account Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredOwners.map((owner) => (
                <tr key={owner.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-100 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold text-xs border border-sky-500/20">
                      {owner.name.charAt(0)}
                    </div>
                    {owner.name}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      {owner.phone}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      {owner.email}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                      <Car className="w-3.5 h-3.5" />
                      {owner.vehiclesCount} cars
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      {owner.address}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono">
                    {new Date(owner.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create Owner */}
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title="Create New Vehicle Owner Account">
        {createdInfo ? (
          <div className="space-y-4 text-center py-4 text-xs">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-100">Owner Account Provisioned!</h4>
              <p className="text-xs text-slate-400 mt-1">Provide the login credentials below to the customer for mobile login.</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-left space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Owner Name:</span>
                <span className="font-semibold text-slate-200">{createdInfo.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Mobile Number (Login ID):</span>
                <span className="font-mono font-bold text-sky-400">{createdInfo.phone}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                <span className="text-slate-400">Temporary Password:</span>
                <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                  {createdInfo.tempPassword}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
              * The owner will be required to change this temporary password upon first login in the Android app.
            </div>

            <button
              onClick={handleCloseModal}
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
            >
              Done & Return
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreateOwner} className="space-y-4 text-xs">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Phone Number (Login ID) *</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. rahul@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Residential Address</label>
              <input
                type="text"
                placeholder="e.g. 402, Shivalik High Street, Ahmedabad"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1 flex items-center justify-between">
                <span>Temporary Password for First Login</span>
                <button
                  type="button"
                  onClick={() => setTempPassword('Pass@' + Math.floor(1000 + Math.random() * 9000))}
                  className="text-sky-400 hover:text-sky-300 text-[10px]"
                >
                  Regenerate
                </button>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-400 font-mono font-bold focus:outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-colors shadow-lg shadow-sky-500/20"
              >
                Create Account
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Owners;
