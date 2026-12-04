import React, { useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { registerRootComponent } from 'expo';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { colors } from './src/theme/colors';
import { testSupabaseConnection } from './src/lib/supabase';
import { TabBar } from './src/components/ui';

if (__DEV__) {
  testSupabaseConnection().then((result) => {
    console.info(`Supabase Auth connectivity: ${result.connected ? 'connected' : 'unavailable'}. ${result.message}`);
  });
}

import LoginScreen from './src/screens/LoginScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';
import OwnerDashboard from './src/screens/owner/OwnerDashboard';
import HealthTrendsScreen from './src/screens/owner/HealthTrendsScreen';
import RecommendationsScreen from './src/screens/owner/RecommendationsScreen';
import ServiceHistoryScreen from './src/screens/owner/ServiceHistoryScreen';
import NotificationsScreen from './src/screens/owner/NotificationsScreen';
import MechanicDashboard from './src/screens/mechanic/MechanicDashboard';
import VehicleSearchScreen from './src/screens/mechanic/VehicleSearchScreen';
import VehicleProfileScreen from './src/screens/mechanic/VehicleProfileScreen';
import RegisterVehicleScreen from './src/screens/mechanic/RegisterVehicleScreen';
import InspectionWizardScreen from './src/screens/mechanic/InspectionWizardScreen';
import AddServiceScreen from './src/screens/mechanic/AddServiceScreen';

function MainApp() {
  const { user, role, loading, needsPasswordChange } = useAuth();
  const [ownerTab, setOwnerTab] = useState('Home');
  const [mechanicScreen, setMechanicScreen] = useState('MechanicHome');
  const [mechanicScreenParams, setMechanicScreenParams] = useState({});

  if (loading) return <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.loadingText}>Restoring your session…</Text></SafeAreaView>;
  if (!user) return <LoginScreen />;
  if (needsPasswordChange) return <ChangePasswordScreen />;

  if (role === 'mechanic') {
    const navigation = {
      navigate: (screen, params = {}) => { setMechanicScreenParams(params); setMechanicScreen(screen); },
      goBack: () => setMechanicScreen('MechanicHome'),
    };
    const route = { params: mechanicScreenParams };
    const activeMechanicTab = mechanicScreen === 'MechanicHome' ? 'workshop' : mechanicScreen === 'InspectionWizard' ? 'inspect' : ['VehicleSearch', 'VehicleProfile', 'RegisterVehicle'].includes(mechanicScreen) ? 'registry' : 'service';

    return (
      <View style={styles.appContainer}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.screenArea}>
          <SafeAreaView edges={['top', 'right', 'left']} style={styles.safeScreen}>
          {mechanicScreen === 'MechanicHome' && <MechanicDashboard navigation={navigation} route={route} />}
          {mechanicScreen === 'VehicleSearch' && <VehicleSearchScreen navigation={navigation} route={route} />}
          {mechanicScreen === 'VehicleProfile' && <VehicleProfileScreen navigation={navigation} route={route} />}
          {mechanicScreen === 'RegisterVehicle' && <RegisterVehicleScreen navigation={navigation} route={route} />}
          {mechanicScreen === 'InspectionWizard' && <InspectionWizardScreen navigation={navigation} route={route} />}
          {mechanicScreen === 'AddService' && <AddServiceScreen navigation={navigation} route={route} />}
          </SafeAreaView>
        </View>
        <TabBar activeKey={activeMechanicTab} onChange={(key) => navigation.navigate(({ workshop: 'MechanicHome', inspect: 'InspectionWizard', registry: 'VehicleSearch', service: 'AddService' })[key])} tabs={[
          { key: 'workshop', label: 'Workshop', icon: 'view-dashboard-outline' },
          { key: 'inspect', label: 'Inspect', icon: 'clipboard-check-outline' },
          { key: 'registry', label: 'Registry', icon: 'car-search-outline' },
          { key: 'service', label: 'Service', icon: 'wrench-outline' },
        ]} />
      </View>
    );
  }

  if (role !== 'customer') return <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.loading}><Text style={styles.loadingText}>This account does not have an app role. Contact support.</Text></SafeAreaView>;

  const navigation = { navigate: setOwnerTab };
  return (
    <View style={styles.appContainer}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.screenArea}>
        <SafeAreaView edges={['top', 'right', 'left']} style={styles.safeScreen}>
        {ownerTab === 'Home' && <OwnerDashboard navigation={navigation} />}
        {ownerTab === 'Trends' && <HealthTrendsScreen navigation={navigation} />}
        {ownerTab === 'Recs' && <RecommendationsScreen navigation={navigation} />}
        {ownerTab === 'Services' && <ServiceHistoryScreen navigation={navigation} />}
        {ownerTab === 'Notifications' && <NotificationsScreen navigation={navigation} />}
        </SafeAreaView>
      </View>
      <TabBar activeKey={ownerTab} onChange={setOwnerTab} tabs={[
        { key: 'Home', label: 'My Car', icon: 'car-outline' },
        { key: 'Trends', label: 'Trends', icon: 'chart-line' },
        { key: 'Recs', label: 'Tips', icon: 'lightbulb-outline' },
        { key: 'Services', label: 'History', icon: 'clipboard-text-clock-outline' },
        { key: 'Notifications', label: 'Alerts', icon: 'bell-outline' },
      ]} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <View style={styles.outerWrapper}><MainApp /></View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

registerRootComponent(App);

const styles = StyleSheet.create({
  outerWrapper: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', width: '100%', ...(Platform.OS === 'web' ? { minHeight: '100vh' } : {}) },
  appContainer: { flex: 1, backgroundColor: colors.background, width: '100%', maxWidth: Platform.OS === 'web' ? 480 : '100%', ...(Platform.OS === 'web' ? { minHeight: '100vh', boxShadow: '0 20px 50px -18px rgba(15, 23, 42, 0.2)', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#e2e8f0' } : {}) },
  screenArea: { flex: 1, minHeight: 0 },
  safeScreen: { flex: 1, minHeight: 0 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  loadingText: { color: colors.text, marginTop: 12, textAlign: 'center' },
});
