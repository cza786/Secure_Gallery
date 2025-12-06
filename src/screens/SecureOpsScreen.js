import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    Image,
    Alert,
    ActivityIndicator,
    Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import * as ImagePicker from 'expo-image-picker';
import GlassCard from '../components/GlassCard';
import CustomButton from '../components/CustomButton';
import { uploadImage, encryptImage, decryptImage, generateHash, detectDuplicate } from '../services/api';
import theme from '../theme';

export default function SecureOpsScreen() {
    const [selectedImage, setSelectedImage] = useState(null);
    const [uploadedFileId, setUploadedFileId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [secondImage, setSecondImage] = useState(null);
    const [secondFileId, setSecondFileId] = useState(null);

    const pickImage = async (setUri, setFileId) => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 1,
        });

        if (!result.canceled) {
            setUri(result.assets[0].uri);
            setResult(null);
            handleUpload(result.assets[0].uri, setFileId);
        }
    };

    const handleUpload = async (uri, setFileId) => {
        setLoading(true);
        try {
            const result = await uploadImage(uri);
            setFileId(result.id);
            Alert.alert('Success', 'Image uploaded successfully');
        } catch (error) {
            Alert.alert('Error', 'Failed to upload image');
        } finally {
            setLoading(false);
        }
    };

    const handleEncrypt = async () => {
        if (!uploadedFileId) return;
        setLoading(true);
        try {
            await encryptImage(uploadedFileId);
            setResult({ type: 'success', message: 'Image encrypted successfully!' });
        } catch (error) {
            Alert.alert('Error', 'Encryption failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDecrypt = async () => {
        if (!uploadedFileId) return;
        setLoading(true);
        try {
            await decryptImage(uploadedFileId);
            setResult({ type: 'success', message: 'Image decrypted successfully!' });
        } catch (error) {
            Alert.alert('Error', 'Decryption failed');
        } finally {
            setLoading(false);
        }
    };

    const handleHash = async () => {
        if (!uploadedFileId) return;
        setLoading(true);
        try {
            const result = await generateHash(uploadedFileId);
            setResult({ type: 'hash', message: result.hash });
        } catch (error) {
            Alert.alert('Error', 'Hashing failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDuplicateCheck = async () => {
        if (!uploadedFileId || !secondFileId) {
            Alert.alert('Error', 'Please upload two images to compare');
            return;
        }
        setLoading(true);
        try {
            const result = await detectDuplicate(uploadedFileId, secondFileId);
            setResult({
                type: 'duplicate',
                isDuplicate: result.is_duplicate,
                score: result.score,
            });
        } catch (error) {
            Alert.alert('Error', 'Duplicate detection failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient
            colors={[theme.colors.background, '#1E1B4B', theme.colors.background]}
            style={styles.container}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <Animatable.View animation="fadeInDown" duration={1000}>
                    <Text style={styles.title}>Secure Operations</Text>
                    <Text style={styles.subtitle}>Encrypt, decrypt, and analyze your images</Text>
                </Animatable.View>

                {/* Image Selection */}
                <Animatable.View animation="fadeInUp" duration={1000} delay={200}>
                    <GlassCard style={styles.card}>
                        <Text style={styles.cardTitle}>📷 Select Image</Text>
                        <CustomButton
                            title="Pick Image"
                            onPress={() => pickImage(setSelectedImage, setUploadedFileId)}
                            style={styles.button}
                        />
                        {selectedImage && (
                            <Image source={{ uri: selectedImage }} style={styles.preview} />
                        )}
                    </GlassCard>
                </Animatable.View>

                {/* Operations */}
                <Animatable.View animation="fadeInUp" duration={1000} delay={400}>
                    <GlassCard style={styles.card}>
                        <Text style={styles.cardTitle}>🔒 Operations</Text>
                        <View style={styles.buttonGrid}>
                            <CustomButton
                                title="Encrypt"
                                onPress={handleEncrypt}
                                disabled={!uploadedFileId || loading}
                                variant="primary"
                                style={styles.gridButton}
                            />
                            <CustomButton
                                title="Decrypt"
                                onPress={handleDecrypt}
                                disabled={!uploadedFileId || loading}
                                variant="secondary"
                                style={styles.gridButton}
                            />
                            <CustomButton
                                title="Hash"
                                onPress={handleHash}
                                disabled={!uploadedFileId || loading}
                                variant="primary"
                                style={styles.gridButton}
                            />
                        </View>
                    </GlassCard>
                </Animatable.View>

                {/* Duplicate Detection */}
                <Animatable.View animation="fadeInUp" duration={1000} delay={600}>
                    <GlassCard style={styles.card}>
                        <Text style={styles.cardTitle}>🔁 Duplicate Detection</Text>
                        <Text style={styles.description}>
                            Select a second image to compare with the first one
                        </Text>
                        <CustomButton
                            title="Pick Second Image"
                            onPress={() => pickImage(setSecondImage, setSecondFileId)}
                            style={styles.button}
                        />
                        {secondImage && (
                            <Image source={{ uri: secondImage }} style={styles.preview} />
                        )}
                        <CustomButton
                            title="Check for Duplicates"
                            onPress={handleDuplicateCheck}
                            disabled={!uploadedFileId || !secondFileId || loading}
                            style={styles.button}
                        />
                    </GlassCard>
                </Animatable.View>

                {/* Results */}
                {loading && (
                    <Animatable.View animation="fadeIn" duration={600}>
                        <GlassCard style={styles.card}>
                            <ActivityIndicator size="large" color={theme.colors.accent} />
                            <Text style={styles.loadingText}>Processing...</Text>
                        </GlassCard>
                    </Animatable.View>
                )}

                {result && !loading && (
                    <Animatable.View animation="fadeIn" duration={600}>
                        <GlassCard style={styles.card}>
                            <Text style={styles.cardTitle}>✨ Result</Text>
                            {result.type === 'hash' && (
                                <View style={styles.hashContainer}>
                                    <Text style={styles.hashLabel}>SHA-256 Hash:</Text>
                                    <Text style={styles.hashValue}>{result.message}</Text>
                                </View>
                            )}
                            {result.type === 'duplicate' && (
                                <View style={styles.duplicateContainer}>
                                    <Text
                                        style={[
                                            styles.duplicateStatus,
                                            { color: result.isDuplicate ? theme.colors.error : theme.colors.success },
                                        ]}
                                    >
                                        {result.isDuplicate ? '⚠️ DUPLICATE DETECTED!' : '✓ NOT A DUPLICATE'}
                                    </Text>
                                    <Text style={styles.duplicateScore}>
                                        Similarity Score: {result.score} (Lower is more similar)
                                    </Text>
                                </View>
                            )}
                            {result.type === 'success' && (
                                <Text style={styles.successMessage}>{result.message}</Text>
                            )}
                        </GlassCard>
                    </Animatable.View>
                )}
            </ScrollView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: theme.spacing.lg,
        paddingTop: theme.spacing.xxl,
    },
    title: {
        fontSize: theme.fontSize.xxl,
        fontWeight: theme.fontWeight.bold,
        color: theme.colors.text,
        marginBottom: theme.spacing.xs,
    },
    subtitle: {
        fontSize: theme.fontSize.md,
        color: theme.colors.textSecondary,
        marginBottom: theme.spacing.xl,
    },
    card: {
        marginBottom: theme.spacing.lg,
    },
    cardTitle: {
        fontSize: theme.fontSize.lg,
        fontWeight: theme.fontWeight.semibold,
        color: theme.colors.text,
        marginBottom: theme.spacing.md,
    },
    description: {
        fontSize: theme.fontSize.sm,
        color: theme.colors.textSecondary,
        marginBottom: theme.spacing.md,
    },
    button: {
        marginVertical: theme.spacing.sm,
    },
    buttonGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -theme.spacing.xs,
    },
    gridButton: {
        flex: 1,
        margin: theme.spacing.xs,
        minWidth: '45%',
    },
    preview: {
        width: '100%',
        height: 200,
        borderRadius: theme.borderRadius.md,
        marginTop: theme.spacing.md,
        backgroundColor: theme.colors.backgroundLight,
    },
    loadingText: {
        color: theme.colors.text,
        fontSize: theme.fontSize.md,
        textAlign: 'center',
        marginTop: theme.spacing.md,
    },
    hashContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        padding: theme.spacing.md,
        borderRadius: theme.borderRadius.md,
    },
    hashLabel: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSize.sm,
        marginBottom: theme.spacing.xs,
    },
    hashValue: {
        color: theme.colors.accent,
        fontSize: theme.fontSize.xs,
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    duplicateContainer: {
        alignItems: 'center',
    },
    duplicateStatus: {
        fontSize: theme.fontSize.lg,
        fontWeight: theme.fontWeight.bold,
        marginBottom: theme.spacing.sm,
    },
    duplicateScore: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSize.md,
    },
    successMessage: {
        color: theme.colors.success,
        fontSize: theme.fontSize.md,
        textAlign: 'center',
    },
});
