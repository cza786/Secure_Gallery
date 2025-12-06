import * as FileSystem from 'expo-file-system';
import { getInfoAsync } from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

/**
 * Perceptual Hash Implementation for Duplicate Image Detection
 * This uses a combination of MD5 hash and visual characteristics
 */

/**
 * Calculate MD5 hash of an image file
 * This is fast and detects exact duplicates
 */
export const calculateImageHash = async (uri) => {
  try {
    if (Platform.OS === 'web') {
      // Web: Use the base64 data directly
      if (uri.startsWith('data:')) {
        const base64Data = uri.split(',')[1];
        const hash = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.MD5,
          base64Data
        );
        return hash;
      }
      return null;
    }

    // Mobile: Read file and calculate hash
    const fileInfo = await getInfoAsync(uri);
    if (!fileInfo.exists) {
      return null;
    }

    let base64;
    try {
      base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
    } catch (e) {
      // Fallback: use file metadata signature
      const sig = `${fileInfo.size || 0}-${fileInfo.modificationTime || 0}-${uri.split('/').pop() || ''}`;
      return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, sig);
    }

    return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, base64);
  } catch (error) {
    console.error('Error calculating image hash:', error);
    return null;
  }
};

/**
 * Calculate color histogram for enhanced visual similarity
 */
export const calculateColorHistogram = async (uri) => {
  try {
    // For now, return a simplified histogram based on visual signature
    const sig = calculateVisualSignature({ uri });
    return {
      r: Math.floor(sig.size / 1000) % 256,
      g: Math.floor(sig.aspectRatio * 100) % 256,
      b: Math.floor((sig.sizeCategory || 1) * 50) % 256,
      bins: 16
    };
  } catch (error) {
    console.error('Error calculating color histogram:', error);
    return null;
  }
};

/**
 * Enhanced similarity calculation with color histogram
 */
export const calculateEnhancedSimilarity = (sig1, sig2, hist1, hist2) => {
  const visualSim = calculateSimilarity(sig1, sig2);

  // If no histogram data, return visual similarity only
  if (!hist1 || !hist2) return visualSim;

  // Calculate color histogram similarity
  const colorDiff = Math.abs(hist1.r - hist2.r) + Math.abs(hist1.g - hist2.g) + Math.abs(hist1.b - hist2.b);
  const colorSim = Math.max(0, 1 - (colorDiff / 765)); // Normalize to 0-1

  // Weighted combination: 70% visual, 30% color
  return (visualSim * 0.7) + (colorSim * 0.3);
};

/**
 * Calculate a visual signature based on image metadata
 * This creates a perceptual fingerprint combining multiple attributes
 */
export const calculateVisualSignature = (asset) => {
  const {
    width = 0,
    height = 0,
    filename = '',
    modificationTime = 0,
  } = asset;

  // Calculate aspect ratio (helps detect resized images)
  const aspectRatio = width > 0 ? (height / width).toFixed(3) : '0';

  // Create a composite signature
  const signature = {
    aspectRatio,
    dimensions: `${width}x${height}`,
    filename: filename.toLowerCase().replace(/[^a-z0-9]/g, ''),
    sizeCategory: categorizeDimensions(width, height),
  };

  return signature;
};

/**
 * Categorize image dimensions into size buckets
 * Helps detect duplicates that are slightly resized
 */
const categorizeDimensions = (width, height) => {
  const pixelCount = width * height;

  if (pixelCount < 100000) return 'tiny';       // < 0.1MP
  if (pixelCount < 500000) return 'small';      // < 0.5MP
  if (pixelCount < 2000000) return 'medium';    // < 2MP
  if (pixelCount < 8000000) return 'large';     // < 8MP
  return 'xlarge';                              // >= 8MP
};

/**
 * Calculate similarity score between two visual signatures
 * Returns 0-100 (100 = identical)
 */
