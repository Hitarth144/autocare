import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { pickVehiclePhotos } from '../../services/photoPicker';
import { colors } from '../../theme/colors';
import { getVehicleById } from '../../services/supabaseData';
import { classifyDamagePhoto } from '../../services/damagePredictionClient';

const ANGLE_SUGGESTIONS = ['Front', 'Rear', 'Left Side', 'Right Side', 'Roof / Other'];

export default function VehiclePhotoCaptureScreen({ navigation, route }) {
  const vehicleId = route?.params?.vehicleId;
  const [vehicle, setVehicle] = useState(null);
  const [loadingVehicle, setLoadingVehicle] = useState(true);
  const [vehicleError, setVehicleError] = useState('');

  // Each item: { uri, angle, status: 'pending' | 'classifying' | 'done', label, confidence }
  const [photos, setPhotos] = useState([]);

  useEffect(() => {
    let active = true;
    if (!vehicleId) {
      setVehicleError('A vehicle is required before capturing inspection photos.');
      setLoadingVehicle(false);
      return () => { active = false; };
    }
    getVehicleById(vehicleId).then((row) => {
      if (active) setVehicle(row);
    }).catch((error) => {
      if (active) setVehicleError(error.message || 'Could not load vehicle.');
    }).finally(() => { if (active) setLoadingVehicle(false); });
    return () => { active = false; };
  }, [vehicleId]);

  const addPhoto = async (fromCamera) => {
    const assets = await pickVehiclePhotos(fromCamera);
    if (assets.length === 0) return;

    const newEntries = assets.map((asset) => ({
      uri: asset.uri,
      angle: ANGLE_SUGGESTIONS[photos.length % ANGLE_SUGGESTIONS.length],
      status: 'classifying',
      label: null,
      confidence: null,
    }));

    setPhotos((prev) => [...prev, ...newEntries]);

    // Classify each new photo (gracefully falls back to "pending" if the
    // backend model endpoint isn't live yet — see damagePredictionClient.js)
    newEntries.forEach(async (entry) => {
      const result = await classifyDamagePhoto(entry.uri);
      setPhotos((prev) =>
        prev.map((p) =>
          p.uri === entry.uri
            ? { ...p, status: result.status, label: result.label, confidence: result.confidence }
            : p
        )
      );
    });
  };

  const removePhoto = (uri) => {
    setPhotos((prev) => prev.filter((p) => p.uri !== uri));
  };

  const handleContinue = () => {
    navigation.navigate('InspectionWizard', {
      vehicleId,
      capturedPhotos: photos, // carried forward so the inspection can reference/attach them
    });
  };

  const handleSkip = () => {
    Alert.alert('Skip photos?', 'You can still add photos later from the vehicle profile.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Skip', onPress: handleContinue },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backTouch} onPress={() => navigation.goBack()}>
          <Text style={styles.backTouchText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Photograph the Vehicle</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {loadingVehicle ? <Text style={styles.subtitle}>Loading vehicle…</Text> : null}
        {vehicleError ? <Text style={styles.subtitle}>{vehicleError}</Text> : null}
        <Text style={styles.subtitle}>
          {vehicle ? `${vehicle.regNumber} — ${vehicle.manufacturer} ${vehicle.model}` : 'New vehicle'}
          {'\n'}Take a few photos from different angles (front, sides, rear). Each one is checked
          automatically for visible damage (dent, scratch, crack, glass/lamp damage, flat tyre).
        </Text>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => addPhoto(true)}>
            <Text style={styles.actionBtnText}>📷 Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnSecondary]} onPress={() => addPhoto(false)}>
            <Text style={styles.actionBtnText}>🖼️ Choose from Gallery</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {photos.map((p) => (
            <View key={p.uri} style={styles.photoCard}>
              <Image source={{ uri: p.uri }} style={styles.photoImg} />
              <TouchableOpacity style={styles.removeBtn} onPress={() => removePhoto(p.uri)}>
                <Text style={styles.removeBtnText}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.photoAngle}>{p.angle}</Text>
              {p.status === 'classifying' && (
                <View style={styles.resultRow}>
                  <ActivityIndicator size="small" color={colors.primaryLight} />
                  <Text style={styles.resultPending}>  Checking...</Text>
                </View>
              )}
              {p.status === 'done' && (
                <Text style={styles.resultDone}>
                  {p.label?.replace('_', ' ')} ({Math.round((p.confidence || 0) * 100)}%)
                </Text>
              )}
              {p.status === 'pending' && (
                <Text style={styles.resultPending}>Not classified yet (model not connected)</Text>
              )}
            </View>
          ))}
        </View>

        {photos.length === 0 && (
          <Text style={styles.emptyHint}>No photos added yet.</Text>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={styles.skipBtnText}>Skip for now</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue}>
          <Text style={styles.continueBtnText}>Continue to Inspection ›</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backTouch: { paddingVertical: 6, paddingHorizontal: 8 },
  backTouchText: { color: colors.primaryLight, fontSize: 15, fontWeight: '600' },
  topBarTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  scroll: { padding: 16, paddingBottom: 40 },
  subtitle: { fontSize: 12, color: colors.textMuted, marginBottom: 16, lineHeight: 18 },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  actionBtn: {
    flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center',
  },
  actionBtnSecondary: { backgroundColor: '#1e293b', borderWidth: 1, borderColor: colors.cardBorder },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoCard: {
    width: '47%', backgroundColor: colors.card, borderRadius: 12, borderWidth: 1,
    borderColor: colors.cardBorder, padding: 8,
  },
  photoImg: { width: '100%', height: 110, borderRadius: 8, backgroundColor: '#000' },
  removeBtn: {
    position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center',
  },
  removeBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  photoAngle: { color: colors.text, fontSize: 11, fontWeight: '700', marginTop: 6 },
  resultRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  resultDone: { color: colors.success, fontSize: 11, fontWeight: '700', marginTop: 4, textTransform: 'capitalize' },
  resultPending: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
  emptyHint: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 20 },
  bottomBar: {
    flexDirection: 'row', gap: 10, padding: 16, borderTopWidth: 1, borderTopColor: colors.border,
  },
  skipBtn: {
    paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.cardBorder,
  },
  skipBtnText: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  continueBtn: {
    flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center',
  },
  continueBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
