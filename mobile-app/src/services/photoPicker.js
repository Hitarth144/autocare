import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// Asks for camera / gallery permission. If the user denied it earlier and the
// OS will no longer show its own prompt (canAskAgain === false), the old code
// just showed "Permission needed" forever. Here we offer to open Settings.
async function ensurePermission(fromCamera) {
  const current = fromCamera
    ? await ImagePicker.getCameraPermissionsAsync()
    : await ImagePicker.getMediaLibraryPermissionsAsync();
  if (current.granted) return true;

  const requested = current.canAskAgain
    ? fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()
    : current;
  if (requested.granted) return true;

  const what = fromCamera ? 'Camera' : 'Photo library';
  Alert.alert(
    `${what} permission needed`,
    requested.canAskAgain
      ? `${what} access is required to attach vehicle photos.`
      : `${what} access was denied earlier. Please enable it in Settings to attach vehicle photos.`,
    requested.canAskAgain
      ? [{ text: 'OK' }]
      : [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
  );
  return false;
}

// Opens the camera or the gallery. Returns an array of picked assets
// (empty if cancelled, permission missing, or an error occurred).
export async function pickVehiclePhotos(fromCamera) {
  try {
    const ok = await ensurePermission(fromCamera);
    if (!ok) return [];

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          allowsMultipleSelection: true,
        });

    if (result.canceled || !result.assets) return [];
    return result.assets;
  } catch (err) {
    Alert.alert(
      fromCamera ? 'Camera Error' : 'Gallery Error',
      err?.message || 'Could not open camera/gallery. Please try again.'
    );
    return [];
  }
}
