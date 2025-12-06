import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import GlassCard from '../components/GlassCard';
import theme from '../theme';

export default function SettingsScreen() {
  const [notifications, setNotifications] = React.useState(true);
  const [biometric, setBiometric] = React.useState(false);
  const [autoBackup, setAutoBackup] = React.useState(false);

  const SettingItem = ({ icon, title, subtitle, value, onValueChange, delay = 0 }) => (
    <Animatable.View animation="fadeInRight" duration={600} delay={delay}>
      <View style={styles.settingItem}>
        <View style={styles.settingLeft}>
          <Text style={styles.settingIcon}>{icon}</Text>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>{title}</Text>
            {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
          </View>
        </View>
        {onValueChange && (
          <Switch
            value={value}
            onValueChange={onValueChange}
            trackColor={{ false: theme.colors.backgroundLight, true: theme.colors.accent }}
            thumbColor={value ? theme.colors.text : theme.colors.textMuted}
          />
        )}
        {!onValueChange && <Text style={styles.arrow}>›</Text>}
      </View>
    </Animatable.View>
  );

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
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Customize your experience</Text>
        </Animatable.View>

        {/* Security Settings */}
        <Animatable.View animation="fadeInUp" duration={1000} delay={200}>
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>🔒 Security</Text>
            <SettingItem
              icon="🔐"
              title="Biometric Lock"
              subtitle="Use fingerprint or face ID"
              value={biometric}
              onValueChange={setBiometric}
              delay={300}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="🔑"
              title="Change Password"
              delay={400}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="📱"
              title="Two-Factor Authentication"
              subtitle="Add an extra layer of security"
              delay={500}
            />
          </GlassCard>
        </Animatable.View>

        {/* App Settings */}
        <Animatable.View animation="fadeInUp" duration={1000} delay={400}>
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>⚙️ App Settings</Text>
            <SettingItem
              icon="🔔"
              title="Notifications"
              subtitle="Get alerts for new features"
              value={notifications}
              onValueChange={setNotifications}
              delay={600}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="☁️"
              title="Auto Backup"
              subtitle="Backup encrypted photos"
              value={autoBackup}
              onValueChange={setAutoBackup}
              delay={700}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="🎨"
              title="Theme"
              subtitle="Customize app appearance"
              delay={800}
            />
          </GlassCard>
        </Animatable.View>

        {/* Storage */}
        <Animatable.View animation="fadeInUp" duration={1000} delay={600}>
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>💾 Storage</Text>
            <SettingItem
              icon="📊"
              title="Storage Usage"
              subtitle="View storage details"
              delay={900}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="🗑️"
              title="Clear Cache"
              subtitle="Free up space"
              delay={1000}
            />
          </GlassCard>
        </Animatable.View>

        {/* About */}
        <Animatable.View animation="fadeInUp" duration={1000} delay={800}>
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>ℹ️ About</Text>
            <SettingItem
              icon="📄"
              title="Privacy Policy"
              delay={1100}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="📋"
              title="Terms of Service"
              delay={1200}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="ℹ️"
              title="App Version"
              subtitle="1.0.0"
              delay={1300}
            />
          </GlassCard>
        </Animatable.View>

        {/* Logout */}
        <Animatable.View animation="fadeIn" duration={1000} delay={1000}>
          <TouchableOpacity style={styles.logoutButton}>
            <LinearGradient
              colors={[theme.colors.error, '#DC2626']}
              style={styles.logoutGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.logoutText}>🚪 Logout</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animatable.View>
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
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    fontSize: 24,
    marginRight: theme.spacing.md,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  settingSubtitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  arrow: {
    fontSize: 24,
    color: theme.colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.glassBorder,
  },
  logoutButton: {
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    ...theme.shadows.md,
  },
  logoutGradient: {
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  logoutText: {
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
  },
});
