import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import GlassCard from './GlassCard';
import theme from '../theme';

export default function ActionTile({ title, icon, onPress, badge, delay = 0 }) {
    return (
        <Animatable.View
            animation="fadeInUp"
            duration={600}
            delay={delay}
            style={styles.container}
        >
            <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
                <GlassCard style={styles.card}>
                    <View style={styles.iconContainer}>
                        <Text style={styles.icon}>{icon}</Text>
                        {badge && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{badge}</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.title}>{title}</Text>
                </GlassCard>
            </TouchableOpacity>
        </Animatable.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        margin: theme.spacing.sm,
    },
    card: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 140,
    },
    iconContainer: {
        position: 'relative',
        marginBottom: theme.spacing.sm,
    },
    icon: {
        fontSize: 48,
    },
    badge: {
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: theme.colors.error,
        borderRadius: theme.borderRadius.full,
        minWidth: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    badgeText: {
        color: theme.colors.text,
        fontSize: theme.fontSize.xs,
        fontWeight: theme.fontWeight.bold,
    },
    title: {
        color: theme.colors.text,
        fontSize: theme.fontSize.sm,
        fontWeight: theme.fontWeight.semibold,
        textAlign: 'center',
    },
});
