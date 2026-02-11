export const tokens = {
    colors: {
        // Semantic Tokens
        primary: '#2563eb',   // Main Action / Branding (Blue 600)
        success: '#16a34a',   // Completed / Paid (Green 600)
        warning: '#d97706',   // Low Stock / Near Expiry (Amber 600)
        danger: '#dc2626',    // Error / Critical Expiry (Red 600)
        surface: '#111827',   // App Background (Neutral 900)
        surfaceElevated: '#1f2937', // Component Background (Neutral 800)
        muted: '#9ca3af',      // Secondary Text (Neutral 400)

        // Literal Palette (for internal use)
        white: '#ffffff',
        black: '#000000',
        neutral: {
            50: '#f9fafb',
            100: '#f3f4f6',
            200: '#e5e7eb',
            300: '#d1d5db',
            400: '#9ca3af',
            500: '#6b7280',
            600: '#4b5563',
            700: '#374151',
            800: '#1f2937',
            900: '#111827',
        }
    },
    typography: {
        fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
        sizes: {
            'billing-total': '48px', // Visual dominance for speed
            'heading': '24px',
            'item-name': '16px',
            'base': '14px',
            'label': '12px',
            'small': '11px',
        },
        weights: {
            normal: '400',
            medium: '500',
            bold: '700',
            black: '900'
        }
    },
    spacing: {
        0: '0',
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        6: '24px',
        8: '32px',
        10: '40px',
        12: '48px',
        16: '64px',
        20: '80px',
    },
    radius: {
        none: '0',
        sm: '2px',
        md: '4px',
        lg: '8px',
        full: '9999px'
    },
    focus: {
        ringWidth: '2px',
        ringOffset: '2px',
        primary: '#2563eb',
    }
};
