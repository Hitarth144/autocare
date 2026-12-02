import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { dataStore } from '../../services/dataStore';
import { useTheme } from '../../context/ThemeContext';
import JobStatusBadge from '../../components/JobStatusBadge';

export default function JobDetailScreen({ route, navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const vehicleId = route?.params?.vehicleId;
  const vehicle = dataStore.getVehicleById(vehicleId);

  if (!vehicle) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
        <View style={styles.emptyCenter}>
          <Text style={styles.errorText}>Vehicle Not Found</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Return to Today's Jobs</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Fetch previous inspections and services
  const pastInspections = dataStore.getInspections({ vehicleId: vehicle.id });
  const latestInsp = pastInspections.find((i) => i.status !== 'VOIDED');
  const pastServices = dataStore.getServices({ vehicleId: vehicle.id });
  const latestSrv = pastServices.find((s) => s.status !== 'VOIDED');

  const isCompleted = (vehicle.jobStatus || '').toUpperCase() === 'COMPLETED';
  const isInProgress =
    (vehicle.jobStatus || '').toUpperCase() === 'IN_PROGRESS' ||
    (vehicle.jobStatus || '').toUpperCase() === 'IN PROGRESS';

  const handleStartWorkflow = () => {
    if (!isInProgress && !isCompleted) {
      dataStore.updateJobStatus(vehicle.id, 'IN_PROGRESS');
    }
    navigation.navigate('JobWorkflow', { vehicleId: vehicle.id });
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
        {/* Vehicle Header Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.regBadge}>
              <Text style={styles.regText}>{vehicle.regNumber}</Text>
            </View>
            <JobStatusBadge status={vehicle.jobStatus} priority={vehicle.priority} />
          </View>

          <Text style={styles.vehicleTitle}>
            {vehicle.manufacturer} {vehicle.model}
          </Text>
          <Text style={styles.vehicleSub}>
            {vehicle.variant ? `${vehicle.variant} · ` : ''}{vehicle.fuelType || 'Petrol'}{vehicle.year ? ` · ${vehicle.year}` : ''}
          </Text>

          <View style={styles.specsRow}>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>ODOMETER</Text>
              <Text style={styles.specValue}>{vehicle.odometerKm ? `${vehicle.odometerKm.toLocaleString()} km` : 'N/A'}</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>FUEL TYPE</Text>
              <Text style={styles.specValue}>{vehicle.fuelType || 'Petrol'}</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>MODEL YEAR</Text>
              <Text style={styles.specValue}>{vehicle.year || '2022'}</Text>
            </View>
          </View>
        </View>

        {/* Customer Information Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>CUSTOMER / OWNER</Text>
          <View style={styles.customerRow}>
            <View>
              <Text style={styles.customerName}>{vehicle.ownerName || 'Valued Customer'}</Text>
              <Text style={styles.customerPhone}>📱 {vehicle.ownerPhone || 'No contact phone'}</Text>
              {vehicle.ownerAddress ? (
                <Text style={styles.customerAddress}>📍 {vehicle.ownerAddress}</Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* Assigned Work / Customer Complaint Card */}
        <View style={[styles.card, styles.workCard]}>
          <Text style={styles.workBoxLabel}>ASSIGNED WORK / CUSTOMER COMPLAINT</Text>
          <Text style={styles.workDescription}>
            "{vehicle.workDescription || 'Multi-point inspection and diagnostic health check.'}"
          </Text>
          <View style={styles.assignmentMeta}>
            <Text style={styles.metaSmall}>Assigned: {vehicle.assignedDate || 'Today'}</Text>
            <Text style={styles.metaSmall}>
              Priority: <Text style={styles.priorityHighlight}>{vehicle.priority || 'NORMAL'}</Text>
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
