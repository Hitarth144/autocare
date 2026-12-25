import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useMechanicData } from '../../hooks/useMechanicData';
import JobStatusBadge from '../../components/JobStatusBadge';

export default function JobHistoryScreen({ navigation }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const mechanicId = user?.id?.slice(0, 8) || '';
  const [filter, setFilter] = useState('ALL'); // ALL, IN_PROGRESS, COMPLETED, DRAFTS
  const { vehicles, inspections, loading, error, refresh } = useMechanicData();
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const assignedJobs = inspections.map((row) => {
    const vehicle = vehicleById.get(row.vehicleId);
    return { id: row.vehicleId, inspectionId: row.id, regNumber: vehicle?.regNumber || 'Vehicle', manufacturer: vehicle?.manufacturer, model: vehicle?.model, year: vehicle?.year, jobStatus: row.status === 'approved' ? 'COMPLETED' : 'IN_PROGRESS', hasDraftInsp: row.status === 'draft', hasDraftService: false, workDescription: row.summary || 'Inspection record', assignedDate: row.date, latestHealthScore: row.overallHealth };
  });

  const filteredJobs = assignedJobs.filter((job) => {
    const status = (job.jobStatus || 'WAITING').toUpperCase();
    if (filter === 'COMPLETED') return status === 'COMPLETED';
    if (filter === 'IN_PROGRESS') return status === 'IN_PROGRESS' || status === 'IN PROGRESS';
    if (filter === 'DRAFTS') return job.hasDraftInsp || job.hasDraftService;
    return true;
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
      <View style={styles.header}>
        <Text style={styles.title}>Job History</Text>
        <Text style={styles.subtitle}>Completed assignments, drafts and service records</Text>

        {/* Filter Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[
            { id: 'ALL', label: 'All Jobs' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'IN_PROGRESS', label: 'In Progress' },
            { id: 'DRAFTS', label: 'Drafts' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.filterPill, filter === tab.id && styles.filterPillActive]}
              activeOpacity={0.8}
              onPress={() => setFilter(tab.id)}
            >
              <Text style={[styles.filterText, filter === tab.id && styles.filterTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading ? <Text style={styles.subtitle}>Loading inspection history…</Text> : null}
        {error ? <View><Text style={styles.subtitle}>{error}</Text><TouchableOpacity onPress={refresh}><Text style={styles.title}>Retry</Text></TouchableOpacity></View> : null}
        {filteredJobs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📜</Text>
            <Text style={styles.emptyTitle}>No records found</Text>
            <Text style={styles.emptySub}>
              {filter === 'ALL'
                ? 'No past vehicle history logged yet.'
                : `No jobs currently matching "${filter}".`}
            </Text>
          </View>
        ) : (
          filteredJobs.map((job) => {
            const isCompleted = (job.jobStatus || '').toUpperCase() === 'COMPLETED';
            const isDraft = job.hasDraftInsp || job.hasDraftService;

            return (
              <View key={job.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.regBadge}>
                    <Text style={styles.regText}>{job.regNumber}</Text>
                  </View>
                  <JobStatusBadge status={job.jobStatus} priority={job.priority} />
                </View>

                <Text style={styles.vehicleName}>
                  {job.manufacturer} {job.model}{job.year ? ` (${job.year})` : ''}
                </Text>

                <Text style={styles.ownerText}>
                  {job.ownerName ? <>Owner: <Text style={styles.ownerBold}>{job.ownerName}</Text></> : null}
                </Text>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>ASSIGNED WORK</Text>
                  <Text style={styles.infoText} numberOfLines={2}>
                    "{job.workDescription}"
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>📅 Date: {job.assignedDate ? new Date(job.assignedDate).toLocaleDateString() : '—'}</Text>
                  {job.latestHealthScore ? (
                    <Text style={styles.healthScoreText}>
                      Score: <Text style={{ color: colors.successText, fontWeight: '900' }}>{job.latestHealthScore}/100</Text>
                    </Text>
                  ) : null}
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('JobDetail', { vehicleId: job.id })}
                  >
                    <Text style={styles.detailsBtnText}>View Details</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.workflowBtn,
                      isCompleted ? styles.completedBtn : styles.activeWorkflowBtn,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('JobWorkflow', { vehicleId: job.id, draftId: job.inspectionId })}
                  >
                    <Text
                      style={[
                        styles.workflowBtnText,
                        isCompleted && { color: colors.textSecondary },
                      ]}
                    >
                      {isCompleted ? 'View Summary' : isDraft ? 'Resume Draft →' : 'Continue Job →'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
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
    header: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 10,
      backgroundColor: colors.navBg,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    title: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: -0.3,
    },
    subtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
      marginBottom: 12,
    },
    filterRow: {
      flexDirection: 'row',
      gap: 8,
    },
    filterPill: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 10,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    filterPillActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    filterText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textMuted,
    },
    filterTextActive: {
      color: colors.primaryLight,
      fontWeight: '800',
    },
    scroll: {
      padding: 16,
      paddingBottom: 90,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 16,
      marginBottom: 14,
    },
    cardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
      flexWrap: 'wrap',
      gap: 6,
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
      fontSize: 14,
      color: colors.text,
    },
    vehicleName: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 4,
    },
    ownerText: {
      fontSize: 12,
      color: colors.textMuted,
      marginBottom: 8,
    },
    ownerBold: {
      color: colors.textSecondary,
      fontWeight: '600',
    },
    infoBox: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      padding: 10,
      marginBottom: 10,
    },
    infoLabel: {
      fontSize: 9,
      fontWeight: '800',
      color: colors.warningText,
      marginBottom: 2,
    },
    infoText: {
      fontSize: 12,
      color: colors.textSecondary,
      fontStyle: 'italic',
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.cardBorder,
    },
    metaText: {
      fontSize: 11,
      color: colors.textMuted,
    },
    healthScoreText: {
      fontSize: 11,
      color: colors.textMuted,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    detailsBtn: {
      flex: 1,
      minHeight: 46,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    detailsBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    workflowBtn: {
      flex: 1.3,
      minHeight: 46,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    activeWorkflowBtn: {
      backgroundColor: colors.warning,
    },
    completedBtn: {
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    workflowBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.isDark ? '#090d16' : '#ffffff',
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
      marginTop: 30,
    },
    emptyIcon: {
      fontSize: 40,
      marginBottom: 12,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 4,
    },
    emptySub: {
      fontSize: 12,
      color: colors.textMuted,
      textAlign: 'center',
    },
  });
