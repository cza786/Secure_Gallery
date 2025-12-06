import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export async function pickImages(options = {}) {
  const {
    allowsMultipleSelection = true,
    quality = 1,
    base64 = false,
    mediaTypes = ImagePicker.MediaTypeOptions.Images,
  } = options;

  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') return [];

  const supportsMultiple = Platform.OS !== 'web';
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes,
    allowsMultipleSelection: allowsMultipleSelection && supportsMultiple,
    quality,
    base64,
    selectionLimit: 0,
  });

  if (res.canceled) return [];
  const assets = res.assets || [];
  return assets.map(a => a.uri).filter(Boolean);
}