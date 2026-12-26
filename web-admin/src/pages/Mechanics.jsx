import React, { useEffect, useState } from 'react';
import { createStaffAccount, fetchStaffAccounts, toggleStaffStatus } from '../services/supabaseData';
import { Wrench, Plus, RefreshCw, Ban, CheckCircle2, Search } from 'lucide-react';
import {
  PageHeader,
  Button,
  Input,
  Toolbar,
  DataTable,
  StatusBadge,
  ErrorState,
  Modal,
} from '../components/UI';

const formatJoinedDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

const Mechanics = () => {
  const [staff, setStaff] = useState([]);
  const [activeTab, setActiveTab] = useState('mechanic');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStaff = async () => {
    setLoading(true);
    setError('');
    try {
      setStaff(await fetchStaffAccounts());
    } catch (err) {
      setError(err.message || 'Failed to load staff accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    setFormError('');
    setSuccess('');
    if (!fullName.trim() || !email.trim() || !password) {
      setFormError('Full name, email, and temporary password are required.');
      return;
    }
    if (password.length < 6) {
      setFormError('Temporary password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createStaffAccount({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: activeTab,
      });
      setSuccess(`${activeTab === 'mechanic' ? 'Mechanic' : 'Worker'} "${created.email}" created.`);
      setFullName('');
      setEmail('');
      setPassword('');
      setShowForm(false);
      await loadStaff();
    } catch (err) {
      setFormError(err.message || `Could not create ${activeTab}.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (member) => {
    const nextActive = member.is_active === false;
    if (!nextActive && !window.confirm(`Deactivate ${member.role} "${member.email}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await toggleStaffStatus({ id: member.id, is_active: nextActive });
      setSuccess(`${member.email} is now ${nextActive ? 'active' : 'deactivated'}.`);
      await loadStaff();
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  const filtered = staff.filter((member) =>
    member.role === activeTab &&
    ((member.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (member.email || '').toLowerCase().includes(search.toLowerCase())),
  );

  const columns = [
    {
      key: 'full_name',
      label: 'Full name',
      render: (member) => {
        const initials = (member.full_name || member.role || '?')
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0])
          .join('')
          .toUpperCase();
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-xs font-bold text-primary">
              {initials}
            </div>
            <span className="font-semibold text-ink">{member.full_name || member.role}</span>
          </div>
        );
      },
    },
    {
      key: 'email',
      label: 'Email',
      render: (member) => <span className="text-muted">{member.email || '—'}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (member) => (
        <StatusBadge tone={member.is_active !== false ? 'success' : 'danger'}>
          {member.is_active !== false ? 'Active' : 'Disabled'}
        </StatusBadge>
      ),
    },
    {
      key: 'created_at',
      label: 'Joined',
      render: (member) => formatJoinedDate(member.created_at),
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (member) => (
        member.is_active !== false ? (
          <Button variant="danger" size="sm" onClick={() => handleToggleStatus(member)}>
            <Ban className="h-3.5 w-3.5" />
            Deactivate
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => handleToggleStatus(member)}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Activate
          </Button>
        )
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={activeTab === 'mechanic' ? 'Mechanics' : 'Workers'}
        subtitle="Manage workshop staff accounts and access status."
        icon={Wrench}
        actions={
          <>
            <Button variant="secondary" onClick={loadStaff} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button onClick={() => { setShowForm(true); setFormError(''); setSuccess(''); }}>
              <Plus className="h-4 w-4" />
              {activeTab === 'mechanic' ? 'Add mechanic' : 'Add worker'}
            </Button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadStaff} />}
      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-success bg-success-subtle px-4 py-3 text-xs font-medium text-success">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="flex gap-2">
        {['mechanic', 'worker'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => { setActiveTab(tab); setFormError(''); setSearch(''); }}
            className={`h-9 rounded-lg border px-4 text-xs font-semibold transition-colors ${
              activeTab === tab
                ? 'border-primary bg-primary text-on-primary'
                : 'border-line bg-surface text-ink hover:bg-hover'
            }`}
          >
            {tab === 'mechanic' ? 'Mechanics' : 'Workers'}
          </button>
        ))}
      </div>

      <Toolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={`Search ${activeTab}s by name or email`}
      >
        <div className="flex items-center gap-2 text-xs text-muted">
          <Search className="h-4 w-4" />
          {filtered.length} {activeTab}{filtered.length === 1 ? '' : 's'}
        </div>
      </Toolbar>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        emptyTitle={`No ${activeTab} accounts found`}
        emptyDescription="Add a staff account to get started."
        emptyAction={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" />
            {activeTab === 'mechanic' ? 'Add mechanic' : 'Add worker'}
          </Button>
        }
      />

      <Modal
        open={showForm}
        title={activeTab === 'mechanic' ? 'Add mechanic account' : 'Add worker account'}
        onClose={() => setShowForm(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && <ErrorState message={formError} />}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Full name</label>
            <Input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" autoComplete="name" required />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Email</label>
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="off" required />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Temporary password</label>
            <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Temporary password" autoComplete="new-password" required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : activeTab === 'mechanic' ? 'Create mechanic' : 'Create worker'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Mechanics;
