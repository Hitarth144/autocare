import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeQuickPill } from '../../components/ThemeToggle';
import { ensureJobInspection, fetchMechanicJobs, formatSupabaseError, startJob } from '../../services/supabaseData';
import JobCard from '../../components/JobCard';

export default function TodaysJobsScreen({ navigation }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const mechanicId = user?.id?.slice(0, 8) || '';
  const [assignedJobs, setAssignedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const jobs = await fetchMechanicJobs(user?.id);
      setAssignedJobs(jobs.map((job) => ({
        id: job.id,
        jobId: job.id,
        vehicleId: job.vehicle_id,
        inspectionId: null,
        regNumber: job.vehicle?.registration_number || 'Vehicle',
        manufacturer: job.vehicle?.make || '',
        model: job.vehicle?.model || '',
        year: job.vehicle?.year || null,
        odometerKm: job.vehicle?.odometer_km ?? null,
        jobStatus: job.status === 'assigned'
          ? 'WAITING'
          : job.status === 'in_progress'
          ? 'IN_PROGRESS'
          : job.status === 'ready' || job.status === 'delivered'
          ? 'COMPLETED'
          : job.status?.toUpperCase(),
        assignedDate: job.assigned_at ? new Date(job.assigned_at).toLocaleDateString() : new Date(job.created_at).toLocaleDateString(),
        workDescription: 'Vehicle inspection and service job',
        priority: 'NORMAL',
      })));
    } catch (loadError) {
      setError(formatSupabaseError(loadError));
      setAssignedJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [user?.id]);

  // Compute live summary statistics
  const totalAssigned = assignedJobs.length;
  const waitingCount = assignedJobs.filter((j) => j.jobStatus === 'WAITING').length;
  const inProgressCount = assignedJobs.filter(
    (j) => (j.jobStatus || '').toUpperCase() === 'IN_PROGRESS' || (j.jobStatus || '').toUpperCase() === 'IN PROGRESS'
  ).length;
  const completedCount = assignedJobs.filter((j) => (j.jobStatus || '').toUpperCase() === 'COMPLETED').length;

  const handleStartOrContinue = async (job) => {
    setError('');
    try {
      if (job.jobStatus === 'COMPLETED') {
        navigation.navigate('JobWorkflow', {
          jobId: job.jobId,
          vehicleId: job.vehicleId,
          readOnly: true,
        });
        return;
      }
      if (job.jobStatus !== 'IN_PROGRESS') await startJob(job.jobId);
      const inspection = await ensureJobInspection({
        jobId: job.jobId,
        vehicleId: job.vehicleId,
        mechanicId: user?.id,
      });
      await loadJobs();
      navigation.navigate('JobWorkflow', {
        jobId: job.jobId,
        vehicleId: job.vehicleId,
        draftId: inspection.id,
      });
    } catch (startError) {
      setError(formatSupabaseError(startError));
    }
  };

  const handleViewDetails = (job) => {
    navigation.navigate('JobDetail', { jobId: job.jobId, vehicleId: job.vehicleId, jobStatus: job.jobStatus });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
      {loading ? <Text style={styles.subtitle}>Loading jobs…</Text> : null}
      {error ? <View><Text style={styles.subtitle}>{error}</Text><TouchableOpacity onPress={loadJobs}><Text style={styles.title}>Retry</Text></TouchableOpacity></View> : null}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header Title, Theme Quick Pill & Tech Badge */}
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.title}>Today's Jobs</Text>
            <Text style={styles.subtitle}>Assigned vehicle jobs</Text>
          </View>
          <View style={styles.headerRight}>
            <ThemeQuickPill compact />
            <View style={styles.techPill}>
              <Text style={styles.techName}>🔧 {user?.name || 'Technician'}</Text>
              <Text style={styles.techCode}>#{mechanicId}</Text>
            </View>
          </View>
        </View>

        {/* KPI Compact Metric Summary Row */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryNum}>{totalAssigned}</Text>
            <Text style={styles.summaryLabel}>Total Today</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryNum, { color: colors.primaryLight }]}>{waitingCount}</Text>
            <Text style={styles.summaryLabel}>Drafts</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryNum, { color: colors.warningText }]}>{inProgressCount}</Text>
            <Text style={styles.summaryLabel}>In Progress</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryNum, { color: colors.successText }]}>{completedCount}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>
        </View>

        {/* Assigned Jobs List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Assigned Workload</Text>
          <Text style={styles.sectionCount}>
            {assignedJobs.length} {assignedJobs.length === 1 ? 'vehicle' : 'vehicles'}
          </Text>
        </View>

        {assignedJobs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🚗</Text>
            <Text style={styles.emptyTitle}>No jobs assigned for today</Text>
            <Text style={styles.emptySubtitle}>Your assigned vehicles will appear here.</Text>
          </View>
        ) : (
          assignedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onStartJob={handleStartOrContinue}
              onViewDetails={handleViewDetails}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      padding: 16,
      paddingBottom: 90,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 16,
      paddingTop: 8,
    },
    headerRight: {
      alignItems: 'flex-end',
      gap: 6,
    },
    title: {
      fontSize: 24,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: -0.5,
    },
    subtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
      fontWeight: '500',
    },
    techPill: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 5,
      alignItems: 'flex-end',
    },
    techName: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    techCode: {
      fontSize: 10,
      color: colors.primaryLight,
      fontWeight: '800',
      fontFamily: 'monospace',
    },
    summaryGrid: {
      flexDirection: 'row',
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      paddingVertical: 14,
      marginBottom: 20,
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    summaryCol: {
      alignItems: 'center',
      flex: 1,
    },
    summaryNum: {
      fontSize: 20,
      fontWeight: '900',
      color: colors.text,
      fontFamily: 'monospace',
    },
    summaryLabel: {
      fontSize: 10,
      color: colors.textMuted,
      fontWeight: '700',
      marginTop: 2,
      letterSpacing: 0.2,
    },
    summaryDivider: {
      width: 1,
      height: 26,
      backgroundColor: colors.cardBorder,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.2,
    },
    sectionCount: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '700',
      fontFamily: 'monospace',
    },
    emptyContainer: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderStyle: 'dashed',
      padding: 40,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 20,
    },
    emptyIcon: {
      fontSize: 42,
      marginBottom: 12,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 4,
    },
    emptySubtitle: {
      fontSize: 12,
      color: colors.textMuted,
      textAlign: 'center',
    },
  });
