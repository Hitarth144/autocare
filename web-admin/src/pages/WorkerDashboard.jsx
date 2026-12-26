import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wrench, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchAllJobs } from '../services/supabaseData';
import { Button, Card, DataTable, ErrorState, PageHeader } from '../components/UI';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

const WorkerDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const allJobs = await fetchAllJobs();
      setJobs(allJobs.filter((job) => job.worker?.id === user?.id || job.worker_id === user?.id));
    } catch (loadError) {
      setError(loadError.message || 'Could not load worker jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [user?.id]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const columns = [
    { key: 'registration', label: 'Vehicle', render: (job) => job.vehicle?.registration_number || '—' },
    { key: 'customer', label: 'Customer', render: (job) => job.customer?.full_name || job.customer?.email || '—' },
    { key: 'status', label: 'Status', render: (job) => job.status || '—' },
    { key: 'created_at', label: 'Created', render: (job) => formatDate(job.created_at) },
  ];

  return (
    <div className="min-h-screen bg-app px-4 py-6 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1280px] space-y-6">
        <PageHeader
          title="Worker dashboard"
          subtitle="Assigned jobs and vehicle work."
          icon={Wrench}
          actions={
            <>
              <Button variant="secondary" onClick={loadJobs} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="secondary" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </>
          }
        />
        {error && <ErrorState message={error} onRetry={loadJobs} />}
        <Card>
          <DataTable
            columns={columns}
            rows={jobs}
            loading={loading}
            emptyTitle="No assigned jobs"
            emptyDescription="Assigned vehicle jobs will appear here."
          />
        </Card>
      </div>
    </div>
  );
};

export default WorkerDashboard;