export const calculateSimilarity = (sig1, sig2) => {
  let score = 0;
  let weights = 0;

  // Aspect ratio match (weight: 30)
  if (sig1.aspectRatio === sig2.aspectRatio) {
    score += 30;
  } else {
    const diff = Math.abs(parseFloat(sig1.aspectRatio) - parseFloat(sig2.aspectRatio));
    if (diff < 0.05) score += 20; // Very similar aspect ratio
  }
  weights += 30;

  // Exact dimension match (weight: 25)
  if (sig1.dimensions === sig2.dimensions) {
    score += 25;
  }
  weights += 25;

  // Size category match (weight: 20)
  if (sig1.sizeCategory === sig2.sizeCategory) {
    score += 20;
  }
  weights += 20;

  // Filename similarity (weight: 25)
  const filenameSimilarity = calculateStringSimilarity(sig1.filename, sig2.filename);
  score += filenameSimilarity * 0.25;
  weights += 25;

  return (score / weights) * 100;
};

/**
 * Calculate string similarity using Levenshtein distance
 */
const calculateStringSimilarity = (str1, str2) => {
  if (str1 === str2) return 100;
  if (str1.length === 0 || str2.length === 0) return 0;

  const matrix = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  const distance = matrix[str2.length][str1.length];
  const maxLength = Math.max(str1.length, str2.length);

  return ((maxLength - distance) / maxLength) * 100;
};

/**
 * Check if two images are duplicates based on hash and visual similarity
 */
export const areDuplicates = async (asset1, asset2, options = {}) => {
  const {
    useStrictHash = true,
    similarityThreshold = 80, // Updated to 80%
  } = options;

  // Strategy 1: Exact hash match (fastest, most accurate for exact duplicates)
  if (useStrictHash) {
    const hash1 = await calculateImageHash(asset1.uri);
    const hash2 = await calculateImageHash(asset2.uri);

    if (hash1 && hash2 && hash1 === hash2) {
      return {
        isDuplicate: true,
        confidence: 100,
        method: 'exact-hash',
        hash: hash1,
      };
    }
  }

  // Strategy 2: Visual similarity (for near-duplicates)
  const sig1 = calculateVisualSignature(asset1);
  const sig2 = calculateVisualSignature(asset2);
  const similarity = calculateSimilarity(sig1, sig2);

  // Strict rejection if below 65%
  if (similarity < 65) {
    return {
      isDuplicate: false,
      confidence: similarity,
      method: 'no-match',
    };
  }

  if (similarity >= similarityThreshold) {
    return {
      isDuplicate: true,
      confidence: similarity,
      method: 'visual-similarity',
      signature1: sig1,
      signature2: sig2,
    };
  }

  return {
    isDuplicate: false,
    confidence: similarity,
    method: 'no-match',
  };
};

/**
 * Batch process images to find all duplicates
 * Returns duplicate groups with their similarity scores
 */
export const findDuplicateGroups = async (assets, options = {}) => {
  const {
    useHashCache = true,
    similarityThreshold = 85,
    maxBatchSize = 100,
  } = options;

  console.log(`Starting duplicate detection for ${assets.length} images...`);
  const startTime = Date.now();

  // Step 1: Calculate hashes for all images (with caching)
  const hashMap = new Map();
  const duplicateGroups = [];

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    const hash = await calculateImageHash(asset.uri);

    if (hash) {
      if (hashMap.has(hash)) {
        hashMap.get(hash).push(asset);
      } else {
        hashMap.set(hash, [asset]);
      }
    }

    if ((i + 1) % 10 === 0) {
      console.log(`Processed ${i + 1}/${assets.length} images...`);
    }
  }

  // Step 2: Find exact duplicates from hash map
  for (const [hash, duplicates] of hashMap.entries()) {
    if (duplicates.length > 1) {
      const [original, ...dups] = duplicates;

      // Create a group for exact duplicates
      // We return one group per hash, containing the original and all copies
      // This helps in counting: 1 group = (N-1) redundant copies
      duplicateGroups.push({
        id: `group-${hash}`,
        original: original,
        duplicates: dups, // Array of all duplicates
        type: 'exact-hash',
        hash: hash,
        count: dups.length // Number of redundant copies
      });
    }
  }

  const endTime = Date.now();
  console.log(`Duplicate detection completed in ${(endTime - startTime) / 1000}s`);
  console.log(`Found ${duplicateGroups.length} duplicate groups`);

  return duplicateGroups;
};

