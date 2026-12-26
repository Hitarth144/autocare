import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { fetchMechanicJobs, formatSupabaseError } from '../../services/supabaseData';
import { theme } from '../../theme';
import { AlertCard, AppIcon, Badge, Button, Card, EmptyState, Header, ScreenScroll, StatCard } from '../../components/ui';

export default function MechanicDashboard({ navigation }) {
  const { user, logout } = useAuth();
  const mechanicCode = user?.mechanicId || user?.code || user?.id?.slice(0, 8) || 'Technician';
  const [stats, setStats] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardReload, setDashboardReload] = useState(0);
  const [showProfile, setShowProfile] = useState(false);
  const [damageImageUri, setDamageImageUri] = useState(null);
  const [damageImageBase64, setDamageImageBase64] = useState(null);
  const [damageLoading, setDamageLoading] = useState(false);
  const [damageError, setDamageError] = useState('');
  const [damageResult, setDamageResult] = useState(null);

  const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:5000';

  const pickDamageImage = async (useCamera) => {
    setDamageError('');
    try {
      console.log(`[DamageTest] Requesting ${useCamera ? 'camera' : 'gallery'} permission...`);
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        setDamageError(
          useCamera
            ? 'Camera permission is required to capture a vehicle photo.'
            : 'Gallery permission is required to select a vehicle photo.',
        );
        return;
      }

      const options = {
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      };

      const picked = useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (picked.canceled || !picked.assets?.[0]) {
        console.log('[DamageTest] Image selection cancelled.');
        return;
      }

      const asset = picked.assets[0];
      console.log('[DamageTest] Image selected:', { uri: asset.uri, base64Length: asset.base64?.length || 0 });
      setDamageImageUri(asset.uri);
      setDamageImageBase64(asset.base64 || null);
      setDamageResult(null);
    } catch (err) {
      console.error('[DamageTest] Image selection error:', err);
      setDamageError(err.message || 'Could not select image.');
    }
  };

  const analyzeDamage = async () => {
    if (!damageImageUri || !damageImageBase64) {
      setDamageError('Could not read the selected image. Please choose it again.');
      return;
    }
    setDamageError('');
    setDamageLoading(true);
    try {
      const endpoint = `${BACKEND_URL}/api/damage/detect`;
      console.log('[DamageTest] Sending imageBase64 directly to Express backend:', endpoint);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: damageImageBase64 }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        console.error('[DamageTest] Backend / Roboflow inference error:', data);
        throw new Error(data.message || 'Damage detection failed.');
      }

      console.log('[DamageTest] Roboflow inference succeeded:', {
        detectedCount: data.detectedCount,
        topConfidence: data.topConfidence,
      });
      setDamageResult(data);
    } catch (err) {
      console.error('[DamageTest] Request failed:', err);
      setDamageError(err.message || 'Could not connect to the Express damage detection backend.');
    } finally {
      setDamageLoading(false);
    }
  };

  const resetDamageTest = () => {
    setDamageImageUri(null);
    setDamageImageBase64(null);
    setDamageResult(null);
    setDamageError('');
  };

  const damagePredictions = Array.isArray(damageResult?.predictions) ? damageResult.predictions : [];
  const topDamageConfidence = damagePredictions.reduce(
    (max, prediction) => Math.max(max, Number(prediction.confidence) || 0),
    0,
  );

  useEffect(() => {
    let active = true;
    setDashboardLoading(true);
    setDashboardError('');
    fetchMechanicJobs(user?.id).then((jobs) => {
      if (!active) return;
      setStats({
        todayCompleted: 0,
        inProgressCount: jobs.filter((job) => job.status === 'in_progress').length,
        criticalAlertsCount: 0,
        criticalAlerts: [],
        pendingDrafts: jobs.filter((job) => job.status === 'assigned').map((job) => ({
          id: job.id,
          jobId: job.id,
          vehicleId: job.vehicle_id,
          type: 'JOB',
          regNumber: job.vehicle?.registration_number || 'Vehicle',
          updatedAt: job.assigned_at || job.created_at,
        })),
        recentVehicles: [],
        recentActivity: [],
      });
    }).catch((error) => {
      if (active) setDashboardError(formatSupabaseError(error));
    }).finally(() => {
      if (active) setDashboardLoading(false);
    });
    return () => { active = false; };
  }, [dashboardReload, user?.id]);

  const confirmLogout = () => Alert.alert('Sign out?', 'You can sign back in to continue workshop work.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign Out', style: 'destructive', onPress: logout },
  ]);

  const quickActions = [
    { title: 'Start inspection', detail: '8 system check', icon: 'clipboard-check-outline', screen: 'InspectionWizard', primary: true },
    { title: 'Search vehicle', detail: 'Open registry', icon: 'magnify', screen: 'VehicleSearch' },
    { title: 'Register vehicle', detail: 'Add to registry', icon: 'car-plus', screen: 'RegisterVehicle' },
    { title: 'Add service', detail: 'Parts and labour', icon: 'wrench-outline', screen: 'AddService' },
  ];

  const openDraft = (draft) => {
    if (draft.type === 'INSPECTION') {
      navigation.navigate('InspectionWizard', { vehicleId: draft.vehicleId, draftId: draft.id });
    } else {
      navigation.navigate('AddService', { vehicleId: draft.vehicleId });
    }
  };

  return (
    <View style={styles.container}>
      <ScreenScroll contentContainerStyle={styles.content}>
        <Header
          eyebrow="WORKSHOP"
          title={`Hi, ${user?.name?.split(' ')[0] || 'Technician'}`}
          subtitle={`Technician code  #${mechanicCode}`}
          right={(
            <Pressable accessibilityRole="button" accessibilityLabel="Profile and settings" onPress={() => setShowProfile(true)} style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}>
              <AppIcon name="account-outline" size={21} color={theme.colors.primary} />
            </Pressable>
          )}
        />
        {dashboardLoading ? <Card style={styles.listCard}><Text style={styles.listDetail}>Loading workshop records…</Text></Card> : null}
        {dashboardError ? <Card style={styles.errorCard}><Text style={styles.errorText}>{dashboardError}</Text><Button title="Retry" variant="secondary" onPress={() => setDashboardReload((value) => value + 1)} /></Card> : null}
        {!dashboardLoading && !dashboardError && stats && <>

        <View style={styles.statsRow}>
          <StatCard label="Completed" detail="Today" value={stats.todayCompleted} icon="check-circle-outline" tone="success" />
          <StatCard label="In progress" detail="Drafts" value={stats.inProgressCount} icon="progress-clock" tone="warning" />
          <StatCard label="Urgent" detail="Safety alerts" value={stats.criticalAlertsCount} icon="alert-circle-outline" tone="danger" />
        </View>

        {stats.criticalAlerts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Needs attention</Text>
            {stats.criticalAlerts.slice(0, 2).map((alert, index) => (
              <AlertCard
                key={`${alert.regNumber}-${index}`}
                title={`${alert.regNumber} · ${alert.component}`}
                description={alert.title}
                action="Urgent safety alert"
                tone="danger"
              />
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick actions</Text>
          <View style={styles.actionGrid}>
            {quickActions.map((item) => (
              <Card key={item.screen} onPress={() => navigation.navigate(item.screen)} style={[styles.actionCard, item.primary && styles.actionCardPrimary]} contentStyle={styles.actionCardContent}>
                <View style={[styles.actionIcon, item.primary && styles.actionIconPrimary]}><AppIcon name={item.icon} size={22} color={item.primary ? theme.colors.white : theme.colors.primary} /></View>
                <Text style={[styles.actionTitle, item.primary && styles.actionTitlePrimary]}>{item.title}</Text>
                <Text style={[styles.actionDetail, item.primary && styles.actionDetailPrimary]}>{item.detail}</Text>
              </Card>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vehicle Damage AI Model Testing</Text>
          <Card style={styles.listCard}>
            <Text style={styles.listDetail}>
              Select or capture a car photo to test Roboflow detection (vehicle-damage-detection-nuiry/2).
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label="Camera"
                  variant="secondary"
                  onPress={() => pickDamageImage(true)}
                  disabled={damageLoading}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="Gallery"
                  variant="secondary"
                  onPress={() => pickDamageImage(false)}
                  disabled={damageLoading}
                />
              </View>
            </View>
            {damageError ? (
              <Text style={{ color: theme.colors.danger, fontSize: 12, marginTop: 10 }}>{damageError}</Text>
            ) : null}
            {damageImageUri && (
              <View style={{ marginTop: 12, gap: 10 }}>
                <Image
                  source={{ uri: damageImageUri }}
                  style={{ width: '100%', height: 180, borderRadius: 10 }}
                  resizeMode="cover"
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={damageLoading ? 'Analyzing...' : 'Analyze Damage'}
                      onPress={analyzeDamage}
                      disabled={damageLoading}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label="Retest"
                      variant="secondary"
                      onPress={resetDamageTest}
                      disabled={damageLoading}
                    />
                  </View>
                </View>
              </View>
            )}
            {damageLoading && (
              <View style={{ marginTop: 12, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
              </View>
            )}
            {damageResult && (
              <View style={{ marginTop: 12, gap: 6 }}>
                <Text style={styles.listTitle}>
                  {damagePredictions.length
                    ? `${damagePredictions.length} damage ${damagePredictions.length === 1 ? 'region' : 'regions'} detected`
                    : 'No damage detected'}
                </Text>
                <Text style={styles.listDetail}>
                  Top confidence: {Math.round(topDamageConfidence * 100)}% · Model: vehicle-damage-detection-nuiry/2
                </Text>
                {damagePredictions.map((p, idx) => (
                  <View key={`${p.class}-${idx}`} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 13, textTransform: 'capitalize' }}>
                        {String(p.class || 'Damage').replace(/[_-]+/g, ' ')}
                      </Text>
                      <Text style={styles.listMeta}>
                        Box {Math.round(Number(p.x) || 0)}, {Math.round(Number(p.y) || 0)} ·{' '}
                        {Math.round(Number(p.width) || 0)} × {Math.round(Number(p.height) || 0)}
                      </Text>
                    </View>
                    <Badge
                      label={`${Math.round((Number(p.confidence) || 0) * 100)}%`}
                      tone={p.confidence >= 0.7 ? 'danger' : p.confidence >= 0.4 ? 'warning' : 'neutral'}
                    />
                  </View>
                ))}
              </View>
            )}
          </Card>
        </View>

        <View style={styles.section}>
          <Header title="Pending drafts" subtitle={`${stats.pendingDrafts.length} ready to resume`} style={styles.sectionHeader} />
          {stats.pendingDrafts.length === 0 ? (
            <Card contentStyle={styles.compactEmpty}><Text style={styles.muted}>No drafts in progress.</Text></Card>
          ) : stats.pendingDrafts.map((draft) => (
            <Card key={draft.id} onPress={() => openDraft(draft)} style={styles.listCard}>
              <View style={styles.listRow}>
                <View style={styles.listIcon}><AppIcon name={draft.type === 'INSPECTION' ? 'clipboard-text-outline' : 'wrench-outline'} size={20} color={theme.colors.primary} /></View>
                <View style={styles.listMain}>
                  <View style={styles.listTitleRow}><Text style={styles.listTitle}>{draft.regNumber}</Text><Badge label={draft.type === 'INSPECTION' ? 'Inspection' : 'Service'} tone="primary" /></View>
                  <Text style={styles.listDetail}>{draft.type === 'INSPECTION' ? `${draft.coverage || 0}% complete` : draft.serviceType}</Text>
                </View>
                <AppIcon name="chevron-right" size={20} color={theme.colors.textMuted} />
              </View>
            </Card>
          ))}
        </View>

        <View style={styles.section}>
          <Header title="Recent vehicles" subtitle="Recently serviced in this workshop" style={styles.sectionHeader} />
          {stats.recentVehicles.length === 0 ? (
            <EmptyState icon="car-search-outline" title="No recent vehicles" description="Vehicles you work on will appear here." action="Open registry" onAction={() => navigation.navigate('VehicleSearch')} />
          ) : stats.recentVehicles.map((car) => {
            const latest = car.latestInspection;
            const tone = latest?.overallHealth == null ? 'neutral' : latest.overallHealth >= 80 ? 'success' : latest.overallHealth >= 50 ? 'warning' : 'danger';
            return (
              <Card key={car.id} onPress={() => navigation.navigate('VehicleProfile', { vehicleId: car.id })} style={styles.listCard}>
                <View style={styles.listRow}>
                  <View style={styles.listIcon}><AppIcon name="car-outline" size={20} color={theme.colors.primary} /></View>
                  <View style={styles.listMain}>
                    <Text style={styles.listTitle}>{car.regNumber}</Text>
                    <Text style={styles.listDetail}>{car.manufacturer} {car.model} · {car.ownerName}</Text>
                    <Text style={styles.listMeta}>{Number(car.odometerKm || 0).toLocaleString()} km</Text>
                  </View>
                  <Badge label={latest?.overallHealth != null ? `${latest.overallHealth}%` : 'Not checked'} tone={tone} />
                </View>
              </Card>
            );
          })}
        </View>

        <View style={styles.section}>
          <Header title="Workshop activity" style={styles.sectionHeader} />
          <Card contentStyle={styles.activityList}>
            {stats.recentActivity.map((log, index) => (
              <View key={log.id} style={[styles.activityRow, index > 0 && styles.activityBorder]}>
                <View style={styles.activityDot} />
                <View style={styles.listMain}>
                  <Text style={styles.activityTitle}>{log.description}</Text>
                  <Text style={styles.listMeta}>{new Date(log.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · {log.actorName}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>
        </>}
      </ScreenScroll>
      <Modal visible={showProfile} transparent animationType="slide" onRequestClose={() => setShowProfile(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.profileModal}>
            <View style={styles.profileModalHeader}>
              <View style={styles.listIcon}><AppIcon name="account-hard-hat-outline" size={22} color={theme.colors.primary} /></View>
              <View style={styles.listMain}><Text style={styles.listTitle}>{user?.name || 'Technician'}</Text><Text style={styles.listDetail}>Technician code #{mechanicCode}</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close profile" onPress={() => setShowProfile(false)} style={styles.closeButton}><AppIcon name="close" size={20} color={theme.colors.textSecondary} /></Pressable>
            </View>
            <Button title="Sign out" variant="danger" icon="logout" onPress={confirmLogout} />
            <Button title="Done" variant="secondary" onPress={() => setShowProfile(false)} style={styles.doneButton} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, width: '100%', maxWidth: 560, alignSelf: 'center' },
  profileButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primarySoft },
  pressed: { opacity: 0.7 },
  statsRow: { flexDirection: 'row', gap: 8 },
  section: { marginTop: 24 },
  sectionTitle: { color: theme.colors.text, fontSize: 18, fontWeight: '800', marginBottom: 12 },
  sectionHeader: { marginBottom: 12 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionCard: { width: '48%', flexGrow: 1, minHeight: 136, marginBottom: 0 },
  actionCardPrimary: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  actionCardContent: { padding: 14 },
  actionIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: theme.colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  actionIconPrimary: { backgroundColor: 'rgba(255,255,255,0.18)' },
  actionTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '800' },
  actionDetail: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 },
  actionTitlePrimary: { color: theme.colors.white },
  actionDetailPrimary: { color: '#DBEAFE' },
  listCard: { marginBottom: 10 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  listIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  listMain: { flex: 1 },
  listTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  listTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '800' },
  listDetail: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 3 },
  listMeta: { color: theme.colors.textMuted, fontSize: 11, marginTop: 4 },
  compactEmpty: { marginBottom: 0 },
  muted: { color: theme.colors.textSecondary, fontSize: 13 },
  activityList: { paddingVertical: 4 },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12 },
  activityBorder: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  activityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.primary, marginTop: 5 },
  activityTitle: { color: theme.colors.text, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  profileModal: { backgroundColor: theme.colors.surface, padding: 20, paddingBottom: 28, borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 10 },
  profileModalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  closeButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  doneButton: { marginTop: 4 },
});
