import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';
import { useAuth } from '../../context/AuthContext';
import { AppIcon, IconButton } from '../../components/ui';

export default function VehicleProfileScreen({ route, navigation }) {
  const vehicleId = route?.params?.vehicleId;
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('Overview'); // 'Overview' | 'Inspections' | 'Services' | 'Findings' | 'Details'
  const [, setRefreshKey] = useState(0);

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');

  // Selected Detail Modals
  const [selectedInspection, setSelectedInspection] = useState(null);
  const [selectedService, setSelectedService] = useState(null);

  // Amend & Void Modals
  const [showAmendModal, setShowAmendModal] = useState(false);
  const [amendReason, setAmendReason] = useState('');
  const [showVoidInspModal, setShowVoidInspModal] = useState(false);
  const [voidInspReason, setVoidInspReason] = useState('');

  const [showVoidSrvModal, setShowVoidSrvModal] = useState(false);
  const [voidSrvReason, setVoidSrvReason] = useState('');

  // Edit Vehicle Form State
  const [editForm, setEditForm] = useState({
    odometerKm: '',
    variant: '',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
    ownerAddress: '',
  });

  useEffect(() => {
    const unsubscribe = dataStore.subscribe(() => {
      setRefreshKey((k) => k + 1);
    });
    return unsubscribe;
  }, []);

  const vehicle = dataStore.getVehicleById(vehicleId);

  useEffect(() => {
    if (vehicle) {
      setEditForm({
        odometerKm: String(vehicle.odometerKm || ''),
        variant: vehicle.variant || '',
        ownerName: vehicle.ownerName || '',
        ownerPhone: vehicle.ownerPhone || '',
        ownerEmail: vehicle.ownerEmail || '',
        ownerAddress: vehicle.ownerAddress || '',
      });
    }
  }, [vehicle?.id, vehicle?.odometerKm]);

  if (!vehicle) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Vehicle Not Found</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate('VehicleSearch')}
        >
          <Text style={styles.backBtnText}>Return to Vehicle Search</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Load records for this vehicle
  const inspections = dataStore.getInspections({ vehicleId: vehicle.id });
  const services = dataStore.getServices({ vehicleId: vehicle.id });

  // Latest inspection & service
  const latestInspection = inspections.find((i) => i.status !== 'VOIDED');
  const latestService = services.find((s) => s.status !== 'VOIDED');

  // Aggregated active safety alerts & recommendations
  const activeAlerts = [];
  const activeRecommendations = [];

  inspections.forEach((insp) => {
    if (insp.status !== 'VOIDED') {
      if (insp.alerts && Array.isArray(insp.alerts)) {
        activeAlerts.push(...insp.alerts);
      }
      if (insp.recommendations && Array.isArray(insp.recommendations)) {
        activeRecommendations.push(...insp.recommendations);
      }
    }
  });

  // Handle Edit Vehicle
  const handleSaveEdit = () => {
    try {
      const newOdo = parseInt(editForm.odometerKm, 10);
      if (isNaN(newOdo) || newOdo < vehicle.odometerKm) {
        Alert.alert('Invalid Odometer', `New odometer reading cannot be less than ${vehicle.odometerKm} km.`);
        return;
      }
      dataStore.updateVehicle(
        vehicle.id,
        {
          odometerKm: newOdo,
          variant: editForm.variant.trim(),
          ownerName: editForm.ownerName.trim(),
          ownerPhone: editForm.ownerPhone.trim(),
          ownerEmail: editForm.ownerEmail.trim(),
          ownerAddress: editForm.ownerAddress.trim(),
        },
        { id: user?.mechanicId || '1001', name: user?.name || 'Mechanic' }
      );
      setShowEditModal(false);
      Alert.alert('Success', 'Vehicle profile updated successfully.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Handle Archive Vehicle
  const handleArchive = () => {
    if (!archiveReason.trim()) {
      Alert.alert('Reason Required', 'Please provide an archiving reason (e.g. Scrapped, Decommissioned, Transferred).');
      return;
    }
    try {
      dataStore.archiveVehicle(vehicle.id, archiveReason, {
        id: user?.mechanicId || '1001',
        name: user?.name || 'Mechanic',
      });
      setShowArchiveModal(false);
      setArchiveReason('');
      Alert.alert('Archived', 'Vehicle has been archived. All historical records remain safely intact.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Handle Void Inspection
  const handleVoidInspection = () => {
    if (!voidInspReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a reason for voiding this inspection.');
      return;
    }
    try {
      dataStore.voidInspection(selectedInspection.id, voidInspReason, {
        id: user?.mechanicId || '1001',
        name: user?.name || 'Mechanic',
      });
      setShowVoidInspModal(false);
      setSelectedInspection(null);
      setVoidInspReason('');
      Alert.alert('Success', 'Inspection record marked as VOIDED.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // Handle Void Service
  const handleVoidService = () => {
    if (!voidSrvReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a reason for voiding this service record.');
      return;
    }
    try {
      dataStore.voidService(selectedService.id, voidSrvReason, {
        id: user?.mechanicId || '1001',
        name: user?.name || 'Mechanic',
      });
      setShowVoidSrvModal(false);
      setSelectedService(null);
      setVoidSrvReason('');
      Alert.alert('Success', 'Service record marked as VOIDED.');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backTouch}
          onPress={() => navigation.navigate('VehicleSearch')}
        >
          <Text style={styles.backTouchText}>‹ Search</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Vehicle Profile</Text>
        <TouchableOpacity
          style={styles.editHeaderTouch}
          onPress={() => setShowEditModal(true)}
        >
          <Text style={styles.editHeaderText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
        {/* Main Vehicle Header Card */}
        <View style={styles.vehicleHeaderCard}>
          <View style={styles.cardTopRow}>
            <View>
              <View style={styles.regBadge}>
                <Text style={styles.regBadgeText}>{vehicle.regNumber}</Text>
              </View>
              <Text style={styles.modelNameText}>
                {vehicle.manufacturer} {vehicle.model}
              </Text>
              <Text style={styles.variantYearText}>
                {vehicle.variant ? `${vehicle.variant} • ` : ''}
                {vehicle.year} • {vehicle.fuelType}
              </Text>
            </View>

            {vehicle.isArchived && (
              <View style={styles.archivedBadge}>
                <Text style={styles.archivedBadgeText}>ARCHIVED</Text>
              </View>
            )}
          </View>

          {/* Key Metrics Strip */}
          <View style={styles.metricGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Odometer</Text>
              <Text style={styles.metricValue}>{vehicle.odometerKm.toLocaleString()} km</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Health Score</Text>
              <Text
                style={[
                  styles.metricValue,
                  {
                    color:
                      latestInspection?.overallHealth >= 80
                        ? colors.success
                        : latestInspection?.overallHealth >= 50
                        ? colors.warning
                        : latestInspection?.overallHealth != null
                        ? colors.danger
                        : colors.textMuted,
                  },
                ]}
              >
                {latestInspection?.overallHealth != null
                  ? `${latestInspection.overallHealth}/100`
                  : 'N/A'}
              </Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Coverage</Text>
              <Text style={styles.metricValue}>
                {latestInspection?.coverage ? `${latestInspection.coverage}%` : '0%'}
              </Text>
            </View>
          </View>

          {/* Customer / Owner Info Row */}
          <View style={styles.ownerRow}>
            <Text style={styles.ownerTitle}>Owner: </Text>
            <Text style={styles.ownerValue}>
              {vehicle.ownerName} ({vehicle.ownerPhone})
            </Text>
          </View>
        </View>

        {/* Quick Action Buttons */}
        <View style={styles.actionButtonBar}>
          <TouchableOpacity
            style={[styles.primaryActionBtn, vehicle.isArchived && styles.disabledBtn]}
            disabled={vehicle.isArchived}
            onPress={() =>
              navigation.navigate('InspectionWizard', {
                vehicleId: vehicle.id,
              })
            }
          >
            <AppIcon name="clipboard-check-outline" size={20} color={colors.white} />
            <Text style={styles.actionBtnText}>Start Inspection</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryActionBtn, vehicle.isArchived && styles.disabledBtn]}
            disabled={vehicle.isArchived}
            onPress={() =>
              navigation.navigate('AddService', {
                vehicleId: vehicle.id,
              })
            }
          >
            <AppIcon name="wrench-outline" size={20} color={colors.primary} />
            <Text style={styles.secondaryActionText}>Add Service</Text>
          </TouchableOpacity>
        </View>

        {/* Critical Safety Hazard Warning Banner */}
        {activeAlerts.length > 0 && (
          <View style={styles.criticalAlertBanner}>
            <AppIcon name="alert-circle-outline" size={20} color={colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={styles.criticalBannerTitle}>
                {activeAlerts.length} Critical Safety {activeAlerts.length === 1 ? 'Alert' : 'Alerts'}
              </Text>
              <Text style={styles.criticalBannerSubtitle}>
                {activeAlerts[0].title}
              </Text>
            </View>
          </View>
        )}

        {/* Navigation Tabs */}
        <View style={styles.tabBar}>
          {['Overview', 'Inspections', 'Services', 'Findings', 'Details'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabItem, activeTab === tab && styles.tabItemActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'Overview' && (
          <View style={styles.tabContent}>
            {/* Quick Summary Cards */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryCount}>{inspections.length}</Text>
                <Text style={styles.summaryLabel}>Total Inspections</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryCount}>{services.length}</Text>
                <Text style={styles.summaryLabel}>Service Records</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={[styles.summaryCount, { color: colors.danger }]}>
                  {activeAlerts.length}
                </Text>
                <Text style={styles.summaryLabel}>Active Alerts</Text>
              </View>
            </View>

            {/* Latest Inspection Card */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Latest Inspection</Text>
              {latestInspection && (
                <TouchableOpacity onPress={() => setSelectedInspection(latestInspection)}>
                  <Text style={styles.viewMoreText}>View Report ›</Text>
                </TouchableOpacity>
              )}
            </View>

            {latestInspection ? (
              <TouchableOpacity
                style={styles.cardItem}
                onPress={() => setSelectedInspection(latestInspection)}
              >
                <View style={styles.cardItemHeader}>
                  <View>
                    <Text style={styles.cardItemDate}>
                      {new Date(latestInspection.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                    <Text style={styles.cardItemSub}>
                      Inspector: {latestInspection.mechanicName} (#{latestInspection.mechanicId})
                    </Text>
                  </View>
                  <View style={getStatusBadgeStyle(latestInspection.status)}>
                    <Text style={styles.badgeText}>{latestInspection.status}</Text>
                  </View>
                </View>

                <View style={styles.cardMetricsRow}>
                  <Text style={styles.cardMetricText}>
                    Odo: <Text style={styles.whiteBold}>{latestInspection.odometerKm} km</Text>
                  </Text>
                  <Text style={styles.cardMetricText}>
                    Coverage: <Text style={styles.whiteBold}>{latestInspection.coverage}%</Text>
                  </Text>
                  <Text style={styles.cardMetricText}>
                    Health:{' '}
                    <Text
                      style={{
                        fontWeight: '700',
                        color:
                          latestInspection.overallHealth >= 80
                            ? colors.success
                            : colors.warning,
                      }}
                    >
                      {latestInspection.overallHealth != null
                        ? `${latestInspection.overallHealth}/100`
                        : 'N/A'}
                    </Text>
                  </Text>
                </View>

                {latestInspection.notes ? (
                  <Text style={styles.cardNotes} numberOfLines={2}>
                    "{latestInspection.notes}"
                  </Text>
                ) : null}
              </TouchableOpacity>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No inspection recorded yet.</Text>
              </View>
            )}

            {/* Latest Service Card */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Latest Service</Text>
              {latestService && (
                <TouchableOpacity onPress={() => setSelectedService(latestService)}>
                  <Text style={styles.viewMoreText}>View Bill ›</Text>
                </TouchableOpacity>
              )}
            </View>

            {latestService ? (
              <TouchableOpacity
                style={styles.cardItem}
                onPress={() => setSelectedService(latestService)}
              >
                <View style={styles.cardItemHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceNameText}>{latestService.serviceType}</Text>
                    <Text style={styles.cardItemSub}>
                      {new Date(latestService.serviceDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      • {latestService.odometerKm} km
                    </Text>
                  </View>
                  <View style={getStatusBadgeStyle(latestService.status)}>
                    <Text style={styles.badgeText}>{latestService.status}</Text>
                  </View>
                </View>

                <Text style={styles.serviceWorkDesc} numberOfLines={2}>
                  {latestService.workPerformed}
                </Text>

                <View style={styles.costRow}>
                  <Text style={styles.partsCountText}>
                    {latestService.parts ? latestService.parts.length : 0} Parts Installed
                  </Text>
                  <Text style={styles.totalPriceText}>
                    Total: ₹{latestService.totalCost.toLocaleString()}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No service history recorded yet.</Text>
              </View>
            )}
          </View>
        )}

        {/* TAB 2: INSPECTION HISTORY */}
        {activeTab === 'Inspections' && (
          <View style={styles.tabContent}>
            <View style={styles.historyTopBar}>
              <Text style={styles.sectionTitle}>
                All Inspections ({inspections.length})
              </Text>
              <TouchableOpacity
                style={styles.smallActionBtn}
                onPress={() =>
                  navigation.navigate('InspectionWizard', { vehicleId: vehicle.id })
                }
              >
                <Text style={styles.smallActionBtnText}>+ New</Text>
              </TouchableOpacity>
            </View>

            {inspections.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No inspections recorded for this vehicle.</Text>
              </View>
            ) : (
              inspections.map((insp) => (
                <TouchableOpacity
                  key={insp.id}
                  style={styles.cardItem}
                  onPress={() => setSelectedInspection(insp)}
                >
                  <View style={styles.cardItemHeader}>
                    <View>
                      <Text style={styles.cardItemDate}>
                        {new Date(insp.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </Text>
                      <Text style={styles.cardItemSub}>
                        {insp.mechanicName} • Odo: {insp.odometerKm} km
                      </Text>
                    </View>
                    <View style={getStatusBadgeStyle(insp.status)}>
                      <Text style={styles.badgeText}>{insp.status}</Text>
                    </View>
                  </View>

                  <View style={styles.cardMetricsRow}>
                    <Text style={styles.cardMetricText}>
                      Coverage: <Text style={styles.whiteBold}>{insp.coverage}%</Text>
                    </Text>
                    <Text style={styles.cardMetricText}>
                      Health:{' '}
                      <Text
                        style={{
                          fontWeight: '700',
                          color:
                            insp.overallHealth >= 80
                              ? colors.success
                              : insp.overallHealth >= 50
                              ? colors.warning
                              : insp.overallHealth != null
                              ? colors.danger
                              : colors.textMuted,
                        }}
                      >
                        {insp.overallHealth != null ? `${insp.overallHealth}/100` : 'Incomplete'}
                      </Text>
                    </Text>
                    {insp.alerts && insp.alerts.length > 0 && (
                      <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12 }}>
                        {insp.alerts.length} Alert
                      </Text>
                    )}
                  </View>

                  {insp.status === 'DRAFT' && (
                    <TouchableOpacity
                      style={styles.resumeDraftBtn}
                      onPress={() =>
                        navigation.navigate('InspectionWizard', {
                          vehicleId: vehicle.id,
                          draftId: insp.id,
                        })
                      }
                    >
                      <Text style={styles.resumeDraftText}>Resume Draft →</Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* TAB 3: SERVICE HISTORY */}
        {activeTab === 'Services' && (
          <View style={styles.tabContent}>
            <View style={styles.historyTopBar}>
              <Text style={styles.sectionTitle}>
                Service Records ({services.length})
              </Text>
              <TouchableOpacity
                style={styles.smallActionBtn}
                onPress={() =>
                  navigation.navigate('AddService', { vehicleId: vehicle.id })
                }
              >
                <Text style={styles.smallActionBtnText}>+ Add Service</Text>
              </TouchableOpacity>
            </View>

            {services.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No services logged for this vehicle.</Text>
              </View>
            ) : (
              services.map((srv) => (
                <TouchableOpacity
                  key={srv.id}
                  style={styles.cardItem}
                  onPress={() => setSelectedService(srv)}
                >
                  <View style={styles.cardItemHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.serviceNameText}>{srv.serviceType}</Text>
                      <Text style={styles.cardItemSub}>
                        {new Date(srv.serviceDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        • Odo: {srv.odometerKm} km
                      </Text>
                    </View>
                    <View style={getStatusBadgeStyle(srv.status)}>
                      <Text style={styles.badgeText}>{srv.status}</Text>
                    </View>
                  </View>

                  <Text style={styles.serviceWorkDesc} numberOfLines={2}>
                    {srv.workPerformed}
                  </Text>

                  <View style={styles.costRow}>
                    <Text style={styles.partsCountText}>
                      Parts: ₹{srv.partsCost} | Labour: ₹{srv.labourCost}
                    </Text>
                    <Text style={styles.totalPriceText}>
                      Total: ₹{srv.totalCost.toLocaleString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* TAB 4: FINDINGS & ALERTS */}
        {activeTab === 'Findings' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Critical Safety Hazards</Text>
            {activeAlerts.length === 0 ? (
              <View style={styles.cleanStateCard}>
                <AppIcon name="shield-check-outline" size={27} color={colors.success} />
                <Text style={styles.cleanStateText}>No active critical safety hazards detected.</Text>
              </View>
            ) : (
              activeAlerts.map((alt, idx) => (
                <View key={idx} style={styles.alertCard}>
                  <View style={styles.alertHeaderRow}>
                    <Text style={styles.alertComponentBadge}>{alt.component}</Text>
                    <Text style={styles.alertSeverityBadge}>CRITICAL</Text>
                  </View>
                  <Text style={styles.alertTitle}>{alt.title}</Text>
                  <Text style={styles.alertDesc}>{alt.description}</Text>
                  <View style={styles.actionReqBox}>
                    <Text style={styles.actionReqLabel}>Action Required:</Text>
                    <Text style={styles.actionReqText}>{alt.actionRequired}</Text>
                  </View>
                </View>
              ))
            )}

            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
              Maintenance Recommendations
            </Text>
            {activeRecommendations.length === 0 ? (
              <View style={styles.cleanStateCard}>
                <Text style={styles.cleanStateText}>No pending maintenance recommendations.</Text>
              </View>
            ) : (
              activeRecommendations.map((rec, idx) => (
                <View key={idx} style={styles.recCard}>
                  <View style={styles.recHeaderRow}>
                    <Text style={styles.recComponentBadge}>{rec.component}</Text>
                    <Text style={styles.recPriorityBadge}>{rec.priority} PRIORITY</Text>
                  </View>
                  <Text style={styles.recAction}>{rec.recommendedAction}</Text>
                  <Text style={styles.recFinding}>Finding: {rec.detectedFinding}</Text>
                  <Text style={styles.recTimeframe}>Recommended: {rec.timeframe}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {/* TAB 5: VEHICLE DETAILS */}
        {activeTab === 'Details' && (
          <View style={styles.tabContent}>
            <View style={styles.detailsCard}>
              <Text style={styles.detailsSectionTitle}>Vehicle Specifications</Text>

              <DetailRow label="Registration" value={vehicle.regNumber} />
              <DetailRow label="Manufacturer" value={vehicle.manufacturer} />
              <DetailRow label="Model" value={vehicle.model} />
              <DetailRow label="Variant / Trim" value={vehicle.variant || 'Standard'} />
              <DetailRow label="Model Year" value={String(vehicle.year)} />
              <DetailRow label="Fuel Type" value={vehicle.fuelType} />
              <DetailRow label="Current Odometer" value={`${vehicle.odometerKm.toLocaleString()} km`} />
              <DetailRow label="Status" value={vehicle.isArchived ? 'ARCHIVED' : 'ACTIVE'} />

              {vehicle.isArchived && (
                <DetailRow label="Archived Reason" value={vehicle.archiveReason || 'None'} />
              )}
            </View>

            <View style={[styles.detailsCard, { marginTop: 16 }]}>
              <Text style={styles.detailsSectionTitle}>Customer & Ownership</Text>

              <DetailRow label="Owner Name" value={vehicle.ownerName} />
              <DetailRow label="Owner ID" value={vehicle.ownerId} />
              <DetailRow label="Contact Phone" value={vehicle.ownerPhone} />
              <DetailRow label="Contact Email" value={vehicle.ownerEmail || 'Not Provided'} />
              <DetailRow label="Registered Address" value={vehicle.ownerAddress || 'Not Provided'} />
              <DetailRow
                label="Registered On"
                value={new Date(vehicle.createdAt).toLocaleDateString('en-IN')}
              />
            </View>

            {/* Danger Zone: Archive */}
            <View style={styles.dangerZoneCard}>
              <Text style={styles.dangerZoneTitle}>Vehicle Lifecycle Management</Text>
              <Text style={styles.dangerZoneDesc}>
                Archiving removes this vehicle from active search while preserving all inspection and service records for legal and audit compliance.
              </Text>
              {!vehicle.isArchived ? (
                <TouchableOpacity
                  style={styles.archiveVehicleBtn}
                  onPress={() => setShowArchiveModal(true)}
                >
                  <Text style={styles.archiveVehicleBtnText}>Archive This Vehicle</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.alreadyArchivedText}>
                  This vehicle is currently archived.
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* MODAL 1: EDIT VEHICLE */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Vehicle Profile</Text>
            <ScrollView style={{ maxHeight: 400 }}>
              <Text style={styles.inputLabel}>Current Odometer (km)</Text>
              <TextInput
                style={styles.input}
                value={editForm.odometerKm}
                onChangeText={(t) => setEditForm((f) => ({ ...f, odometerKm: t }))}
                keyboardType="numeric"
                placeholder="Current km reading"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Variant / Trim</Text>
              <TextInput
                style={styles.input}
                value={editForm.variant}
                onChangeText={(t) => setEditForm((f) => ({ ...f, variant: t }))}
                placeholder="e.g. SX(O) Turbo"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Owner Name</Text>
              <TextInput
                style={styles.input}
                value={editForm.ownerName}
                onChangeText={(t) => setEditForm((f) => ({ ...f, ownerName: t }))}
                placeholder="Full Name"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Owner Phone</Text>
              <TextInput
                style={styles.input}
                value={editForm.ownerPhone}
                onChangeText={(t) => setEditForm((f) => ({ ...f, ownerPhone: t }))}
                keyboardType="phone-pad"
                placeholder="10-digit mobile"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Owner Email</Text>
              <TextInput
                style={styles.input}
                value={editForm.ownerEmail}
                onChangeText={(t) => setEditForm((f) => ({ ...f, ownerEmail: t }))}
                keyboardType="email-address"
                placeholder="email@example.com"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Owner Address</Text>
              <TextInput
                style={styles.input}
                value={editForm.ownerAddress}
                onChangeText={(t) => setEditForm((f) => ({ ...f, ownerAddress: t }))}
                placeholder="City / Area"
                placeholderTextColor={colors.textMuted}
              />
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveEdit}>
                <Text style={styles.modalSaveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: ARCHIVE VEHICLE */}
      <Modal visible={showArchiveModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Archive Vehicle</Text>
            <Text style={styles.modalSub}>
              Are you sure you want to archive {vehicle.regNumber}? All existing records will remain safely preserved in the audit database.
            </Text>

            <Text style={styles.inputLabel}>Reason for Archiving *</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              value={archiveReason}
              onChangeText={setArchiveReason}
              placeholder="e.g. Sold to other owner, Total loss / Scrapped, Moved city"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowArchiveModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalDangerBtn} onPress={handleArchive}>
                <Text style={styles.modalSaveText}>Confirm Archive</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 3: VIEW INSPECTION REPORT DETAIL */}
      {selectedInspection && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.detailModalHeader}>
                <View>
                  <Text style={styles.modalTitle}>Inspection Report</Text>
                  <Text style={styles.modalSub}>
                    {selectedInspection.id} • {selectedInspection.status}
                  </Text>
                </View>
                <IconButton name="close" accessibilityLabel="Close inspection record" onPress={() => setSelectedInspection(null)} />
              </View>

              <ScrollView style={{ marginTop: 8 }}>
                {/* Score Summary */}
                <View style={styles.detailSummaryBox}>
                  <View style={styles.detailSummaryItem}>
                    <Text style={styles.detailSummaryLabel}>Health Score</Text>
                    <Text style={styles.detailSummaryVal}>
                      {selectedInspection.overallHealth != null
                        ? `${selectedInspection.overallHealth}/100`
                        : 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.detailSummaryItem}>
                    <Text style={styles.detailSummaryLabel}>Coverage</Text>
                    <Text style={styles.detailSummaryVal}>{selectedInspection.coverage}%</Text>
                  </View>
                  <View style={styles.detailSummaryItem}>
                    <Text style={styles.detailSummaryLabel}>Odometer</Text>
                    <Text style={styles.detailSummaryVal}>{selectedInspection.odometerKm} km</Text>
                  </View>
                </View>

                {/* 8 Component Score Table */}
                <Text style={[styles.sectionTitle, { marginTop: 12, marginBottom: 8 }]}>
                  8 Inspection Systems
                </Text>
                {selectedInspection.components?.map((comp, i) => (
                  <View key={i} style={styles.compDetailRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.compDetailName}>{comp.name}</Text>
                      {comp.readings ? (
                        <Text style={styles.compDetailReadings}>
                          {JSON.stringify(comp.readings).replace(/["{}]/g, ' ')}
                        </Text>
                      ) : (
                        <Text style={styles.notInspectedText}>Not Inspected</Text>
                      )}
                    </View>
                    <View style={styles.compStatusTag}>
                      <Text
                        style={{
                          fontWeight: '700',
                          fontSize: 12,
                          color:
                            comp.status === 'GOOD'
                              ? colors.success
                              : comp.status === 'WARNING'
                              ? colors.warning
                              : comp.status === 'CRITICAL'
                              ? colors.danger
                              : colors.textMuted,
                        }}
                      >
                        {comp.status} {comp.score != null ? `(${comp.score})` : ''}
                      </Text>
                    </View>
                  </View>
                ))}

                {/* Mechanic Notes */}
                {selectedInspection.notes ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.inputLabel}>Mechanic Observations:</Text>
                    <Text style={styles.observationBox}>{selectedInspection.notes}</Text>
                  </View>
                ) : null}

                {/* Amendment Tracking */}
                {selectedInspection.amendedFromId && (
                  <View style={styles.amendNoticeBox}>
                    <Text style={styles.amendNoticeText}>
                      Amended from #{selectedInspection.amendedFromId}
                    </Text>
                    <Text style={styles.amendReasonText}>
                      Reason: {selectedInspection.amendReason}
                    </Text>
                  </View>
                )}

                {selectedInspection.status === 'VOIDED' && (
                  <View style={styles.voidNoticeBox}>
                    <Text style={styles.voidNoticeText}>
                      VOIDED: {selectedInspection.voidReason}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Action Buttons for Finalized Inspection: Amend or Void */}
              {selectedInspection.status === 'FINALIZED' && (
                <View style={[styles.modalBtnRow, { marginTop: 12 }]}>
                  <TouchableOpacity
                    style={styles.voidBtn}
                    onPress={() => setShowVoidInspModal(true)}
                  >
                    <Text style={styles.voidBtnText}>Void Record</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.amendBtn}
                    onPress={() => {
                      setSelectedInspection(null);
                      navigation.navigate('InspectionWizard', {
                        vehicleId: vehicle.id,
                        amendedFromId: selectedInspection.id,
                      });
                    }}
                  >
                    <Text style={styles.amendBtnText}>Amend Inspection</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* MODAL 4: VIEW SERVICE RECORD DETAIL */}
      {selectedService && (
        <Modal visible={true} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.detailModalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedService.serviceType}</Text>
                  <Text style={styles.modalSub}>
                    #{selectedService.id} • {selectedService.status}
                  </Text>
                </View>
                <IconButton name="close" accessibilityLabel="Close service record" onPress={() => setSelectedService(null)} />
              </View>

              <ScrollView style={{ marginTop: 8 }}>
                <Text style={styles.serviceWorkDescBold}>Work Performed:</Text>
                <Text style={styles.workBox}>{selectedService.workPerformed}</Text>

                {/* Parts Itemized Table */}
                <Text style={[styles.sectionTitle, { marginTop: 14, marginBottom: 6 }]}>
                  Parts Installed ({selectedService.parts?.length || 0})
                </Text>

                {selectedService.parts?.map((p, idx) => (
                  <View key={idx} style={styles.partItemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.partName}>{p.partName}</Text>
                      {p.partNumber ? (
                        <Text style={styles.partNum}>PN: {p.partNumber}</Text>
                      ) : null}
                      <Text style={styles.partQtyUnit}>
                        Qty: {p.quantity} × ₹{p.unitCost}
                      </Text>
                    </View>
                    <Text style={styles.partLineTotal}>₹{p.lineTotal.toLocaleString()}</Text>
                  </View>
                ))}

                {/* Financial Summary */}
                <View style={styles.billSummaryBox}>
                  <View style={styles.billRow}>
                    <Text style={styles.billLabel}>Parts Subtotal:</Text>
                    <Text style={styles.billVal}>₹{selectedService.partsCost.toLocaleString()}</Text>
                  </View>
                  <View style={styles.billRow}>
                    <Text style={styles.billLabel}>Labour Charges:</Text>
                    <Text style={styles.billVal}>₹{selectedService.labourCost.toLocaleString()}</Text>
                  </View>
                  <View style={styles.billDivider} />
                  <View style={styles.billRow}>
                    <Text style={styles.grandTotalLabel}>Grand Total:</Text>
                    <Text style={styles.grandTotalVal}>
                      ₹{selectedService.totalCost.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {selectedService.remarks ? (
                  <View style={{ marginTop: 10 }}>
                    <Text style={styles.inputLabel}>Mechanic Remarks:</Text>
                    <Text style={styles.workBox}>{selectedService.remarks}</Text>
                  </View>
                ) : null}

                {selectedService.status === 'VOIDED' && (
                  <View style={styles.voidNoticeBox}>
                    <Text style={styles.voidNoticeText}>
                      VOIDED: {selectedService.voidReason}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Action Buttons for Finalized Service: Void or Correct */}
              {selectedService.status === 'FINALIZED' && (
                <View style={[styles.modalBtnRow, { marginTop: 12 }]}>
                  <TouchableOpacity
                    style={styles.voidBtn}
                    onPress={() => setShowVoidSrvModal(true)}
                  >
                    <Text style={styles.voidBtnText}>Void Record</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.amendBtn}
                    onPress={() => {
                      setSelectedService(null);
                      navigation.navigate('AddService', {
                        vehicleId: vehicle.id,
                        correctedFromId: selectedService.id,
                      });
                    }}
                  >
                    <Text style={styles.amendBtnText}>Correct Service</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* MODAL 5: VOID INSPECTION REASON */}
      <Modal visible={showVoidInspModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Void Inspection</Text>
            <Text style={styles.modalSub}>
              Please provide the official reason for voiding this record. This action is logged permanently in the audit trail.
            </Text>

            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              value={voidInspReason}
              onChangeText={setVoidInspReason}
              placeholder="e.g. Duplicate entry, Wrong vehicle selected by error"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowVoidInspModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalDangerBtn} onPress={handleVoidInspection}>
                <Text style={styles.modalSaveText}>Void Record</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 6: VOID SERVICE REASON */}
      <Modal visible={showVoidSrvModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Void Service Record</Text>
            <Text style={styles.modalSub}>
              Please provide the official reason for voiding this service record.
            </Text>

            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              value={voidSrvReason}
              onChangeText={setVoidSrvReason}
              placeholder="e.g. Invoiced under incorrect registration, customer canceled service"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowVoidSrvModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalDangerBtn} onPress={handleVoidService}>
                <Text style={styles.modalSaveText}>Void Record</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailVal}>{value}</Text>
    </View>
  );
}

function getStatusBadgeStyle(status) {
  switch (status) {
    case 'FINALIZED':
      return styles.badgeFinalized;
    case 'DRAFT':
      return styles.badgeDraft;
    case 'AMENDED':
    case 'CORRECTED':
      return styles.badgeAmended;
    case 'VOIDED':
      return styles.badgeVoided;
    default:
      return styles.badgeDraft;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: colors.danger,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  backBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  backBtnText: {
    color: colors.primaryLight,
    fontWeight: '600',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backTouch: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backTouchText: {
    color: colors.primaryLight,
    fontSize: 15,
    fontWeight: '600',
  },
  topBarTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  editHeaderTouch: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  editHeaderText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  vehicleHeaderCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  regBadge: {
    backgroundColor: '#e2e8f0',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 6,
  },
  regBadgeText: {
    color: '#1d4ed8',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 1,
  },
  modelNameText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  variantYearText: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  archivedBadge: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  archivedBadgeText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  metricGrid: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 11,
    marginBottom: 2,
  },
  metricValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.cardBorder,
  },
  ownerRow: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  ownerTitle: {
    color: colors.textMuted,
    fontSize: 13,
  },
  ownerValue: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  actionButtonBar: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  primaryActionBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  disabledBtn: {
    opacity: 0.4,
  },
  actionBtnIcon: {
    marginRight: 6,
    fontSize: 16,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryActionText: {
    color: colors.primaryLight,
    fontSize: 14,
    fontWeight: '700',
  },
  criticalAlertBanner: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  criticalBannerIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  criticalBannerTitle: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '800',
  },
  criticalBannerSubtitle: {
    color: colors.text,
    fontSize: 12,
    marginTop: 1,
  },
  tabBar: {
    flexDirection: 'row',
    marginTop: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginRight: 4,
  },
  tabItemActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primaryLight,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.primaryLight,
    fontWeight: '700',
  },
  tabContent: {
    marginTop: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  summaryCount: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  viewMoreText: {
    color: colors.primaryLight,
    fontSize: 13,
    fontWeight: '600',
  },
  cardItem: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 12,
  },
  cardItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardItemDate: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  cardItemSub: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  cardMetricsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  cardMetricText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  whiteBold: {
    color: colors.text,
    fontWeight: '700',
  },
  cardNotes: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },
  serviceNameText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  serviceWorkDesc: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 6,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  partsCountText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  totalPriceText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 16,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  historyTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  smallActionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallActionBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  resumeDraftBtn: {
    marginTop: 8,
    paddingVertical: 6,
    alignItems: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderRadius: 6,
  },
  resumeDraftText: {
    color: colors.primaryLight,
    fontWeight: '700',
    fontSize: 12,
  },
  alertCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  alertComponentBadge: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  alertSeverityBadge: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  alertTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  alertDesc: {
    color: '#334155',
    fontSize: 12,
    marginTop: 4,
  },
  actionReqBox: {
    backgroundColor: '#1a1016',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  actionReqLabel: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  actionReqText: {
    color: colors.text,
    fontSize: 12,
    marginTop: 2,
  },
  recCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  recHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  recComponentBadge: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  recPriorityBadge: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  recAction: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  recFinding: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  recTimeframe: {
    color: colors.primaryLight,
    fontSize: 11,
    marginTop: 6,
    fontWeight: '600',
  },
  cleanStateCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cleanStateIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  cleanStateText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  detailsCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  detailsSectionTitle: {
    color: colors.primaryLight,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detailLabel: {
    color: colors.textMuted,
    fontSize: 13,
  },
  detailVal: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  dangerZoneCard: {
    marginTop: 20,
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.4)',
    borderRadius: 12,
    padding: 16,
  },
  dangerZoneTitle: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  dangerZoneDesc: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  archiveVehicleBtn: {
    marginTop: 12,
    backgroundColor: colors.danger,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  archiveVehicleBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  alreadyArchivedText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  // Badges
  badgeFinalized: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.success,
  },
  badgeDraft: {
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  badgeAmended: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  badgeVoided: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.textMuted,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.text,
  },
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  modalSub: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 12,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  modalCancelText: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  modalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  modalDangerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '700',
  },
  detailModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeModalText: {
    color: colors.textMuted,
    fontSize: 20,
    fontWeight: '700',
    padding: 4,
  },
  detailSummaryBox: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    justifyContent: 'space-around',
  },
  detailSummaryItem: {
    alignItems: 'center',
  },
  detailSummaryLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  detailSummaryVal: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  compDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  compDetailName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  compDetailReadings: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  notInspectedText: {
    color: '#64748b',
    fontSize: 11,
    fontStyle: 'italic',
  },
  compStatusTag: {
    justifyContent: 'center',
  },
  observationBox: {
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 8,
    color: colors.text,
    fontSize: 13,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  amendNoticeBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  amendNoticeText: {
    color: colors.accent,
    fontWeight: '700',
    fontSize: 12,
  },
  amendReasonText: {
    color: colors.text,
    fontSize: 12,
    marginTop: 2,
  },
  voidNoticeBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  voidNoticeText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 12,
  },
  voidBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  voidBtnText: {
    color: colors.danger,
    fontWeight: '700',
  },
  amendBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  amendBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  serviceWorkDescBold: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  workBox: {
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 8,
    color: colors.text,
    fontSize: 13,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  partItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  partName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  partNum: {
    color: colors.textMuted,
    fontSize: 11,
  },
  partQtyUnit: {
    color: colors.primaryLight,
    fontSize: 11,
    marginTop: 2,
  },
  partLineTotal: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  billSummaryBox: {
    marginTop: 14,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  billLabel: {
    color: colors.textMuted,
    fontSize: 13,
  },
  billVal: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  billDivider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginVertical: 6,
  },
  grandTotalLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  grandTotalVal: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '800',
  },
});