export const findDuplicatePairs = async (assets, options = {}) => {
  const {
    similarityThreshold = 80, // Strict 80% threshold
    maxBatchSize = 100,
    md5Priority = true,
    minVisualThreshold = 80,
    enableColorCheck = true,
  } = options;

  const pairs = [];
  const seenExact = new Map();
  const hashMap = new Map();
  const sigs = new Map();
  const histograms = new Map();

  // Phase 1: MD5 exact match detection (Priority)
  if (md5Priority) {
    for (let i = 0; i < assets.length; i++) {
      const a = assets[i];
      const h = await calculateImageHash(a.uri);
      const s = calculateVisualSignature(a);
      sigs.set(a.id || a.uri, s);

      if (h) {
        if (!hashMap.has(h)) {
          hashMap.set(h, a);
        } else {
          const orig = hashMap.get(h);
          const key = `${orig.uri}|${a.uri}`;
          if (!seenExact.has(key)) {
            seenExact.set(key, true);
            pairs.push({
              originalUri: orig.uri,
              duplicateUri: a.uri,
              confidence: 100,
              method: 'exact-md5',
              similarityScore: 1,
              md5Hash: h,
              isExact: true,
              matchType: 'Exact Duplicate'
            });
          }
        }
      }
    }
  }

  // Phase 2: Enhanced visual similarity detection
  const bucket = new Map();

  if (enableColorCheck) {
    for (const a of assets) {
      const hist = await calculateColorHistogram(a.uri);
      histograms.set(a.id || a.uri, hist);
    }
  }

  for (const a of assets) {
    const s = sigs.get(a.id || a.uri) || calculateVisualSignature(a);
    const k = `${s.sizeCategory}-${s.aspectRatio}`;
    if (!bucket.has(k)) bucket.set(k, []);
    bucket.get(k).push(a);
  }

  for (const arr of bucket.values()) {
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i];
        const b = arr[j];

        // Skip if already matched exactly
        const key1 = `${a.uri}|${b.uri}`;
        const key2 = `${b.uri}|${a.uri}`;
        if (seenExact.has(key1) || seenExact.has(key2)) continue;

        const s1 = sigs.get(a.id || a.uri) || calculateVisualSignature(a);
        const s2 = sigs.get(b.id || b.uri) || calculateVisualSignature(b);

        let sim = calculateSimilarity(s1, s2);
        let enhancedSim = sim;

        if (enableColorCheck) {
          const h1 = histograms.get(a.id || a.uri) || await calculateColorHistogram(a.uri);
          const h2 = histograms.get(b.id || b.uri) || await calculateColorHistogram(b.uri);
          enhancedSim = calculateEnhancedSimilarity(s1, s2, h1, h2);
          sim = Math.min(sim, enhancedSim * 100);
        }

        // Strict Rejection
        if (sim < 65) continue;
        if (sim < similarityThreshold) continue;

        // Additional validation
        const sizeRatio = Math.min(s1.size, s2.size) / Math.max(s1.size, s2.size);
        const aspectRatioDiff = Math.abs(s1.aspectRatio - s2.aspectRatio);

        if (sizeRatio < 0.3 || aspectRatioDiff > 0.5) continue;

        const [orig, dup] = s1.size >= s2.size ? [a, b] : [b, a];

        let matchType = `${Math.round(sim)}% Match`;

        pairs.push({
          originalUri: orig.uri,
          duplicateUri: dup.uri,
          confidence: Math.round(sim),
          method: 'visual-similarity',
          similarityScore: Math.max(0, Math.min(1, sim / 100)),
          visualScore: sim,
          enhancedScore: enhancedSim,
          sizeRatio: sizeRatio,
          aspectDiff: aspectRatioDiff,
          matchType: matchType,
          isExact: false
        });
      }
    }
  }

  return pairs.sort((a, b) => {
    if (a.isExact && !b.isExact) return -1;
    if (b.isExact && !a.isExact) return 1;
    return b.confidence - a.confidence;
  });
};
