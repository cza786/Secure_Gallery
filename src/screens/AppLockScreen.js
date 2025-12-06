import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

export default function AppLockScreen({ navigation }) {
  const [pin, setPin] = useState('');
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState(1);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    checkAppLock();
    checkBiometric();
  }, []);

  const checkBiometric = async () => {
    if (Platform.OS === 'web') {
      setBiometricAvailable(false);
      return;
    }
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
    } catch (error) {
      console.log('Biometric not available on web');
      setBiometricAvailable(false);
    }
  };

  const checkAppLock = async () => {
    try {
      const savedPin = await AsyncStorage.getItem('app_pin');
      if (!savedPin) {
        setIsSetupMode(true);
      }
    } catch (error) {
      console.error('Error checking app lock:', error);
    }
  };

  const handleBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Secure Gallery',
        fallbackLabel: 'Use PIN',
      });

      if (result.success) {
        const isLoggedIn = await AsyncStorage.getItem('is_logged_in');
        if (isLoggedIn === 'true') {
          navigation.replace('Home');
        } else {
          navigation.replace('Login');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Biometric authentication failed');
    }
  };

  const handleSetupPin = async () => {
    if (step === 1) {
      if (pin.length !== 4) {
        Alert.alert('Error', 'PIN must be 4 digits');
        return;
      }
      setConfirmPin(pin);
      setPin('');
      setStep(2);
    } else {
      if (pin !== confirmPin) {
        Alert.alert('Error', 'PINs do not match');
        setPin('');
        setStep(1);
        return;
      }

      try {
        await AsyncStorage.setItem('app_pin', confirmPin);
        Alert.alert('Success', 'App lock setup complete!');
        const isLoggedIn = await AsyncStorage.getItem('is_logged_in');
        if (isLoggedIn === 'true') {
          navigation.replace('Home');
        } else {
          navigation.replace('Login');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to save PIN');
      }
    }
  };

  const handleUnlock = async () => {
    try {
      const savedPin = await AsyncStorage.getItem('app_pin');
      if (pin === savedPin) {
        const isLoggedIn = await AsyncStorage.getItem('is_logged_in');
        if (isLoggedIn === 'true') {
          navigation.replace('Home');
        } else {
          navigation.replace('Login');
        }
      } else {
        Alert.alert('Error', 'Incorrect PIN');
        setPin('');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to unlock');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔒</Text>
      <Text style={styles.subtitle}>
        {isSetupMode
          ? step === 1
            ? 'Setup App Lock PIN'
            : 'Confirm Your PIN'
          : 'Enter PIN to Unlock'}
      </Text>

      <TextInput
        style={styles.pinInput}
        value={pin}
        onChangeText={setPin}
        keyboardType="number-pad"
        maxLength={4}
        secureTextEntry
        placeholder="Enter 4-digit PIN"
        placeholderTextColor="#666"
      />

      <TouchableOpacity
        style={styles.button}
        onPress={isSetupMode ? handleSetupPin : handleUnlock}
      >
        <Text style={styles.buttonText}>
          {isSetupMode ? (step === 1 ? 'Next' : 'Confirm') : 'Unlock'}
        </Text>
      </TouchableOpacity>

      {!isSetupMode && biometricAvailable && (
        <TouchableOpacity
          style={styles.biometricButton}
          onPress={handleBiometricAuth}
        >
          <Text style={styles.biometricText}>Use Biometric</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 80,
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 40,
    textAlign: 'center',
  },
  pinInput: {
    backgroundColor: '#2a2a2a',
    color: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 24,
    textAlign: 'center',
    width: 200,
    letterSpacing: 10,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    width: 200,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  biometricButton: {
    marginTop: 20,
    padding: 15,
  },
  biometricText: {
    color: '#4CAF50',
    fontSize: 16,
  },
});
