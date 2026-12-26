import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { registerRootComponent } from 'expo';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './src/components/ui/Icon';
import { tokens } from './src/theme/tokens';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';

// Owner Screens (Redesigned 3-Tab Customer Experience)
import MyVehicleScreen from './src/screens/owner/MyVehicleScreen';
import ServicePassportScreen from './src/screens/owner/ServicePassportScreen';
import GarageAccountScreen from './src/screens/owner/GarageAccountScreen';

// Mechanic Screens (Admin Assigned Job Workflow)
import TodaysJobsScreen from './src/screens/mechanic/TodaysJobsScreen';
import JobDetailScreen from './src/screens/mechanic/JobDetailScreen';
import JobWorkflowScreen from './src/screens/mechanic/JobWorkflowScreen';
import JobHistoryScreen from './src/screens/mechanic/JobHistoryScreen';
import MechanicProfileScreen from './src/screens/mechanic/MechanicProfileScreen';

// Secondary / Utility Mechanic Screens
import VehicleProfileScreen from './src/screens/mechanic/VehicleProfileScreen';
import VehicleSearchScreen from './src/screens/mechanic/VehicleSearchScreen';
import RegisterVehicleScreen from './src/screens/mechanic/RegisterVehicleScreen';
import VehiclePhotoCaptureScreen from './src/screens/mechanic/VehiclePhotoCaptureScreen';
import InspectionWizardScreen from './src/screens/mechanic/InspectionWizardScreen';
import AddServiceScreen from './src/screens/mechanic/AddServiceScreen';
import MechanicDashboard from './src/screens/mechanic/MechanicDashboard';
import WorkerDashboard from './src/screens/worker/WorkerDashboard';

