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
import { uploadInspectionPhoto, invokeAiAgent } from './captureService';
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
        const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, '');
        if (!backendUrl) {
          throw new Error('Set EXPO_PUBLIC_BACKEND_URL in mobile-app/.env to the reachable backend URL.');
        }
        if (!photoBase64) {
          throw new Error('Could not convert the selected photo. Please select it again.');
        }

        setImagePath(null);
        console.info('[DamageDetection] Express API request started');
        const response = await fetch(`${backendUrl}/api/damage/detect`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: photoBase64 }),
        });
        console.info(`[DamageDetection] Backend response status: ${response.status}`);

        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.success) {
          throw new Error(payload?.message || `Damage detection failed (HTTP ${response.status}).`);
        }

        const predictions = Array.isArray(payload.predictions) ? payload.predictions : [];
        console.info(`[DamageDetection] Predictions received: ${predictions.length}`);
        const topConfidence = Number(payload.topConfidence) || 0;
        ai = {
          ok: true,
          task,
          data: { ...payload, predictions },
          confidence: topConfidence >= 85 ? 'high' : topConfidence >= 50 ? 'medium' : 'low',
          error: null,
        };
      } else {
        let uploadedPath = null;
        if (!mockMode) {
          uploadedPath = await uploadInspectionPhoto({
            uri: photoUri,
            vehicleId,
            inspectionId,
            fileName: `${task}-${component || 'photo'}-${Date.now()}`,
          });
        } else {
          uploadedPath = `${vehicleId || 'mock'}/${inspectionId || 'mock'}/${task}.jpg`;
        }

        setImagePath(uploadedPath);
        ai = await invokeAiAgent({
          task,
          imagePath: uploadedPath,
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

  if (step === 'review' && aiResult) {
    return (
      <ReviewScreen
        task={task}
        component={component}
        aiResult={aiResult}
        imagePath={imagePath}
        onConfirm={onConfirm}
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
              <Text style={styles.primaryText}>Upload & Analyze</Text>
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
