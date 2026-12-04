import React, { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { dataStore } from '../../services/dataStore';
import { theme } from '../../theme';
import { AlertCard, AppIcon, Badge, Button, Card, EmptyState, Header, ScreenScroll, StatCard } from '../../components/ui';

export default function MechanicDashboard({ navigation }) {
  const { user, logout } = useAuth();
  const mechanicCode = user?.mechanicId || user?.code || '1001';
  const [, setRefreshKey] = useState(0);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((key) => key + 1));
    return unsub;
  }, []);

  const stats = dataStore.getDashboardStats();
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
            const latest = dataStore.getInspections({ vehicleId: car.id })[0];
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
