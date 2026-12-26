import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  assignJobMechanic,
  createJob,
  fetchActiveMechanics,
  fetchJobsForCurrentUser,
  formatSupabaseError,
  getVehicleByRegistration,
  lookupCustomerByEmail,
  markJobDelivered,
  registerVehicle,
} from '../../services/supabaseData';

export default function WorkerDashboard() {
  const { user, logout } = useAuth();
  const { colors } = useTheme();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Registration form
  const [customerEmail, setCustomerEmail] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [mechanicIdInput, setMechanicIdInput] = useState('');
  const [activeMechanics, setActiveMechanics] = useState([]);

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchJobsForCurrentUser(user?.id);
      setJobs(data);
    } catch (err) {
      setError(formatSupabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    fetchActiveMechanics()
      .then(setActiveMechanics)
      .catch((err) => setError(formatSupabaseError(err)));
  }, []);

  const handleRegisterAndCreateJob = async () => {
    setError('');
    if (!customerEmail.trim() || !regNumber.trim()) {
      setError('Customer email and vehicle registration number are required.');
      return;
    }
    setSubmitting(true);
    try {
      const customer = await lookupCustomerByEmail(customerEmail);
      if (!customer?.id) {
        throw new Error('No customer account found for that email.');
      }

      const existingVehicle = await getVehicleByRegistration(regNumber);
      let vehicle = existingVehicle;
      if (existingVehicle) {
        if (existingVehicle.ownerId && existingVehicle.ownerId !== customer.id) {
          throw new Error('This registration number belongs to a different customer.');
        }
      } else {
        vehicle = await registerVehicle({
          ownerId: customer.id,
          registrationNumber: regNumber,
          make,
          model,
        });
      }

      await createJob({
        vehicleId: vehicle.id,
        customerId: customer.id,
        workerId: user.id,
      });

      setCustomerEmail('');
      setRegNumber('');
      setMake('');
      setModel('');
      await loadJobs();
    } catch (err) {
      setError(formatSupabaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignMechanic = async (jobId) => {
    if (!mechanicIdInput.trim()) {
      setError('Select an active mechanic above before assigning.');
      return;
    }
    setError('');
    try {
      await assignJobMechanic({ jobId, mechanicId: mechanicIdInput.trim() });
      await loadJobs();
    } catch (err) {
      setError(formatSupabaseError(err));
    }
  };

  const handleMarkDelivered = async (jobId) => {
    setError('');
    try {
      await markJobDelivered(jobId);
      await loadJobs();
    } catch (err) {
      setError(formatSupabaseError(err));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>WORKER PORTAL</Text>
            <Text style={[styles.title, { color: colors.text }]}>{user?.name}</Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Sign out?', 'Return to login screen.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: logout },
              ])
            }
            style={[styles.logoutBtn, { borderColor: colors.border }]}
          >
            <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12 }}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={{ color: '#ef4444', fontSize: 12 }}>{error}</Text>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Register Vehicle & Job</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            placeholder="Customer Email (must exist)"
            placeholderTextColor={colors.textMuted}
            value={customerEmail}
            onChangeText={setCustomerEmail}
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            placeholder="Registration Number (e.g. GJ01AB1234)"
            placeholderTextColor={colors.textMuted}
            value={regNumber}
            onChangeText={setRegNumber}
            autoCapitalize="characters"
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.half, { color: colors.text, borderColor: colors.border }]}
              placeholder="Make"
              placeholderTextColor={colors.textMuted}
              value={make}
              onChangeText={setMake}
            />
            <TextInput
              style={[styles.input, styles.half, { color: colors.text, borderColor: colors.border }]}
              placeholder="Model"
              placeholderTextColor={colors.textMuted}
              value={model}
              onChangeText={setModel}
            />
          </View>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={handleRegisterAndCreateJob}
            disabled={submitting}
          >
            <Text style={styles.primaryBtnText}>{submitting ? 'Saving...' : 'Register & Create Job'}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Assign Active Mechanic</Text>
          {activeMechanics.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>No active mechanics available.</Text>
          ) : (
            activeMechanics.map((mechanic) => (
              <TouchableOpacity
                key={mechanic.id}
                style={[
                  styles.smallBtn,
                  {
                    backgroundColor: mechanicIdInput === mechanic.id ? colors.primary : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setMechanicIdInput(mechanic.id)}
              >
                <Text style={{ color: mechanicIdInput === mechanic.id ? '#fff' : colors.text, fontWeight: '700', fontSize: 12 }}>
                  {mechanic.full_name || mechanic.email}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Cars in Process ({jobs.length})</Text>
          <TouchableOpacity onPress={loadJobs}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 16 }} />
        ) : jobs.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 8 }}>No active jobs found.</Text>
        ) : (
          jobs.map((job) => (
            <View key={job.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.regText, { color: colors.text }]}>
                  {job.vehicle?.registration_number || 'Vehicle'}
                </Text>
                <Text style={[styles.statusBadge, { color: colors.primary }]}>{String(job.status).toUpperCase()}</Text>
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
                {[job.vehicle?.make, job.vehicle?.model].filter(Boolean).join(' ') || 'Vehicle'}
              </Text>
              <View style={[styles.row, { marginTop: 10 }]}>
                {job.status === 'registered' && (
                  <TouchableOpacity
                    style={[styles.smallBtn, { backgroundColor: colors.primary }]}
                    onPress={() => handleAssignMechanic(job.id)}
                  >
                    <Text style={styles.primaryBtnText}>Assign Mechanic</Text>
                  </TouchableOpacity>
                )}
                {job.status === 'ready' && (
                  <TouchableOpacity
                    style={[styles.smallBtn, { backgroundColor: '#10b981' }]}
                    onPress={() => handleMarkDelivered(job.id)}
                  >
                    <Text style={styles.primaryBtnText}>Mark Delivered</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: 20, fontWeight: '800' },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  errorBox: { padding: 10, borderRadius: 10, backgroundColor: '#ef444415', borderWidth: 1, borderColor: '#ef444440' },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primaryBtn: { paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  smallBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  regText: { fontSize: 15, fontWeight: '800' },
  statusBadge: { fontSize: 11, fontWeight: '800' },
});
