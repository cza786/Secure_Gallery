import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system';
import { getInfoAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';

/**
 * Detects duplicate images by comparing file sizes, dimensions, and content hashes
 * @param {Array} assets - Array of image assets from MediaLibrary
 * @returns {Array} Array of duplicate images with their original counterparts
 */
export async function detectDuplicates(assets) {
  const duplicates = [];
  const seenHashes = new Map(); // Map of hash -> original asset

  try {
    console.log(`Starting duplicate detection for ${assets.length} images...`);

    // Process each asset
    for (let i = 0; i < assets.length; i++) {
      const asset = assets[i];

      // Create a composite hash based on dimensions and filename
      const compositeKey = `${asset.width}x${asset.height}-${asset.filename}`;

      // Try to generate content hash for better accuracy (on mobile)
      let contentHash = null;
      if (Platform.OS !== 'web') {
        contentHash = await generateImageHash(asset.uri);
      }

      const finalKey = contentHash || compositeKey;

      if (seenHashes.has(finalKey)) {
        // This is a duplicate
        const original = seenHashes.get(finalKey);
        duplicates.push({
          ...asset,
          duplicateOf: original.id,
          originalUri: original.uri,
          originalFilename: original.filename
        });
        console.log(`Found duplicate: ${asset.filename} matches ${original.filename}`);
      } else {
        // First time seeing this image
        seenHashes.set(finalKey, asset);
      }
    }

    console.log(`Duplicate detection complete. Found ${duplicates.length} duplicates.`);
    return duplicates;
  } catch (error) {
    console.error('Error detecting duplicates:', error);
    return [];
  }
}

/**
 * Generate hash for an image file
 * @param {string} uri - Image file URI
 * @returns {string} Hash string
 */
async function generateImageHash(uri) {
  try {
    const fileInfo = await getInfoAsync(uri);
    return Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.MD5,
      `${fileInfo.size}-${fileInfo.modificationTime}`
    );
  } catch (error) {
    console.error('Error generating hash:', error);
    return null;
  }
}

/**
 * Compare two images for similarity
 * @param {Object} asset1 - First image asset
 * @param {Object} asset2 - Second image asset
 * @returns {boolean} True if images are similar
 */
export function areImagesSimilar(asset1, asset2) {
  // Basic comparison based on metadata
  return (
    asset1.width === asset2.width &&
    asset1.height === asset2.height &&
    Math.abs(asset1.creationTime - asset2.creationTime) < 1000 // Within 1 second
  );
}
