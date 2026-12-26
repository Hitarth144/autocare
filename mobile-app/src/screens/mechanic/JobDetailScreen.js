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
import { useMechanicData } from '../../hooks/useMechanicData';
import { useTheme } from '../../context/ThemeContext';
import JobStatusBadge from '../../components/JobStatusBadge';
import { useAuth } from '../../context/AuthContext';
import { ensureJobInspection, fetchJobById, formatSupabaseError, startJob } from '../../services/supabaseData';

export default function JobDetailScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const vehicleId = route?.params?.vehicleId;
  const jobId = route?.params?.jobId;
  const routeJobStatus = route?.params?.jobStatus;
  const { vehicles, inspections: pastInspections, services, loading, error, refresh } = useMechanicData(vehicleId);
  const vehicle = vehicles.find((row) => row.id === vehicleId);
  const latestInsp = pastInspections[0] || null;
  const latestSrv = services[0] || null;
  const [jobStatus, setJobStatus] = useState(routeJobStatus || 'WAITING');
  const [jobLoading, setJobLoading] = useState(Boolean(jobId));
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    if (!jobId) {
      setJobLoading(false);
      return () => { active = false; };
    }
    fetchJobById(jobId).then((job) => {
      if (!active) return;
      if (!job) throw new Error('Job not found.');
      setJobStatus(
        job.status === 'assigned' ? 'WAITING'
          : job.status === 'in_progress' ? 'IN_PROGRESS'
          : job.status === 'ready' || job.status === 'delivered' ? 'COMPLETED'
          : String(job.status || 'WAITING').toUpperCase(),
      );
    }).catch((loadError) => {
      if (active) setActionError(formatSupabaseError(loadError));
    }).finally(() => {
      if (active) setJobLoading(false);
    });
    return () => { active = false; };
  }, [jobId]);

  if (!vehicle) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
        <View style={styles.emptyCenter}>
          <Text style={styles.errorText}>{loading || jobLoading ? 'Loading vehicle and job…' : error || 'Vehicle Not Found'}</Text>
          <TouchableOpacity style={styles.backBtn} onPress={error ? refresh : () => navigation.goBack()}>
            <Text style={styles.backBtnText}>Return to Today's Jobs</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isCompleted = jobStatus === 'COMPLETED';
  const isInProgress = jobStatus === 'IN_PROGRESS';

  const handleStartWorkflow = async () => {
    setActionError('');
    try {
      if (!jobId) throw new Error('This screen was opened without a job reference.');
      if (isCompleted) {
        navigation.navigate('JobWorkflow', {
          jobId,
          vehicleId: vehicle.id,
          draftId: latestInsp?.id,
          readOnly: true,
        });
        return;
      }
      if (routeJobStatus !== 'IN_PROGRESS' && !isInProgress) await startJob(jobId);
      const inspection = await ensureJobInspection({
        jobId,
        vehicleId: vehicle.id,
        mechanicId: user?.id,
      });
      navigation.navigate('JobWorkflow', {
        jobId,
        vehicleId: vehicle.id,
        draftId: inspection.id,
      });
    } catch (startError) {
      setActionError(formatSupabaseError(startError));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />

      {/* Top Bar with Back Button */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backTouch} onPress={() => navigation.goBack()}>
          <Text style={styles.backTouchText}>‹ Today's Jobs</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Job Assignment</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!!actionError && (
          <View style={styles.card}>
            <Text style={styles.errorText}>{actionError}</Text>
          </View>
        )}
        {/* Vehicle Header Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.regBadge}>
              <Text style={styles.regText}>{vehicle.regNumber}</Text>
            </View>
            <JobStatusBadge status={jobStatus} />
          </View>

          <Text style={styles.vehicleTitle}>
            {vehicle.manufacturer} {vehicle.model}
          </Text>
          <Text style={styles.vehicleSub}>
            {vehicle.year ? `${vehicle.year}` : ''}
          </Text>

          <View style={styles.specsRow}>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>ODOMETER</Text>
              <Text style={styles.specValue}>{vehicle.odometerKm != null ? `${vehicle.odometerKm.toLocaleString()} km` : '—'}</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>FUEL TYPE</Text>
              <Text style={styles.specValue}>—</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>MODEL YEAR</Text>
              <Text style={styles.specValue}>{vehicle.year || '—'}</Text>
            </View>
          </View>
        </View>

        {/* Customer Information Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>CUSTOMER ACCOUNT</Text>
          <View style={styles.customerRow}>
            <View>
              <Text style={styles.customerName}>Owner profile linked</Text>
            </View>
          </View>
        </View>

        {/* Assigned Work / Customer Complaint Card */}
        <View style={[styles.card, styles.workCard]}>
          <Text style={styles.workBoxLabel}>LATEST INSPECTION SUMMARY</Text>
          <Text style={styles.workDescription}>
            "{latestInsp?.summary || 'No inspection summary has been saved.'}"
          </Text>
          <View style={styles.assignmentMeta}>
            <Text style={styles.metaSmall}>Created: {latestInsp?.date ? new Date(latestInsp.date).toLocaleDateString() : 'No inspection yet'}</Text>
            <Text style={styles.metaSmall}>
              Record: <Text style={styles.priorityHighlight}>{latestInsp?.status || 'No inspection'}</Text>
            </Text>
          </View>
        </View>

        {/* Previous Vehicle History (Compact) */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>PREVIOUS VEHICLE INFORMATION</Text>
          <View style={styles.prevInfoRow}>
            <View style={styles.prevCol}>
              <Text style={styles.prevLabel}>Latest Health Score</Text>
              <Text style={[styles.prevValue, { color: latestInsp?.overallHealth >= 80 ? colors.successText : colors.warningText }]}>
                {latestInsp?.overallHealth ? `${latestInsp.overallHealth}/100` : 'None'}
              </Text>
            </View>
            <View style={styles.prevDivider} />
            <View style={styles.prevCol}>
              <Text style={styles.prevLabel}>Last Inspection</Text>
              <Text style={styles.prevValue}>
                {latestInsp?.date ? new Date(latestInsp.date).toLocaleDateString('en-IN') : 'None'}
              </Text>
            </View>
            <View style={styles.prevDivider} />
            <View style={styles.prevCol}>
              <Text style={styles.prevLabel}>Last Service</Text>
              <Text style={styles.prevValue}>
                {latestSrv?.serviceDate ? new Date(latestSrv.serviceDate).toLocaleDateString('en-IN') : 'None'}
              </Text>
            </View>
          </View>
        </View>

        {/* Primary Action Button (Start Job / Continue Job) */}
        <TouchableOpacity
          style={[styles.primaryActionBtn, isCompleted && styles.completedActionBtn]}
          activeOpacity={0.85}
          disabled={jobLoading}
          onPress={handleStartWorkflow}
        >
          <Text style={[styles.primaryActionText, isCompleted && { color: colors.textSecondary }]}>
            {isCompleted ? 'View Completed Workflow' : isInProgress ? 'Continue Job →' : 'Start Job →'}
          </Text>
        </TouchableOpacity>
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
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    backTouch: {
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    backTouchText: {
      fontSize: 14,
      color: colors.primaryLight,
      fontWeight: '700',
    },
    topBarTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    scroll: {
      padding: 16,
      paddingBottom: 40,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 16,
      marginBottom: 14,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    regBadge: {
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    regText: {
      fontFamily: 'monospace',
      fontWeight: '900',
      fontSize: 15,
      color: colors.text,
    },
    vehicleTitle: {
      fontSize: 20,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: -0.3,
    },
    vehicleSub: {
      fontSize: 13,
      color: colors.textMuted,
      marginTop: 2,
      marginBottom: 14,
    },
    specsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      padding: 10,
    },
    specItem: {
      alignItems: 'center',
      flex: 1,
    },
    specLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.textMuted,
      marginBottom: 2,
    },
    specValue: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.textSecondary,
      fontFamily: 'monospace',
    },
    sectionLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.textMuted,
      letterSpacing: 0.5,
      marginBottom: 10,
    },
    customerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    customerName: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    customerPhone: {
      fontSize: 13,
      color: colors.primaryLight,
      marginTop: 4,
      fontWeight: '600',
    },
    customerAddress: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 3,
    },
    workCard: {
      borderLeftWidth: 4,
      borderLeftColor: colors.warning,
    },
    workBoxLabel: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.warningText,
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    workDescription: {
      fontSize: 14,
      color: colors.text,
      lineHeight: 20,
      fontStyle: 'italic',
      fontWeight: '500',
    },
    assignmentMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.cardBorder,
    },
    metaSmall: {
      fontSize: 11,
      color: colors.textMuted,
    },
    priorityHighlight: {
      color: colors.warningText,
      fontWeight: '800',
    },
    prevInfoRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    prevCol: {
      alignItems: 'center',
      flex: 1,
    },
    prevLabel: {
      fontSize: 10,
      color: colors.textMuted,
      marginBottom: 4,
      textAlign: 'center',
    },
    prevValue: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.textSecondary,
    },
    prevDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.cardBorder,
    },
    primaryActionBtn: {
      minHeight: 54,
      backgroundColor: colors.success,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 8,
      shadowColor: colors.success,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      elevation: 4,
    },
    completedActionBtn: {
      backgroundColor: colors.surfaceMuted,
      shadowOpacity: 0,
      borderWidth: 1,
      borderColor: colors.border,
    },
    primaryActionText: {
      fontSize: 16,
      fontWeight: '900',
      color: '#ffffff',
      letterSpacing: 0.3,
    },
    emptyCenter: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    errorText: {
      fontSize: 16,
      color: colors.dangerText,
      fontWeight: '800',
      marginBottom: 12,
    },
    backBtn: {
      padding: 12,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 12,
    },
    backBtnText: {
      color: colors.primaryLight,
      fontWeight: '700',
    },
  });
