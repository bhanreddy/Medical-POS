/** @type {import('tailwindcss').Config} */
import { tokens } from './src/styles/tokens';

export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: 'rgb(var(--background) / <alpha-value>)',
                surface: 'rgb(var(--surface) / <alpha-value>)',
                'surface-elevated': 'rgb(var(--surface-elevated) / <alpha-value>)',
                'surface-alt': 'rgb(var(--surface-alt) / <alpha-value>)',
                border: 'rgb(var(--border) / <alpha-value>)',
                foreground: 'rgb(var(--foreground) / <alpha-value>)',
                'foreground-strong': 'rgb(var(--foreground-strong) / <alpha-value>)',
                muted: 'rgb(var(--muted) / <alpha-value>)',
                overlay: 'rgb(var(--overlay) / <alpha-value>)',

                primary: 'rgb(var(--primary) / <alpha-value>)',
                success: 'rgb(var(--success) / <alpha-value>)',
                warning: 'rgb(var(--warning) / <alpha-value>)',
                danger: 'rgb(var(--danger) / <alpha-value>)',
                error: 'rgb(var(--danger) / <alpha-value>)',

                'on-primary': 'rgb(var(--on-primary) / <alpha-value>)',
                'on-success': 'rgb(var(--on-success) / <alpha-value>)',
                'on-warning': 'rgb(var(--on-warning) / <alpha-value>)',
                'on-danger': 'rgb(var(--on-danger) / <alpha-value>)',
            },
            ringColor: {
                focus: 'rgb(var(--focus) / <alpha-value>)',
                primary: 'rgb(var(--focus) / <alpha-value>)',
            },
            borderColor: {
                primary: 'rgb(var(--primary) / <alpha-value>)',
                border: 'rgb(var(--border) / <alpha-value>)',
            },
            fontFamily: {
                sans: tokens.typography.fontFamily.split(','),
            },
            fontSize: {
                'billing-total': tokens.typography.sizes['billing-total'],
                'heading': tokens.typography.sizes['heading'],
                'item-name': tokens.typography.sizes['item-name'],
                'base': tokens.typography.sizes['base'],
                'label': tokens.typography.sizes['label'],
                'small': tokens.typography.sizes['small'],
            },
            spacing: {
                ...tokens.spacing,
            },
            borderRadius: {
                ...tokens.radius,
            },
        },
    },
    plugins: [],
}
