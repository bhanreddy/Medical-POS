import React, { useMemo } from 'react';

import { NAV_ITEMS } from '../../config/navigation';

interface SidebarItemProps {
    icon: string;
    label: string;
    shortcut: string;
    active?: boolean;
    onClick?: () => void;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon, label, shortcut, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex flex-col items-center justify-center gap-1 py-4 transition-all focus:outline-none focus:ring-2 focus:ring-focus/50 relative
      ${active ? 'bg-primary text-on-primary' : 'text-muted hover:bg-surface-elevated hover:text-foreground-strong'}`}
    >
        <span className="text-2xl" role="img" aria-label={label}>{icon}</span>
        <span className="text-[10px] font-bold uppercase tracking-tighter leading-none">{label}</span>
        <span className="text-[9px] font-black absolute top-1 right-1 opacity-50">{shortcut}</span>
        {active && <div className="absolute right-0 top-0 bottom-0 w-1 bg-on-primary" />}
    </button>
);

interface SidebarProps {
    activeNavId?: string | null;
    onNavigate?: (id: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeNavId, onNavigate }) => {
    const items = useMemo(() => {
        const iconById: Record<string, string> = {
            dashboard: '🏠',
            billing: '🛒',
            inventory: '📦',
            purchase: '📥',
            expense: '💸',
            customers: '�',
            reports: '📊',
            expiry_alerts: '⏳',
            settings: '⚙️',
        };

        return NAV_ITEMS.map(item => ({
            ...item,
            icon: iconById[item.id] ?? '❓',
            shortLabel: item.label.slice(0, 4),
        }));
    }, []);

    const bottomItem = items[items.length - 1];
    const mainItems = items.slice(0, Math.max(0, items.length - 1));

    return (
        <aside className="w-20 bg-surface border-r border-border flex flex-col items-center py-2 z-10">
            <nav className="flex-1 w-full space-y-1 overflow-y-auto">
                {mainItems.map(item => (
                    <SidebarItem
                        key={item.id}
                        icon={item.icon}
                        label={item.shortLabel}
                        shortcut={item.key}
                        active={activeNavId === item.id}
                        onClick={() => onNavigate?.(item.id)}
                    />
                ))}
            </nav>

            <div className="w-full pt-4 border-t border-border">
                {bottomItem && (
                    <SidebarItem
                        icon={bottomItem.icon}
                        label={bottomItem.shortLabel}
                        shortcut={bottomItem.key}
                        active={activeNavId === bottomItem.id}
                        onClick={() => onNavigate?.(bottomItem.id)}
                    />
                )}
            </div>
        </aside>
    );
};
