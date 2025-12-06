import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Storage utility functions for managing app data
 */

// User data management
export const saveUserData = async (userData) => {
  try {
    await AsyncStorage.setItem('user_data', JSON.stringify(userData));
    return true;
  } catch (error) {
    console.error('Error saving user data:', error);
    return false;
  }
};

export const getUserData = async () => {
  try {
    const data = await AsyncStorage.getItem('user_data');
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

// App lock management
export const saveAppPin = async (pin) => {
  try {
    await AsyncStorage.setItem('app_pin', pin);
    return true;
  } catch (error) {
    console.error('Error saving PIN:', error);
    return false;
  }
};

export const getAppPin = async () => {
  try {
    return await AsyncStorage.getItem('app_pin');
  } catch (error) {
    console.error('Error getting PIN:', error);
    return null;
  }
};

// Login state management
export const setLoginState = async (isLoggedIn) => {
  try {
    await AsyncStorage.setItem('is_logged_in', isLoggedIn ? 'true' : 'false');
    return true;
  } catch (error) {
    console.error('Error setting login state:', error);
    return false;
  }
};

export const getLoginState = async () => {
  try {
    const state = await AsyncStorage.getItem('is_logged_in');
    return state === 'true';
  } catch (error) {
    console.error('Error getting login state:', error);
    return false;
  }
};

// Folder data management
export const saveDuplicates = async (duplicates) => {
  try {
    await AsyncStorage.setItem('duplicates', JSON.stringify(duplicates));
    return true;
  } catch (error) {
    console.error('Error saving duplicates:', error);
    return false;
  }
};

export const getDuplicates = async () => {
  try {
    const data = await AsyncStorage.getItem('duplicates');
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting duplicates:', error);
    return [];
  }
};

// Clear all app data
export const clearAllData = async () => {
  try {
    await AsyncStorage.clear();
    return true;
  } catch (error) {
    console.error('Error clearing data:', error);
    return false;
  }
};
