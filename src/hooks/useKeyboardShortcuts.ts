import { useEffect, useCallback } from 'react';

type ShortcutAction = () => void;

interface ShortcutMap {
    [key: string]: ShortcutAction;
}

/**
 * Enterprise Keyboard Shortcut Hook
 * Manages global shortcuts (F1-F12), command palette (Ctrl+K), and ARIA-compliant focus management.
 */
export const useKeyboardShortcuts = (shortcuts: ShortcutMap) => {
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        // 1. Prevent browser defaults for F-keys and critical POS keys
        const preventedKeys = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'];

        if (preventedKeys.includes(event.key)) {
            event.preventDefault();
        }

        // 2. Handle Ctrl+Key combinations
        if (event.ctrlKey) {
            if (event.key.toLowerCase() === 'k') {
                event.preventDefault();
                shortcuts['Ctrl+K']?.();
                return;
            }
        }

        // 3. Handle Single Key shortcuts
        if (shortcuts[event.key]) {
            shortcuts[event.key]();
        }
    }, [shortcuts]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);
};

/**
 * Focus management utilities for POS
 */
export const useTabTrap = (ref: React.RefObject<HTMLElement | null>, active: boolean) => {
    useEffect(() => {
        if (!active || !ref.current) return;

        const focusableElements = ref.current.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        const handleTab = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return;

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    lastElement.focus();
                    e.preventDefault();
                }
            } else {
                if (document.activeElement === lastElement) {
                    firstElement.focus();
                    e.preventDefault();
                }
            }
        };

        window.addEventListener('keydown', handleTab);
        return () => window.removeEventListener('keydown', handleTab);
    }, [ref, active]);
};
