import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ActionTile from '../components/ActionTile';
import GlassCard from '../components/GlassCard';
import theme from '../theme';

export default function HomeScreen({ navigation }) {
  const [stats, setStats] = useState({
    photos: 0,
    duplicates: 0,
    duplicates: 0,
    faceGroups: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const duplicates = await AsyncStorage.getItem('duplicates_md5');
      setStats({
        photos: 0,
        duplicates: duplicates ? JSON.parse(duplicates).length : 0,
        faceGroups: faceGroups ? JSON.parse(faceGroups).length : 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const tiles = [
    {
      id: '1',
      title: 'All Photos',
      icon: '📷',
      route: 'Gallery',
    },
    {
      id: '2',
      title: 'Secure Ops',
      icon: '🔒',
      route: 'SecureOps',
    },
    {
      id: '3',
      title: 'Duplicates',
      icon: '🔁',
      route: 'Duplicates',
      badge: stats.duplicates > 0 ? stats.duplicates : null,
    },
    {
      id: '5',
      title: 'Face Groups',
      icon: '😊',
      route: 'FaceGroup',
      badge: stats.faceGroups > 0 ? stats.faceGroups : null,
    },
    {
      id: '6',
      title: 'Settings',
      icon: '⚙️',
      route: 'Settings',
    },
  ];

  return (
    <LinearGradient
      colors={[theme.colors.background, '#1E1B4B', theme.colors.background]}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animatable.View animation="fadeInDown" duration={1000} style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back!</Text>
            <Text style={styles.title}>Secure Gallery</Text>
          </View>
          <View style={styles.logoCircle}>
            <LinearGradient
              colors={theme.colors.primary}
              style={styles.logoGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.logoIcon}>🔒</Text>
            </LinearGradient>
          </View>
        </Animatable.View>

        {/* Stats Card */}
        <Animatable.View animation="fadeInUp" duration={1000} delay={200}>
          <GlassCard style={styles.statsCard}>
            <Text style={styles.statsTitle}>Quick Stats</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.photos}</Text>
                <Text style={styles.statLabel}>Photos</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.duplicates}</Text>
                <Text style={styles.statLabel}>Duplicates</Text>
              </View>
            </View>
          </GlassCard>
        </Animatable.View>

        {/* Action Tiles */}
        <View style={styles.tilesContainer}>
          {tiles.map((tile, index) => (
            <ActionTile
              key={tile.id}
              title={tile.title}
              icon={tile.icon}
              badge={tile.badge}
              delay={300 + index * 100}
              onPress={() => navigation.navigate(tile.route, tile.params)}
            />
          ))}
        </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  greeting: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    ...theme.shadows.glow,
  },
  logoGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIcon: {
    fontSize: 30,
  },
  statsCard: {
    marginBottom: theme.spacing.xl,
  },
  statsTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  statDivider: {
    width: 1,
    backgroundColor: theme.colors.glassBorder,
  },
  tilesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -theme.spacing.sm,
  },
});
