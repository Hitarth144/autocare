import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../../theme/colors';
import { uploadInspectionPhoto, invokeAiAgent, predictDamageWithToken } from './captureService';
import { ensureDraftInspection, saveDamageAssessment } from '../../services/supabaseData';
import { supabase } from '../../lib/supabase';
import ReviewScreen from './ReviewScreen';

/**
 * Reusable photo capture, compression, upload, AI analysis, and mechanic review flow.
 * Does NOT write to database tables; passes confirmed result to `onConfirm(result)`.
 */
export default function CaptureFlow({
  task,
  vehicleId,
  inspectionId,
  component,
  onConfirm,
  onCancel,
  mockMode = false,
}) {
  const [step, setStep] = useState('capture'); // 'capture' | 'preview' | 'processing' | 'review'
  const [photoUri, setPhotoUri] = useState(null);
  const [photoBase64, setPhotoBase64] = useState(null);
  const [imagePath, setImagePath] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [error, setError] = useState('');

  const pickImage = async (useCamera) => {
    setError('');
    try {
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        setError(
          useCamera
            ? 'Camera permission was denied. Please enable it in device settings.'
            : 'Gallery permission was denied. Please enable it in device settings.',
        );
        return;
      }

      const options = {
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7, // Compresses image before upload
        base64: task === 'damage',
      };

      const result = useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const asset = result.assets[0];
      setPhotoUri(asset.uri);
      setPhotoBase64(task === 'damage' ? asset.base64 || null : null);
      if (task === 'damage') {
        console.info('[DamageDetection] Image selected');
        console.info('[DamageDetection] Image URI received:', asset.uri);
        console.info(`[DamageDetection] Base64 conversion ${asset.base64 ? 'completed' : 'failed'}`);
        if (asset.base64) {
          console.info(`[DamageDetection] Image size: ${Math.floor((asset.base64.length * 3) / 4)} bytes`);
        }
      }
      setStep('preview');
    } catch (err) {
      setError(err.message || 'Could not capture image.');
    }
  };

  const handleUploadAndAnalyze = async () => {
    setError('');
    setStep('processing');
    try {
      let ai;
      if (task === 'damage') {
        ai = await predictDamageWithToken({ uri: photoUri });
      } else {
        ai = await invokeAiAgent({
          task,
          imagePath: null,
          component,
          mockMode,
        });
      }

      setAiResult(ai);
      setStep('review');
    } catch (err) {
      if (task === 'damage') {
        console.error('[DamageDetection] Inference failure details:', err?.message || err);
      }
      setError(err.message || 'Network or upload error. Please check your connection and retry.');
      setStep('preview');
    }
  };

  const handleConfirm = async (result) => {
    setError('');
    if (mockMode) {
      onConfirm?.(result);
      return;
    }

    let uploadedPath = null;
    try {
      const resolvedInspectionId = await ensureDraftInspection({ inspectionId, vehicleId });
      uploadedPath = await uploadInspectionPhoto({
        uri: photoUri,
        vehicleId,
        inspectionId: resolvedInspectionId,
        fileName: `${task}-${component || 'photo'}-${Date.now()}`,
      });
      setImagePath(uploadedPath);

      if (task === 'damage') {
        const data = result.data || {};
        let damageComponent = component;
        if (!damageComponent) {
          const finalClass = data.final_class || data.predicted_class || 'normal';
          if (finalClass === 'lamp_broken') damageComponent = 'headlight';
          else if (finalClass === 'glass_shatter') damageComponent = 'windshield';
          else if (finalClass === 'tire_flat') damageComponent = 'tyre';
          else damageComponent = 'body_panel';
        }
        await saveDamageAssessment({
          inspectionId: resolvedInspectionId,
          vehicleId,
          component: damageComponent,
          predicted_class: data.predicted_class,
          damage_confidence: data.damage_confidence,
          final_class: data.final_class,
          mechanic_confirmed: data.mechanic_confirmed,
          image_path: uploadedPath,
        });
      }

      onConfirm?.({ ...result, image_path: uploadedPath, inspectionId: resolvedInspectionId });
    } catch (err) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from('inspection-photos')
          .remove([uploadedPath]);
        if (cleanupError) {
          setError(`${err.message || 'Could not save the confirmed result.'} Photo cleanup also failed: ${cleanupError.message}`);
          setStep('review');
          return;
        }
      }
      setError(err.message || 'Could not save the confirmed result.');
      setStep('review');
    }
  };

  if (step === 'review' && aiResult) {
    return (
      <ReviewScreen
        task={task}
        component={component}
        aiResult={aiResult}
        imagePath={imagePath}
        onConfirm={handleConfirm}
        confirmError={error}
        onRetake={() => {
          setPhotoUri(null);
          setPhotoBase64(null);
          setAiResult(null);
          setStep('capture');
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Capture {component ? component.replace('_', ' ') : task}
      </Text>

      {mockMode && (
        <View style={styles.mockBanner}>
          <Text style={styles.mockText}>MOCK MODE ON</Text>
        </View>
      )}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {step === 'capture' && (
        <View style={styles.captureBox}>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => pickImage(true)}>
            <Text style={styles.primaryText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => pickImage(false)}>
            <Text style={styles.secondaryText}>Choose from Gallery</Text>
          </TouchableOpacity>
          {onCancel && (
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {step === 'preview' && photoUri && (
        <View style={styles.previewBox}>
          <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="contain" />
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                setPhotoUri(null);
                setPhotoBase64(null);
                setStep('capture');
              }}
            >
              <Text style={styles.secondaryText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleUploadAndAnalyze}>
              <Text style={styles.primaryText}>{error ? 'Retry Analysis' : 'Upload & Analyze'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {step === 'processing' && (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>
            {task === 'damage' ? 'Analyzing vehicle damage...' : 'Uploading photo & running AI agent...'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: 16, textTransform: 'capitalize' },
  mockBanner: { padding: 8, borderRadius: 8, backgroundColor: '#f59e0b20', borderWidth: 1, borderColor: colors.warning, marginBottom: 12 },
  mockText: { color: colors.warning, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  errorBox: { padding: 12, borderRadius: 10, backgroundColor: '#f43f5e15', borderWidth: 1, borderColor: colors.danger, marginBottom: 14 },
  errorText: { color: '#fda4af', fontSize: 12, textAlign: 'center' },
  captureBox: { gap: 12 },
  previewBox: { flex: 1, justifyContent: 'center', gap: 16 },
  previewImage: { width: '100%', height: 320, borderRadius: 14, backgroundColor: colors.card },
  row: { flexDirection: 'row', gap: 12 },
  primaryBtn: { flex: 1, backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primaryText: { color: '#020617', fontWeight: '800', fontSize: 14 },
  secondaryBtn: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  secondaryText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  cancelBtn: { paddingVertical: 12, alignItems: 'center' },
  cancelText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  centerBox: { alignItems: 'center', gap: 12, paddingVertical: 40 },
  loadingText: { color: colors.textMuted, fontSize: 13 },
});
