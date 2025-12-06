import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function FolderScreen({ route }) {
  const { folderName, folderType } = route.params;
  const [photos, setPhotos] = useState([]);
  const [groups, setGroups] = useState([]);
  const [pairs, setPairs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFolderPhotos();
  }, []);

  const loadFolderPhotos = async () => {
    try {
      if (folderType === 'duplicates') {
        const duplicatesPairsData = await AsyncStorage.getItem('duplicates_pairs');
        const folderData = await AsyncStorage.getItem('duplicates_folder');

        if (duplicatesPairsData) {
          const parsed = JSON.parse(duplicatesPairsData);
          setPairs(parsed);
        }

        if (folderData) {
          const metadata = JSON.parse(folderData);
          console.log('Duplicate Scan Info:', {
            scannedAt: metadata.scannedAt,
            totalScanned: metadata.totalPhotosScanned,
            duplicatesFound: metadata.totalCount
          });
        }
      }
      // Add more folder types here in Phase 2
      // Add more folder types here in Phase 2
    } catch (error) {
      console.error('Error loading folder photos:', error);
    }
    setLoading(false);
  };

  const renderPhoto = ({ item }) => (
    <View style={styles.photoContainer}>
      <Image source={{ uri: item.uri }} style={styles.photo} />
      {folderType === 'duplicates' && (
        <View style={styles.duplicateInfo}>
          <View style={[
            styles.duplicateLabel,
            item.confidence === 100 ? styles.exactDuplicate : styles.similarDuplicate
          ]}>
            <Text style={styles.duplicateLabelText}>
              {item.confidence === 100 ? 'Exact' : `${Math.round(item.confidence)}%`}
            </Text>
          </View>
          {item.method && (
            <View style={styles.methodLabel}>
              <Text style={styles.methodText}>
                {item.method === 'exact-hash' ? '🔐' : '👁️'}
              </Text>
            </View>
          )}
        </View>
      )}

    </View>
  );

  const renderPair = ({ item }) => (
    <View style={styles.pairRow}>
      <Image source={{ uri: item.originalUri }} style={styles.pairImage} />
      <Image source={{ uri: item.duplicateUri }} style={styles.pairImage} />
    </View>
  );

  const renderGroup = ({ item }) => {
    const data = [{ asset: item.original.asset, role: 'original' }, ...item.items];
    return (
      <View style={styles.groupRow}>
        <FlatList
          data={data}
          horizontal
          keyExtractor={(it, idx) => `${it?.asset?.id || it?.asset?.uri || idx}`}
          renderItem={({ item: it, index }) => (
            <View style={styles.groupImageWrap}>
              <Image source={{ uri: it.asset.uri }} style={styles.groupImage} />
              {it.role === 'original' && (
                <View style={styles.originalBadge}><Text style={styles.originalBadgeText}>Original</Text></View>
              )}
              {it.role !== 'original' && (
                <View style={styles.groupBadgeRow}>
                  <View style={[styles.duplicateLabel, (it.confidence === 100 || it.method === 'exact-hash') ? styles.exactDuplicate : styles.similarDuplicate]}>
                    <Text style={styles.duplicateLabelText}>
                      {(it.confidence === 100 || it.method === 'exact-hash') ? 'Exact' : `${Math.round(Number(it.confidence || 0))}%`}
                    </Text>
                  </View>
                  <View style={styles.methodLabel}>
                    <Text style={styles.methodText}>{it.method === 'exact-hash' || it.confidence === 100 ? '🔐' : '👁️'}</Text>
                  </View>
                </View>
              )}
            </View>
          )}
          showsHorizontalScrollIndicator={false}
        />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if ((folderType === 'duplicates' ? (pairs.length === 0 && groups.length === 0) : photos.length === 0)) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>No photos in this folder</Text>
        <Text style={styles.emptySubText}>
          {folderType === 'duplicates'
            ? 'Scan for duplicates from All Photos'
            : 'This feature is coming in Phase 2'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {folderType === 'duplicates' ? (
        pairs.length > 0 ? (
          <FlatList
            data={pairs}
            renderItem={renderPair}
            keyExtractor={(item, index) => `${item.originalUri}|${item.duplicateUri}|${index}`}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            contentContainerStyle={styles.groupList}
          />
        ) : (
          <FlatList
            data={groups}
            renderItem={renderGroup}
            keyExtractor={(item, index) => `${item.original?.id || index}`}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            contentContainerStyle={styles.groupList}
          />
        )
      ) : (
        <FlatList
          data={photos}
          renderItem={renderPhoto}
          keyExtractor={(item, index) => `${item.id}-${index}`}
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
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptySubText: {
    color: '#888',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  photoList: {
    padding: 2,
  },
  groupList: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  groupRow: {
    paddingHorizontal: 6,
  },
  pairRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  pairImage: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 6,
  },
  groupImageWrap: {
    width: 110,
    height: 110,
    marginRight: 8,
    borderRadius: 6,
    overflow: 'hidden',
  },
  groupImage: {
    width: '100%',
    height: '100%',
  },
  groupBadgeRow: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    right: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  originalBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  originalBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  photoContainer: {
    flex: 1 / 3,
    aspectRatio: 1,
    padding: 2,
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 5,
  },
  duplicateInfo: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    right: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  duplicateLabel: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  exactDuplicate: {
    backgroundColor: 'rgba(244, 67, 54, 0.9)', // Red for exact duplicates
  },
  similarDuplicate: {
    backgroundColor: 'rgba(255, 152, 0, 0.9)', // Orange for similar
  },
  duplicateLabelText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold',
  },
  methodLabel: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
  },
  methodText: {
    fontSize: 10,
  },

});
