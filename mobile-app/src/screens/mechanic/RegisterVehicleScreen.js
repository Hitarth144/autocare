import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';
import { useAuth } from '../../context/AuthContext';
import { AppIcon } from '../../components/ui';

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
const VEHICLE_CLASSES = ['Hatchback', 'Sedan', 'SUV'];
const USAGE_TYPES = ['City', 'Highway', 'Mixed'];

export default function RegisterVehicleScreen({ navigation }) {
  const { user } = useAuth();

  const [regNumber, setRegNumber] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const [year, setYear] = useState('2023');
  const [fuelType, setFuelType] = useState('Petrol');
  const [vehicleClass, setVehicleClass] = useState('Sedan');
  const [usageType, setUsageType] = useState('City');
  const [odometerKm, setOdometerKm] = useState('');

  // Customer details
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerAddress, setOwnerAddress] = useState('');
  const [existingOwnerVehicles, setExistingOwnerVehicles] = useState([]);
  const [isReturningCustomer, setIsReturningCustomer] = useState(false);

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePhoneChange = (text) => {
    setOwnerPhone(text);
    const clean = text.trim();
    if (clean.length >= 10) {
      const profile = dataStore.getOwnerProfile(clean);
      const userVehicles = dataStore.getOwnerVehicles(clean);
      if (profile || userVehicles.length > 0) {
        setIsReturningCustomer(true);
        setExistingOwnerVehicles(userVehicles);
        if (!ownerName && profile?.name) setOwnerName(profile.name);
        if (!ownerEmail && profile?.email) setOwnerEmail(profile.email);
        if (!ownerAddress && profile?.address) setOwnerAddress(profile.address);
      } else {
        setIsReturningCustomer(false);
        setExistingOwnerVehicles([]);
      }
    } else {
      setIsReturningCustomer(false);
      setExistingOwnerVehicles([]);
    }
  };

  const handleRegister = () => {
    setError('');

    const cleanReg = regNumber.trim().toUpperCase();
    const cleanMake = manufacturer.trim();
    const cleanModel = model.trim();
    const cleanOdo = odometerKm.trim();
    const cleanPhone = ownerPhone.trim();

    if (!cleanReg) {
      setError('Vehicle registration number is required.');
      return;
    }
    if (!cleanMake || !cleanModel) {
      setError('Manufacturer and model are required.');
      return;
    }
    if (!cleanOdo || isNaN(Number(cleanOdo))) {
      setError('Valid current odometer reading is required.');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      setError('A valid 10-digit customer mobile number is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      const newVehicle = dataStore.createVehicle(
        {
          regNumber: cleanReg,
          manufacturer: cleanMake,
          model: cleanModel,
          variant: variant.trim(),
          year: parseInt(year, 10) || new Date().getFullYear(),
          fuelType,
          vehicleClass,
          usageType,
          odometerKm: parseInt(cleanOdo, 10),
          ownerName: ownerName.trim() || 'Valued Customer',
          ownerPhone: cleanPhone,
          ownerEmail: ownerEmail.trim().toLowerCase(),
          ownerAddress: ownerAddress.trim(),
        },
        {
          id: user?.mechanicId || '1001',
          name: user?.name || 'Mechanic',
        }
      );

      Alert.alert(
        'Vehicle Registered',
        `${cleanReg} has been registered successfully. Let's photograph the car and start its first inspection.`,
        [
          {
            text: 'Continue',
            onPress: () => {
              navigation.navigate('VehiclePhotoCapture', { vehicleId: newVehicle.id });
            },
          },
        ]
      );
    } catch (err) {
      setError(err.message || 'Failed to register vehicle.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backTouch}
          onPress={() => navigation.navigate('VehicleSearch')}
        >
          <Text style={styles.backTouchText}>‹ Search</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>New Vehicle Registration</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subtitle}>
          Registering a vehicle creates its permanent digital service passport and links it to the customer.
        </Text>

        <View style={styles.card}>
          {error ? (
            <View style={styles.errorContainer}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><AppIcon name="alert-circle-outline" size={17} color={colors.danger} /><Text style={styles.errorText}>{error}</Text></View>
            </View>
          ) : null}

          <Text style={styles.sectionHeading}>1. Vehicle Specifications</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Vehicle Registration Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. GJ-01-AB-1234"
              placeholderTextColor={colors.textMuted}
              value={regNumber}
              onChangeText={setRegNumber}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Manufacturer *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Hyundai"
                placeholderTextColor={colors.textMuted}
                value={manufacturer}
                onChangeText={setManufacturer}
              />
            </View>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Model *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Creta"
                placeholderTextColor={colors.textMuted}
                value={model}
                onChangeText={setModel}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Variant / Trim</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. SX(O) Turbo"
                placeholderTextColor={colors.textMuted}
                value={variant}
                onChangeText={setVariant}
              />
            </View>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Year *</Text>
              <TextInput
                style={styles.input}
                placeholder="2023"
                placeholderTextColor={colors.textMuted}
                value={year}
                onChangeText={setYear}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Fuel Type *</Text>
            <View style={styles.fuelTypeRow}>
              {FUEL_TYPES.map((ft) => (
                <TouchableOpacity
                  key={ft}
                  style={[styles.fuelPill, fuelType === ft && styles.fuelPillActive]}
                  onPress={() => setFuelType(ft)}
                >
                  <Text
                    style={[styles.fuelPillText, fuelType === ft && styles.fuelPillTextActive]}
                  >
                    {ft}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Vehicle Class *</Text>
            <View style={styles.fuelTypeRow}>
              {VEHICLE_CLASSES.map((vc) => (
                <TouchableOpacity
                  key={vc}
                  style={[styles.fuelPill, vehicleClass === vc && styles.fuelPillActive]}
                  onPress={() => setVehicleClass(vc)}
                >
                  <Text
                    style={[styles.fuelPillText, vehicleClass === vc && styles.fuelPillTextActive]}
                  >
                    {vc}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.classHint}>
              Used to judge brake pad wear against this vehicle's own spec, not a flat number for every car.
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Usage Type *</Text>
            <View style={styles.fuelTypeRow}>
              {USAGE_TYPES.map((ut) => (
                <TouchableOpacity
                  key={ut}
                  style={[styles.fuelPill, usageType === ut && styles.fuelPillActive]}
                  onPress={() => setUsageType(ut)}
                >
                  <Text
                    style={[styles.fuelPillText, usageType === ut && styles.fuelPillTextActive]}
                  >
                    {ut}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.classHint}>
              Highway driving wears brakes, tyres and suspension faster than city driving — used by the health-score model as context, not a fixed penalty.
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Current Odometer (km) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 34800"
              placeholderTextColor={colors.textMuted}
              value={odometerKm}
              onChangeText={setOdometerKm}
              keyboardType="numeric"
            />
          </View>

          <Text style={[styles.sectionHeading, { marginTop: 18 }]}>
            2. Customer & Ownership
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Customer Mobile Phone *</Text>
            <TextInput
              style={styles.input}
              placeholder="10-digit mobile number"
              placeholderTextColor={colors.textMuted}
              value={ownerPhone}
              onChangeText={handlePhoneChange}
              keyboardType="phone-pad"
            />
            {isReturningCustomer && (
              <View style={styles.returningBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><AppIcon name="check-circle-outline" size={17} color={colors.success} /><Text style={styles.returningTitle}>Returning Customer Profile Detected</Text></View>
                <Text style={styles.returningSub}>
                  This customer already has {existingOwnerVehicles.length} car(s) registered. Adding this will register vehicle #{existingOwnerVehicles.length + 1} to their garage:
                </Text>
                <View style={styles.returningTagsRow}>
                  {existingOwnerVehicles.map((ev) => (
                    <View key={ev.id} style={styles.returningTag}>
                      <Text style={styles.returningTagText}>{ev.regNumber} ({ev.model})</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Customer Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Rajesh Sharma"
              placeholderTextColor={colors.textMuted}
              value={ownerName}
              onChangeText={setOwnerName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. rajesh@example.com"
              placeholderTextColor={colors.textMuted}
              value={ownerEmail}
              onChangeText={setOwnerEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Residential / Office Address (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Vastrapur, Ahmedabad"
              placeholderTextColor={colors.textMuted}
              value={ownerAddress}
              onChangeText={setOwnerAddress}
            />
          </View>

          <TouchableOpacity
            style={[styles.btn, isSubmitting && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            <Text style={styles.btnText}>
              {isSubmitting ? 'Registering...' : 'Save & Open Vehicle Profile'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
    fontSize: 16,
    fontWeight: '700',
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 16,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  errorContainer: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.text,
  },
  fuelTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  fuelPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  fuelPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryLight,
  },
  fuelPillText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  fuelPillTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  classHint: {
    fontSize: 10.5,
    color: colors.textMuted,
    marginTop: 5,
    lineHeight: 14,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  returningBox: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#064e3b33',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#05966955',
  },
  returningTitle: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  returningSub: {
    color: '#a7f3d0',
    fontSize: 11,
    lineHeight: 15,
  },
  returningTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  returningTag: {
    backgroundColor: '#064e3b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  returningTagText: {
    color: '#ecfdf5',
    fontSize: 11,
    fontWeight: '600',
  },
});
