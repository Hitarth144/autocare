import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
} from 'react-native';
import { registerRootComponent } from 'expo';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { colors } from './src/theme/colors';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';

// Owner Screens
import OwnerDashboard from './src/screens/owner/OwnerDashboard';
import HealthTrendsScreen from './src/screens/owner/HealthTrendsScreen';
import RecommendationsScreen from './src/screens/owner/RecommendationsScreen';
import ServiceHistoryScreen from './src/screens/owner/ServiceHistoryScreen';
import NotificationsScreen from './src/screens/owner/NotificationsScreen';

// Mechanic Screens
import MechanicDashboard from './src/screens/mechanic/MechanicDashboard';
import VehicleSearchScreen from './src/screens/mechanic/VehicleSearchScreen';
import VehicleProfileScreen from './src/screens/mechanic/VehicleProfileScreen';
import RegisterVehicleScreen from './src/screens/mechanic/RegisterVehicleScreen';
import VehiclePhotoCaptureScreen from './src/screens/mechanic/VehiclePhotoCaptureScreen';
import InspectionWizardScreen from './src/screens/mechanic/InspectionWizardScreen';
import AddServiceScreen from './src/screens/mechanic/AddServiceScreen';

function MainApp() {
  const { user, role, needsPasswordChange } = useAuth();

  // Navigation State
  const [ownerTab, setOwnerTab] = useState('Home'); // Home, Trends, Recs, Services, Notifications
  const [mechanicScreen, setMechanicScreen] = useState('MechanicHome'); // MechanicHome, VehicleSearch, VehicleProfile, RegisterVehicle, InspectionWizard, AddService
  const [mechanicScreenParams, setMechanicScreenParams] = useState({});

  if (!user) {
    return <LoginScreen />;
  }

  if (needsPasswordChange) {
    return <ChangePasswordScreen />;
  }

  // Mechanic Flow
  if (role === 'MECHANIC') {
    const navProps = {
      navigate: (screen, params = {}) => {
        setMechanicScreenParams(params);
        setMechanicScreen(screen);
      },
      goBack: () => {
        setMechanicScreen('MechanicHome');
      },
    };

    const routeProps = {
      params: mechanicScreenParams,
    };

    return (
      <View style={styles.appContainer}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <View style={styles.screenArea}>
          {mechanicScreen === 'MechanicHome' && (
            <MechanicDashboard navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'VehicleSearch' && (
            <VehicleSearchScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'VehicleProfile' && (
            <VehicleProfileScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'RegisterVehicle' && (
            <RegisterVehicleScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'VehiclePhotoCapture' && (
            <VehiclePhotoCaptureScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'InspectionWizard' && (
            <InspectionWizardScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'AddService' && (
            <AddServiceScreen navigation={navProps} route={routeProps} />
          )}
        </View>

        {/* Mechanic Bottom Navigation Bar */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={[styles.tabBtn, mechanicScreen === 'MechanicHome' && styles.tabBtnActive]}
            onPress={() => navProps.navigate('MechanicHome')}
          >
            <Text style={styles.tabIcon}>🏠</Text>
            <Text style={[styles.tabText, mechanicScreen === 'MechanicHome' && styles.tabTextActive]}>
              Workshop
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, mechanicScreen === 'InspectionWizard' && styles.tabBtnActive]}
            onPress={() => navProps.navigate('InspectionWizard')}
          >
            <Text style={styles.tabIcon}>📋</Text>
            <Text style={[styles.tabText, mechanicScreen === 'InspectionWizard' && styles.tabTextActive]}>
              Inspect
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              (mechanicScreen === 'VehicleSearch' || mechanicScreen === 'VehicleProfile' || mechanicScreen === 'RegisterVehicle') &&
                styles.tabBtnActive,
            ]}
            onPress={() => navProps.navigate('VehicleSearch')}
          >
            <Text style={styles.tabIcon}>🔍</Text>
            <Text
              style={[
                styles.tabText,
                (mechanicScreen === 'VehicleSearch' || mechanicScreen === 'VehicleProfile' || mechanicScreen === 'RegisterVehicle') &&
                  styles.tabTextActive,
              ]}
            >
              Registry
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, mechanicScreen === 'AddService' && styles.tabBtnActive]}
            onPress={() => navProps.navigate('AddService')}
          >
            <Text style={styles.tabIcon}>🛠️</Text>
            <Text style={[styles.tabText, mechanicScreen === 'AddService' && styles.tabTextActive]}>
              Service
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Owner Flow
  const ownerNavProps = {
    navigate: (tab) => setOwnerTab(tab),
  };

  return (
    <View style={styles.appContainer}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.screenArea}>
        {ownerTab === 'Home' && <OwnerDashboard navigation={ownerNavProps} />}
        {ownerTab === 'Trends' && <HealthTrendsScreen navigation={ownerNavProps} />}
        {ownerTab === 'Recs' && <RecommendationsScreen navigation={ownerNavProps} />}
        {ownerTab === 'Services' && <ServiceHistoryScreen navigation={ownerNavProps} />}
        {ownerTab === 'Notifications' && <NotificationsScreen navigation={ownerNavProps} />}
      </View>

      {/* Owner Bottom Tab Navigator */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Home' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Home')}
        >
          <Text style={styles.tabIcon}>🚗</Text>
          <Text style={[styles.tabText, ownerTab === 'Home' && styles.tabTextActive]}>My Car</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Trends' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Trends')}
        >
          <Text style={styles.tabIcon}>📈</Text>
          <Text style={[styles.tabText, ownerTab === 'Trends' && styles.tabTextActive]}>Trends</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Recs' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Recs')}
        >
          <Text style={styles.tabIcon}>💡</Text>
          <Text style={[styles.tabText, ownerTab === 'Recs' && styles.tabTextActive]}>Tips</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Services' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Services')}
        >
          <Text style={styles.tabIcon}>🔧</Text>
          <Text style={[styles.tabText, ownerTab === 'Services' && styles.tabTextActive]}>History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Notifications' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Notifications')}
        >
          <Text style={styles.tabIcon}>🔔</Text>
          <Text style={[styles.tabText, ownerTab === 'Notifications' && styles.tabTextActive]}>Alerts</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <View style={styles.outerWrapper}>
        <MainApp />
      </View>
    </AuthProvider>
  );
}

// Register root component for Expo Go and Web
registerRootComponent(App);

const styles = StyleSheet.create({
  outerWrapper: {
    flex: 1,
    backgroundColor: '#030712',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...(Platform.OS === 'web' ? { minHeight: '100vh' } : {}),
  },
  appContainer: {
    flex: 1,
    backgroundColor: colors.background,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : '100%',
    ...(Platform.OS === 'web'
      ? {
          minHeight: '100vh',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: '#1e293b',
        }
      : {}),
  },
  screenArea: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    height: 62,
    backgroundColor: '#0c1220',
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: Platform.OS === 'ios' ? 14 : 4,
  },
  tabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  tabBtnActive: {
    borderTopWidth: 2,
    borderTopColor: colors.primary,
  },
  tabIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  tabText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.primaryLight,
    fontWeight: '800',
  },
});
