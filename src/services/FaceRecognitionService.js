import AsyncStorage from '@react-native-async-storage/async-storage';

// NOTE: This is a scaffold for face recognition using face-api.js and tfjs-react-native.
// Full implementation requires bundling models into app assets and initializing tfjs.

const FACE_GROUPS_KEY = 'face:groups';
const FACE_DUPLICATES_KEY = 'duplicates_face_groups';

async function loadModels() {
  // TODO: load face-api.js / tfjs models from local assets
  // Placeholder: return true to indicate models would be loaded
  return true;
}

async function detectFacesInImage(uri, fileId) {
  // Call backend API to detect faces
  const api = require('./api');
  try {
    const result = await api.detectFaces(fileId);
    return result.encodings || [];
  } catch (error) {
    console.error('Face detection error:', error);
    return [];
  }
}

function distance(a, b) {
  // cosine distance or euclidean - placeholder
  if (!a || !b || a.length !== b.length) return 1.0;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) * (a[i] - b[i]);
  return Math.sqrt(sum);
}

async function groupFaces(faceDescriptorsByImage, threshold = 0.6) {
  // faceDescriptorsByImage: { uri: [desc1, desc2, ...], ... }
  // Simple greedy clustering
  const groups = [];
  for (const [uri, descs] of Object.entries(faceDescriptorsByImage)) {
    for (const desc of descs) {
      let placed = false;
      for (const g of groups) {
        const d = distance(desc, g.representative);
        if (d < threshold) {
          g.members.push({ uri, descriptor: desc });
          placed = true;
          break;
        }
      }
      if (!placed) {
        groups.push({
          id: `g_${groups.length + 1}`,
          representative: desc,
          members: [{ uri, descriptor: desc }],
          name: `Person ${groups.length + 1}`
        });
      }
    }
  }
  return groups;
}

async function saveGroups(groups) {
  await AsyncStorage.setItem(FACE_GROUPS_KEY, JSON.stringify(groups));
}

async function loadGroups() {
  const raw = await AsyncStorage.getItem(FACE_GROUPS_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function clearCache() {
  await AsyncStorage.removeItem(FACE_GROUPS_KEY);
}

async function saveFaceDuplicates(groups) {
  await AsyncStorage.setItem(FACE_DUPLICATES_KEY, JSON.stringify(groups));
}

async function loadFaceDuplicates() {
  const raw = await AsyncStorage.getItem(FACE_DUPLICATES_KEY);
  return raw ? JSON.parse(raw) : [];
}

export default {
  loadModels,
  detectFacesInImage,
  groupFaces,
  saveGroups,
  loadGroups,
  clearCache,
  saveFaceDuplicates,
  loadFaceDuplicates,
};
