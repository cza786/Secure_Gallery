import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FaceRecognitionService from '../services/FaceRecognitionService';

export default function DuplicatesScreen() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // Load MD5 duplicates
        const rawMd5 = await AsyncStorage.getItem('duplicates_md5');
        const md5Groups = rawMd5 ? JSON.parse(rawMd5) : [];

        // Load face-based duplicates
        const faceGroups = await FaceRecognitionService.loadFaceDuplicates() || [];

        // Transform MD5 groups to match face group format
        const transformedMd5 = (md5Groups || []).map(group => ({
          originalUri: group.files[0],
          duplicateCopies: group.files.slice(1).map(uri => ({
            uri,
            matchType: 'Exact Duplicate',
            method: 'md5',
            isExact: true,
          })),
          groupType: 'md5',
        }));

        // Mark face groups
        const markedFaceGroups = (faceGroups || []).map(group => ({
          ...group,
          groupType: 'face',
        }));

        // Merge and sort: face matches first, then exact duplicates
        const allGroups = [...markedFaceGroups, ...transformedMd5];
        allGroups.sort((a, b) => {
          if (a.groupType === 'face' && b.groupType !== 'face') return -1;
          if (a.groupType !== 'face' && b.groupType === 'face') return 1;
          return 0;
        });

        setGroups(allGroups);
      } catch (e) {
        console.error('Error loading duplicates:', e);
        setGroups([]);
      }
      setLoading(false);
    })();
  }, []);

  const getBadgeStyle = (matchType) => {
    if (matchType === 'Exact Duplicate') return styles.exactBadge;
    if (matchType === 'Face Match') return styles.faceBadge;
    return styles.matchBadge; // Visual matches
  };

  const formatMatchScore = (score) => {
    if (typeof score === 'string' && score.includes('%')) return score;
    const num = parseFloat(score);
    if (isNaN(num)) return 'Match';
    return `${Math.round(num)}% Match`;
  };

  const renderGroup = ({ item }) => {
    // Unified render for both types since we transformed them to have same structure
    if (item.duplicateCopies && item.duplicateCopies.length > 0) {
      return (
        <View style={styles.groupRow}>
          {/* Original Image on Left */}
          <View style={styles.originalCardContainer}>
            <View style={styles.imageCard}>
              <Image source={{ uri: item.originalUri }} style={styles.image} resizeMode="cover" />
              <View style={styles.originalBadge}>
                <Text style={styles.badgeText}>Original</Text>
              </View>
            </View>
          </View>

          {/* Duplicates in Horizontal ScrollView on Right */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.copiesScrollContainer}
            style={{ flex: 1 }}
          >
            {item.duplicateCopies.map((copy, index) => (
              <View key={`${item.originalUri}-copy-${index}`} style={styles.copyCardContainer}>
                <Image source={{ uri: copy.uri }} style={styles.copyImage} resizeMode="cover" />
                <View style={[styles.badge, getBadgeStyle(copy.matchType)]}>
                  <Text style={styles.badgeText}>
                    {copy.matchType === 'Exact Duplicate' ? 'Exact' : formatMatchScore(copy.matchType || copy.matchScore)}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <View style={styles.centered}><ActivityIndicator size="large" color="#4CAF50" /></View>
    );
  }

  if (groups.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>No duplicates found</Text>
        <Text style={styles.emptySubText}>Run a scan from the Gallery</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={groups}
        renderItem={renderGroup}
        keyExtractor={(item, idx) => `${item.hash}|${idx}`}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
  list: { paddingHorizontal: 16, paddingVertical: 16 },

  groupRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },

  originalCardContainer: {
    marginRight: 12,
  },

  imageCard: {
    width: 120,
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    marginRight: 12,
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: '#333',
  },

  copiesScrollContainer: {
    paddingRight: 8,
  },

  copyCardContainer: {
    width: 120,
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: '#333',
    marginRight: 12,
  },

  copyImage: { width: '100%', height: '100%' },
  image: { width: '100%', height: '100%' },

  badge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  originalBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(33,150,243,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  exactBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(76,175,80,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  matchBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(255,152,0,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  faceBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(33,150,243,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  emptyText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  emptySubText: { color: '#888', fontSize: 14, marginTop: 10 },
});