import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { runMd5DuplicateScan } from '../utils/md5Scanner';
import { pickImages } from '../utils/filePicker';
import FaceRecognitionService from '../services/FaceRecognitionService';
import { uploadImage } from '../services/api';

export default function GalleryScreen({ navigation }) {
  const [photos, setPhotos] = useState([]);
  const [referenceOriginal, setReferenceOriginal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [faceScanning, setFaceScanning] = useState(false);
  const [faceCount, setFaceCount] = useState(0);

  const groupDuplicatePairs = (pairs) => {
    const map = new Map();
    for (const p of pairs) {
      const key = p.originalUri;
      const prev = map.get(key) || { originalUri: key, duplicateCopies: [] };
      const score = Number(p.similarityScore || 0);

      // Determine match type based on method and confidence
      let label;
      if (p.method === 'exact-md5' || p.isExact) {
        label = 'Exact Match';
      } else if (p.matchType) {
        label = p.matchType; // Use the enhanced match type from new logic
      } else {
        label = score >= 0.95 ? 'Very Similar' : `${Math.round(score * 100)}% Match`;
      }

      prev.duplicateCopies.push({
        uri: p.duplicateUri,
        matchScore: score,
        matchType: label,
        method: p.method,
        confidence: p.confidence,
        isExact: p.isExact || false
      });
      map.set(key, prev);
    }
    return Array.from(map.values());
  };

  const buildPriorityGroups = (pairs, referenceUri) => {
    if (!referenceUri) return groupDuplicatePairs(pairs);
    const priority = [];
    const rest = [];
    for (const p of pairs) {
      // For user-selected original, only show 80%+ matches (exact matches always shown)
      const meetsThreshold = p.isExact || p.method === 'exact-md5' || (p.confidence || 0) >= 80;
      if (p.originalUri === referenceUri && meetsThreshold) {
        priority.push(p);
      } else {
        rest.push(p);
      }
    }
    const priorityGroup = groupDuplicatePairs(priority);
    const restGroups = groupDuplicatePairs(rest);
    return [...priorityGroup, ...restGroups];
  };

  useEffect(() => {
    loadPhotos();
    loadDuplicateCount();
    (async () => {
      const saved = await AsyncStorage.getItem('reference_original_uri');
      if (saved) setReferenceOriginal(saved);
    })();
  }, []);



  const loadDuplicateCount = async () => {
    try {
      const raw = await AsyncStorage.getItem('duplicates_md5');
      if (raw) {
        const groups = JSON.parse(raw);
        setDuplicateCount(Array.isArray(groups) ? groups.length : 0);
      }
    } catch (error) {
      console.error('Error loading duplicate count:', error);
    }
  };

  const loadPhotos = async () => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      const granted = status === 'granted';

      if (!granted) {
        Alert.alert('Gallery Permission Required', 'Permission denied.');
        setLoading(false);
        return;
      }

      const assets = await MediaLibrary.getAssetsAsync({
        mediaType: 'photo',
        first: 100,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });

      setPhotos(assets.assets);
      setLoading(false);
    } catch (error) {
      console.error('Error loading photos:', error);
      Alert.alert('Error', 'Failed to load photos from gallery');
      setLoading(false);
    }
  };

  const handleScanDuplicates = async () => {
    if (photos.length === 0) {
      Alert.alert('No Photos', 'Your gallery is empty. Please add some photos to your device gallery first.');
      return;
    }

    setScanning(true);
    try {
      const groups = await runMd5DuplicateScan();
      setDuplicateCount(groups.length);
      Alert.alert('Scan Complete', `Found ${groups.length} duplicate groups.`);
      navigation.navigate('Duplicates');
    } catch (error) {
      console.error('Error scanning duplicates:', error);
      Alert.alert('Error', 'Failed to scan for duplicates. Please try again.');
    }
    setScanning(false);
  };



  const handlePickAndScan = async () => {
    const selected = await pickImages();
    if (!selected || selected.length === 0) return;

    setScanning(true);
    try {
      const assets = selected.map((u, i) => ({ id: `sel-${i}`, uri: u, filename: u.split('/').pop() }));

      const duplicatePairs = await findDuplicatePairs(assets, {
        similarityThreshold: 80, // Only show 80%+ similarity
        maxBatchSize: 100,
        md5Priority: true,
        minVisualThreshold: 80, // Only show 80%+ similarity
      });
      const duplicateGroups = buildPriorityGroups(duplicatePairs, referenceOriginal);

      await AsyncStorage.setItem('duplicates_pairs', JSON.stringify(duplicatePairs));
      await AsyncStorage.setItem('duplicates_groups', JSON.stringify(duplicateGroups));
      await AsyncStorage.setItem('duplicates_folder', JSON.stringify({
        folderName: 'Duplicates',
        folderType: 'duplicates',
        photos: duplicatePairs,
        totalCount: duplicatePairs.length,
        scannedAt: new Date().toISOString(),
        totalPhotosScanned: selected.length,
        detectionMethod: 'perceptual-hash',
      }));
      setDuplicateCount(duplicatePairs.length);

      const priorityCount = referenceOriginal ? duplicateGroups.find(g => g.originalUri === referenceOriginal)?.duplicateCopies?.length || 0 : 0;
      Alert.alert('Scan Complete', `Selected ${selected.length} photos. Found ${duplicatePairs.length} duplicates ≥80% (${priorityCount} for reference original).`);
      navigation.navigate('Duplicates');
    } catch (e) {
      Alert.alert('Error', 'Failed to scan selected images.');
    }
    setScanning(false);
  };

  const handleScanFaces = async () => {
    if (photos.length === 0) {
      Alert.alert('No Photos', 'Your gallery is empty. Please add some photos to your device gallery first.');
      return;
    }

    setFaceScanning(true);
    try {
      // Gather all image URIs from gallery
      const assets = await MediaLibrary.getAssetsAsync({ mediaType: 'photo', first: 100 });
      const items = assets.assets || [];
      const imageURIs = items.map(item => item.uri);

      if (imageURIs.length === 0) {
        Alert.alert('No Images', 'No images found to scan.');
        setFaceScanning(false);
        return;
      }

      // Import the face recognition API utility
      const { scanFacesWithBackend, transformFaceResultsToDuplicates } = require('../utils/faceRecognitionAPI');

      // Call backend to scan faces
      const faceResults = await scanFacesWithBackend(imageURIs, {
        timeout: 90000, // 90 seconds for large batches
      });

      // Transform face groups into duplicate format
      const duplicateGroups = transformFaceResultsToDuplicates(faceResults);

      // Save to AsyncStorage with distinct key
      await FaceRecognitionService.saveFaceDuplicates(duplicateGroups);
      setFaceCount(duplicateGroups.length);

      // Also save metadata for the face duplicates folder
      await AsyncStorage.setItem('face_duplicates_folder', JSON.stringify({
        folderName: 'Face Duplicates',
        folderType: 'face_duplicates',
        photos: duplicateGroups,
        totalCount: duplicateGroups.length,
        scannedAt: new Date().toISOString(),
        totalPhotosScanned: imageURIs.length,
        detectionMethod: 'face-recognition',
        totalFaces: faceResults.total_faces,
        totalGroups: faceResults.total_groups,
        processingTime: faceResults.processing_time,
      }));

      Alert.alert(
        'Face Scan Complete',
        `Scanned ${imageURIs.length} photos.\nFound ${faceResults.total_faces} faces.\nGrouped into ${duplicateGroups.length} duplicate sets.`
      );
      navigation.navigate('Duplicates');
    } catch (error) {
      console.error('Face scan error:', error);
      // Error messages are already user-friendly from faceRecognitionAPI
      Alert.alert('Face Scan Error', error.message || 'Failed to scan faces. Please try again.');
    }
    setFaceScanning(false);
  };

  const handlePhotoLongPress = (uri) => {
    Alert.alert(
      'Set as Reference Original',
      'Use this image as the reference original for duplicate detection?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Set Original',
          onPress: async () => {
            await AsyncStorage.setItem('reference_original_uri', uri);
            setReferenceOriginal(uri);
            Alert.alert('Reference Original Set', 'This image is now your reference original.');
          },
        },
      ]
    );
  };

  const renderPhoto = ({ item }) => (
    <TouchableOpacity
      style={styles.photoContainer}
      onLongPress={() => handlePhotoLongPress(item.uri)}
    >
      <Image source={{ uri: item.uri }} style={styles.photo} />
      {referenceOriginal === item.uri && (
        <View style={styles.refBadge}>
          <Text style={styles.refBadgeText}>ORIGINAL</Text>
        </View>
      )}

    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading photos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gallery</Text>
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>{photos.length} Photos</Text>
          {duplicateCount > 0 && (
            <Text style={styles.duplicateStats}>{duplicateCount} Duplicates Found</Text>
          )}
        </View>
      </View>

      <View style={styles.toolbar}>
        <TouchableOpacity
          style={[styles.scanButton, scanning && styles.scanningButton]}
          onPress={handleScanDuplicates}
          disabled={scanning}
        >
          <Text style={styles.scanButtonText}>
            {scanning ? '⏳ Scanning...' : '🔍 Scan Duplicates'}
          </Text>
        </TouchableOpacity>
        <View style={{ height: 12 }} />
        <TouchableOpacity
          style={[styles.scanButton, scanning && styles.scanningButton]}
          onPress={handlePickAndScan}
          disabled={scanning}
        >
          <Text style={styles.scanButtonText}>
            📥 Pick & Scan
          </Text>
        </TouchableOpacity>
        <View style={{ height: 12 }} />
        <TouchableOpacity
          style={[styles.scanButton, faceScanning && styles.scanningButton]}
          onPress={handleScanFaces}
          disabled={faceScanning}
        >
          <Text style={styles.scanButtonText}>
            {faceScanning ? '⏳ Scanning Faces...' : '😊 Scan Faces'}
          </Text>
        </TouchableOpacity>
      </View>

      {photos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📷</Text>
          <Text style={styles.emptyText}>No Photos in Gallery</Text>
          <Text style={styles.emptySubText}>
            Please grant gallery permission to access your photos
          </Text>
        </View>
      ) : (
        <FlatList
          data={photos}
          renderItem={renderPhoto}
          keyExtractor={(item) => item.id}
          numColumns={3}
          contentContainerStyle={styles.photoList}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
  },
  header: {
    padding: 15,
    backgroundColor: '#252525',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  statsText: {
    color: '#888',
    fontSize: 14,
  },
  duplicateStats: {
    color: '#ff9800',
    fontSize: 14,
    fontWeight: '600',
  },
  toolbar: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  scanButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  scanningButton: {
    backgroundColor: '#ff9800',
  },
  scanButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  emptySubText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
  },
  photoList: {
    padding: 2,
  },
  photoContainer: {
    flex: 1 / 3,
    aspectRatio: 1,
    padding: 2,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 5,
  },

  refBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#2196F3',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  refBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
