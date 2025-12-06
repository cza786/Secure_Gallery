// API URL configuration
const API_URL = 'http://192.168.18.100:8000';

/**
 * Converts a local image URI to a Blob for network transfer
 * @param {string} uri - Local file URI
 * @returns {Promise<Blob>} - Image as Blob
 */
export const convertUriToBlob = async (uri) => {
    try {
        const response = await fetch(uri);
        const blob = await response.blob();
        return blob;
    } catch (error) {
        console.error('Error converting URI to Blob:', error);
        throw new Error('Failed to convert image for upload');
    }
};

/**
 * Creates FormData with multiple images for batch processing
 * @param {Array<string>} imageURIs - Array of local image URIs
 * @returns {Promise<FormData>} - FormData ready for network transfer
 */
export const createFaceFormData = async (imageURIs) => {
    const formData = new FormData();

    for (let i = 0; i < imageURIs.length; i++) {
        const uri = imageURIs[i];
        const filename = uri.split('/').pop() || `image_${i}.jpg`;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        // For React Native, FormData expects objects with uri, name, and type
        formData.append('files', {
            uri: uri,
            name: filename,
            type: type,
        });
    }

    return formData;
};

/**
 * Scans multiple images for faces and groups them by identity
 * @param {Array<string>} imageURIs - Array of local image URIs
 * @param {Object} options - Configuration options
 * @param {string} options.backendUrl - Backend URL (optional, defaults to API_URL)
 * @param {number} options.timeout - Request timeout in ms (default: 60000)
 * @returns {Promise<Object>} - Face groups and metadata
 */
export const scanFacesWithBackend = async (imageURIs, options = {}) => {
    const {
        backendUrl = API_URL,
        timeout = 60000, // 60 seconds for batch processing
    } = options;

    if (!imageURIs || imageURIs.length === 0) {
        throw new Error('No images provided for face scanning');
    }

    try {
        // Create FormData with all images
        const formData = await createFaceFormData(imageURIs);

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        // Make API request
        const response = await fetch(`${backendUrl}/scan_faces`, {
            method: 'POST',
            body: formData,
            headers: {
                // Don't set Content-Type - let browser/RN set it with boundary
            },
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Check response status
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error: ${response.status} - ${errorText}`);
        }

        // Parse JSON response
        const data = await response.json();

        // Validate response structure
        if (!data.results || !Array.isArray(data.results)) {
            throw new Error('Invalid response format from server');
        }

        // Map filenames back to original URIs
        const uriMap = {};
        imageURIs.forEach(uri => {
            const filename = uri.split('/').pop();
            uriMap[filename] = uri;
        });

        // Replace filenames with original URIs in results
        const resultsWithUris = data.results.map(group => ({
            ...group,
            matched_uris: group.matched_uris.map(filename => uriMap[filename] || filename),
        }));

        return {
            ...data,
            results: resultsWithUris,
        };

    } catch (error) {
        // Handle specific error types with user-friendly messages
        if (error.name === 'AbortError') {
            throw new Error('Face recognition server is taking too long. Please try with fewer images.');
        } else if (error.message.includes('Network request failed') || error.message.includes('Failed to fetch')) {
            throw new Error('Cannot connect to face recognition server. Please ensure the backend is running.');
        } else if (error.message.includes('Server error')) {
            throw new Error(`Face recognition failed: ${error.message}`);
        } else if (error.message.includes('Invalid response')) {
            throw new Error('Received invalid data from server. Please try again.');
        } else {
            // Re-throw with original message if it's already user-friendly
            throw error;
        }
    }
};

/**
 * Transforms face recognition results into face group format
 * Expected backend format: { face_id, face_uris[] }
 * @param {Object} faceResults - Results from scanFacesWithBackend
 * @returns {Array<Object>} - Face groups in app format
 */
export const transformFaceResultsToGroups = (faceResults) => {
    if (!faceResults || !faceResults.results) {
        return [];
    }

    const faceGroups = [];

    for (const group of faceResults.results) {
        if (group.matched_uris && group.matched_uris.length >= 1) {
            // Transform to face group format
            const faceGroup = {
                face_id: group.face_id,
                face_uris: group.matched_uris,
                imageCount: group.matched_uris.length,
            };

            faceGroups.push(faceGroup);
        }
    }

    return faceGroups;
};

/**
 * Transforms face recognition results into duplicate group format
 * @param {Object} faceResults - Results from scanFacesWithBackend
 * @returns {Array<Object>} - Duplicate groups in app format
 */
export const transformFaceResultsToDuplicates = (faceResults) => {
    if (!faceResults || !faceResults.results) {
        return [];
    }

    const duplicateGroups = [];

    for (const group of faceResults.results) {
        if (group.matched_uris && group.matched_uris.length >= 2) {
            // First URI is the "original", rest are "duplicates"
            const [originalUri, ...duplicateUris] = group.matched_uris;

            const duplicateGroup = {
                originalUri: originalUri,
                duplicateCopies: duplicateUris.map(uri => ({
                    uri: uri,
                    matchScore: 0.95, // Face matches are high confidence
                    matchType: 'Face Match',
                    method: 'face-recognition',
                    confidence: 95,
                    isExact: false,
                    faceId: group.face_id,
                })),
            };

            duplicateGroups.push(duplicateGroup);
        }
    }

    return duplicateGroups;
};

export default {
    convertUriToBlob,
    createFaceFormData,
    scanFacesWithBackend,
    transformFaceResultsToGroups,
    transformFaceResultsToDuplicates,
};
