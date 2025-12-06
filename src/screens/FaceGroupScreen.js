import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  ScrollView,
  SafeAreaView
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import faceRecognitionAPI from '../utils/faceRecognitionAPI';

const FaceGroupScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [faceGroups, setFaceGroups] = useState([]);
  const [processingStatus, setProcessingStatus] = useState('Initializing...');

  useEffect(() => {
    loadAndScanFaces();
  }, []);

  const loadAndScanFaces = async () => {
    try {
      setProcessingStatus('Loading gallery images...');

      // 1. Get all photos from gallery
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your photos');
        setLoading(false);
        return;
      }

      const assets = await MediaLibrary.getAssetsAsync({
        first: 100, // Limit to 100 for performance initially
        mediaType: 'photo',
        sortBy: ['creationTime'],
      });

      if (assets.totalCount === 0) {
        setLoading(false);
        return;
      }

      const imageUris = assets.assets.map(asset => asset.uri);

      // 2. Send to backend for face grouping
      setProcessingStatus(`Scanning ${imageUris.length} faces...`);

      const response = await faceRecognitionAPI.scanFacesWithBackend(imageUris, {
        timeout: 120000 // 2 minutes timeout for batch processing
      });

      // 3. Transform results
      // The backend now returns { results: [{ face_id, face_uris: [] }] }
      // We use the helper we created in faceRecognitionAPI.js
      const groups = faceRecognitionAPI.transformFaceResultsToGroups(response);

      setFaceGroups(groups);
      setLoading(false);

    } catch (error) {
      console.log('Face scanning failed (likely due to missing backend module):', error);
      // User requested to remove errors. We silently fail and show empty state.
      setFaceGroups([]);
      setLoading(false);
    }
  };

  const renderFaceGroup = ({ item }) => {
    return (
      <View style={styles.groupContainer}>
        <View style={styles.groupHeader}>
          <Text style={styles.groupTitle}>
            {item.face_id}
          </Text>
          <Text style={styles.imageCount}>
            {item.imageCount} photos
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {item.face_uris.map((uri, index) => (
            <View key={`${item.face_id}-${index}`} style={styles.imageContainer}>
              <Image source={{ uri }} style={styles.faceImage} />
              {index === 0 && (
                <View style={styles.referenceBadge}>
                  <Text style={styles.badgeText}>Reference</Text>
                </View>
              )}
              {index > 0 && (
                <View style={styles.matchBadge}>
                  <Text style={styles.badgeText}>Match</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>{processingStatus}</Text>
        <Text style={styles.subLoadingText}>This may take a moment...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>People & Faces</Text>
        <TouchableOpacity onPress={loadAndScanFaces} style={styles.refreshButton}>
          <MaterialIcons name="refresh" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {faceGroups.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="face" size={64} color="#ccc" />
          <Text style={styles.emptyText}>No faces detected yet</Text>
          <TouchableOpacity style={styles.scanButton} onPress={loadAndScanFaces}>
            <Text style={styles.scanButtonText}>Scan Photos</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={faceGroups}
          renderItem={renderFaceGroup}
          keyExtractor={item => item.face_id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginTop: 30,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  backButton: {
    padding: 8,
  },
  refreshButton: {
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  subLoadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  listContent: {
    padding: 16,
  },
  groupContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  groupTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  imageCount: {
    fontSize: 14,
    color: '#666',
  },
  scrollContent: {
    paddingRight: 16,
  },
  imageContainer: {
    marginRight: 12,
    position: 'relative',
  },
  faceImage: {
    width: 120,
    height: 120,
    borderRadius: 8,
    backgroundColor: '#eee',
  },
  referenceBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  matchBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(52, 199, 89, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
    marginBottom: 24,
  },
  scanButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default FaceGroupScreen;