function MainApp() {
  const { user, role, needsPasswordChange, authLoading } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Navigation State
  const [ownerTab, setOwnerTab] = useState('MyVehicle'); // MyVehicle, Passport, Account
  const [mechanicScreen, setMechanicScreen] = useState('TodaysJobs'); // TodaysJobs, JobDetail, JobWorkflow, JobHistory, MechanicProfile, etc.
  const [mechanicScreenParams, setMechanicScreenParams] = useState({});
  const [vehiclePhotos, setVehiclePhotos] = useState({});

  if (authLoading && !user) {
    return <View style={[styles.appContainer, { alignItems: 'center', justifyContent: 'center' }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (needsPasswordChange) {
    return <ChangePasswordScreen />;
  }

  // Worker Flow
  if (role === 'WORKER') {
    return <WorkerDashboard />;
  }

  // Mechanic Flow
  if (role === 'MECHANIC') {
    const isWorkflowScreen = mechanicScreen === 'JobWorkflow';
    const isSubScreen = ['JobDetail', 'JobWorkflow', 'VehicleProfile'].includes(mechanicScreen);

    const navProps = {
      navigate: (screen, params = {}) => {
        const vehicleId = params.vehicleId;
        const existingPhotos = vehicleId ? vehiclePhotos[vehicleId] : null;
        const mergedParams = screen === 'VehiclePhotoCapture' && existingPhotos
          ? { ...params, capturedPhotos: existingPhotos }
          : screen === 'InspectionWizard' && vehicleId && existingPhotos
            ? { ...params, capturedPhotos: params.capturedPhotos || existingPhotos }
            : params;
        if (screen === 'VehiclePhotoCapture' && vehicleId) {
          mergedParams.onPhotosChange = (id, photos) => {
            setVehiclePhotos((prev) => ({ ...prev, [id]: photos }));
          };
        }
        setMechanicScreenParams(mergedParams);
        setMechanicScreen(screen);
      },
      goBack: () => {
        setMechanicScreen('TodaysJobs');
      },
    };

    const routeProps = {
      params: mechanicScreenParams,
    };

    return (
      <View style={styles.appContainer}>
        <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
        <View style={styles.screenArea}>
          {(mechanicScreen === 'TodaysJobs' || mechanicScreen === 'MechanicHome') && (
            <TodaysJobsScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'JobDetail' && (
            <JobDetailScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'JobWorkflow' && (
            <JobWorkflowScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'JobHistory' && (
            <JobHistoryScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'MechanicProfile' && (
            <MechanicProfileScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'VehicleProfile' && (
            <VehicleProfileScreen navigation={navProps} route={routeProps} />
          )}
          {mechanicScreen === 'VehicleSearch' && (
            <VehicleSearchScreen navigation={navProps} route={routeProps} />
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

        {/* Mechanic 3-Tab Bottom Navigation Bar (Hidden during active Job Workflow for max focus) */}
        {!isWorkflowScreen && (
          <View
            style={[
              styles.bottomNav,
              {
                height: 56 + insets.bottom,
                paddingBottom: insets.bottom,
                backgroundColor: tokens.colors.surface,
                borderTopColor: tokens.colors.border,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tabBtn,
                (mechanicScreen === 'TodaysJobs' || mechanicScreen === 'MechanicHome' || mechanicScreen === 'JobDetail') &&
                  styles.tabBtnActive,
              ]}
              onPress={() => navProps.navigate('TodaysJobs')}
            >
              <Icon
                name="clipboard"
                size={20}
                color={
                  mechanicScreen === 'TodaysJobs' || mechanicScreen === 'MechanicHome' || mechanicScreen === 'JobDetail'
                    ? tokens.colors.primary
                    : tokens.colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  (mechanicScreen === 'TodaysJobs' || mechanicScreen === 'MechanicHome' || mechanicScreen === 'JobDetail') &&
                    styles.tabTextActive,
                ]}
              >
                Today's Jobs
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, mechanicScreen === 'JobHistory' && styles.tabBtnActive]}
              onPress={() => navProps.navigate('JobHistory')}
            >
              <Icon
                name="clock"
                size={20}
                color={mechanicScreen === 'JobHistory' ? tokens.colors.primary : tokens.colors.textSecondary}
              />
              <Text style={[styles.tabText, mechanicScreen === 'JobHistory' && styles.tabTextActive]}>
                Job History
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, mechanicScreen === 'MechanicProfile' && styles.tabBtnActive]}
              onPress={() => navProps.navigate('MechanicProfile')}
            >
              <Icon
                name="user"
                size={20}
                color={mechanicScreen === 'MechanicProfile' ? tokens.colors.primary : tokens.colors.textSecondary}
              />
              <Text style={[styles.tabText, mechanicScreen === 'MechanicProfile' && styles.tabTextActive]}>
                My Profile
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  // Owner Flow
  const ownerNavProps = {
    navigate: (tab) => {
      if (tab === 'Home' || tab === 'Trends' || tab === 'Recs') setOwnerTab('MyVehicle');
      else if (tab === 'Services') setOwnerTab('Passport');
      else setOwnerTab(tab);
    },
  };

  return (
    <View style={styles.appContainer}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
      <View style={styles.screenArea}>
        {ownerTab === 'MyVehicle' && <MyVehicleScreen navigation={ownerNavProps} />}
        {ownerTab === 'Passport' && <ServicePassportScreen navigation={ownerNavProps} />}
        {ownerTab === 'Account' && <GarageAccountScreen navigation={ownerNavProps} />}
      </View>

      {/* Owner Bottom Tab Navigator (3 Polished Customer Tabs) */}
      <View
        style={[
          styles.bottomNav,
          {
            height: 56 + insets.bottom,
            paddingBottom: insets.bottom,
            backgroundColor: tokens.colors.surface,
            borderTopColor: tokens.colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'MyVehicle' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('MyVehicle')}
        >
          <Icon
            name="car-outline"
            size={20}
            color={ownerTab === 'MyVehicle' ? tokens.colors.primary : tokens.colors.textSecondary}
          />
          <Text style={[styles.tabText, ownerTab === 'MyVehicle' && styles.tabTextActive]}>My Vehicle</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Passport' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Passport')}
        >
          <Icon
            name="file-document-outline"
            size={20}
            color={ownerTab === 'Passport' ? tokens.colors.primary : tokens.colors.textSecondary}
          />
          <Text style={[styles.tabText, ownerTab === 'Passport' && styles.tabTextActive]}>Service Passport</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, ownerTab === 'Account' && styles.tabBtnActive]}
          onPress={() => setOwnerTab('Account')}
        >
          <Icon
            name="account-outline"
            size={20}
            color={ownerTab === 'Account' ? tokens.colors.primary : tokens.colors.textSecondary}
          />
          <Text style={[styles.tabText, ownerTab === 'Account' && styles.tabTextActive]}>Garage & Account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function ThemedRootShell() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.outerWrapper}>
      <MainApp />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ThemedRootShell />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

// Register root component for Expo Go and Web
registerRootComponent(App);

const createStyles = (colors) =>
  StyleSheet.create({
    outerWrapper: {
      flex: 1,
      backgroundColor: colors.outerBg,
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
            boxShadow: colors.isDark
              ? '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
              : '0 25px 50px -12px rgba(15, 23, 42, 0.14)',
            borderLeftWidth: 1,
            borderRightWidth: 1,
            borderColor: colors.cardBorder,
          }
        : {}),
    },
    screenArea: {
      flex: 1,
    },
    bottomNav: {
      flexDirection: 'row',
      height: 62,
      backgroundColor: colors.navBg,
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
