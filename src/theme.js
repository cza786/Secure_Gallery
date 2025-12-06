// Modern theme for Secure Gallery
export const theme = {
    colors: {
        // Primary gradient
        primary: ['#8B5CF6', '#EC4899'],
        primaryDark: '#7C3AED',
        primaryLight: '#A78BFA',

        // Secondary gradient
        secondary: ['#3B82F6', '#06B6D4'],
        secondaryDark: '#2563EB',
        secondaryLight: '#60A5FA',

        // Background
        background: '#0F172A',
        backgroundLight: '#1E293B',
        backgroundCard: 'rgba(30, 41, 59, 0.6)',

        // Glass effect
        glass: 'rgba(255, 255, 255, 0.1)',
        glassBorder: 'rgba(255, 255, 255, 0.2)',

        // Accent
        accent: '#22D3EE',
        accentDark: '#06B6D4',

        // Text
        text: '#F1F5F9',
        textSecondary: '#94A3B8',
        textMuted: '#64748B',

        // Status
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
        info: '#3B82F6',

        // Overlay
        overlay: 'rgba(0, 0, 0, 0.5)',
        overlayLight: 'rgba(0, 0, 0, 0.3)',
    },

    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
        xxl: 48,
    },

    borderRadius: {
        sm: 8,
        md: 12,
        lg: 16,
        xl: 24,
        full: 9999,
    },

    fontSize: {
        xs: 12,
        sm: 14,
        md: 16,
        lg: 18,
        xl: 24,
        xxl: 32,
        xxxl: 40,
    },

    fontWeight: {
        light: '300',
        regular: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
    },

    shadows: {
        sm: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 2,
        },
        md: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 8,
            elevation: 4,
        },
        lg: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.2,
            shadowRadius: 16,
            elevation: 8,
        },
        glow: {
            shadowColor: '#8B5CF6',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.5,
            shadowRadius: 20,
            elevation: 10,
        },
    },
};

export default theme;
