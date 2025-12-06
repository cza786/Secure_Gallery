import axios from 'axios';
import { Platform } from 'react-native';

// Replace with your computer's local IP address
// For Android Emulator use '10.0.2.2'
// For iOS Simulator use 'localhost'
// For Physical Device use your LAN IP (e.g., 192.168.1.x)
const API_URL = 'http://192.168.18.100:8000';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'multipart/form-data',
    },
});

export const uploadImage = async (uri) => {
    const formData = new FormData();
    const filename = uri.split('/').pop();
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : `image`;

    formData.append('file', { uri, name: filename, type });

    try {
        const response = await api.post('/upload', formData);
        return response.data;
    } catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
};

export const encryptImage = async (fileId) => {
    const formData = new FormData();
    formData.append('file_id', fileId);
    try {
        const response = await api.post('/encrypt', formData, {
            responseType: 'blob', // Important for handling binary file response
        });
        return response; // We might need to handle blob to uri conversion
    } catch (error) {
        console.error('Encryption error:', error);
        throw error;
    }
};

export const decryptImage = async (fileId) => {
    const formData = new FormData();
    formData.append('file_id', fileId);
    try {
        const response = await api.post('/decrypt', formData, {
            responseType: 'blob',
        });
        return response;
    } catch (error) {
        console.error('Decryption error:', error);
        throw error;
    }
};

export const generateHash = async (fileId) => {
    const formData = new FormData();
    formData.append('file_id', fileId);
    try {
        const response = await api.post('/hash', formData);
        return response.data;
    } catch (error) {
        console.error('Hashing error:', error);
        throw error;
    }
};

export const detectDuplicate = async (fileId1, fileId2) => {
    const formData = new FormData();
    formData.append('file_id_1', fileId1);
    formData.append('file_id_2', fileId2);
    try {
        const response = await api.post('/detect-duplicate', formData);
        return response.data;
    } catch (error) {
        console.error('Duplicate detection error:', error);
        throw error;
    }
};

export const getImageUrl = (fileId) => {
    return `${API_URL}/load/${fileId}`;
}

export const detectFaces = async (fileId) => {
    const formData = new FormData();
    formData.append('file_id', fileId);
    try {
        const response = await api.post('/detect-faces', formData);
        return response.data;
    } catch (error) {
        console.error('Face detection error:', error);
        throw error;
    }
};

export default api;
