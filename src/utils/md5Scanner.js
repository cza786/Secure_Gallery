import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { getInfoAsync } from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid, Platform } from 'react-native';

const requestGalleryPermissions = async () => {
  if (Platform.OS === 'android') {
    const apiLevel = Platform.Version;
    if (apiLevel >= 33) {
      const res = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
      ]);
      return res[PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES] === PermissionsAndroid.RESULTS.GRANTED;
    }
    const res = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
    );
    return res === PermissionsAndroid.RESULTS.GRANTED;
  }
  const { status } = await MediaLibrary.requestPermissionsAsync();
  return status === 'granted';
};

const computeMd5ForAsset = async (asset) => {
  try {
    const info1 = await getInfoAsync(asset.uri, { md5: true });
    if (info1 && info1.md5) return info1.md5;
  } catch {}
  try {
    const assetInfo = await MediaLibrary.getAssetInfoAsync(asset);
    if (assetInfo && assetInfo.localUri) {
      const info2 = await getInfoAsync(assetInfo.localUri, { md5: true });
      if (info2 && info2.md5) return info2.md5;
    }
  } catch {}
  try {
    const base64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: 'base64' });
    const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, base64);
    return hash;
  } catch {}
  return null;
};

export const runMd5DuplicateScan = async () => {
  const granted = await requestGalleryPermissions();
  if (!granted) {
    await AsyncStorage.setItem('duplicates_md5', JSON.stringify([]));
    return [];
  }

  const allAssets = [];
  let page = await MediaLibrary.getAssetsAsync({ mediaType: 'photo', first: 200 });
  allAssets.push(...(page.assets || []));
  while (page.hasNextPage) {
    page = await MediaLibrary.getAssetsAsync({ mediaType: 'photo', first: 200, after: page.endCursor });
    allAssets.push(...(page.assets || []));
  }

  const map = new Map();
  const BATCH_SIZE = 50;
  for (let i = 0; i < allAssets.length; i += BATCH_SIZE) {
    const batch = allAssets.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(batch.map(async (a) => {
      const h = await computeMd5ForAsset(a);
      return { uri: a.uri, hash: h };
    }));
    for (const r of results) {
      if (!r.hash) continue;
      const arr = map.get(r.hash) || [];
      arr.push(r.uri);
      map.set(r.hash, arr);
    }
    await new Promise((res) => setTimeout(res, 0));
  }

  const groups = Array.from(map.entries())
    .map(([hash, files]) => ({ hash, files }))
    .filter((g) => g.files.length > 1);

  await AsyncStorage.setItem('duplicates_md5', JSON.stringify(groups));
  return groups;
};

export default runMd5DuplicateScan;