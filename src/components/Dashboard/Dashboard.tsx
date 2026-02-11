import React from 'react';
import { Badge } from '../ui/Badge';
import { useDashboardMetrics } from '../../hooks/useDashboardMetrics';

interface DashboardProps {
    onNavigateById: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigateById }) => {
    const { metrics, isLoading } = useDashboardMetrics();

    // Calculate trend? For now showing "Live"
    const displaySales = metrics.dailySales.toLocaleString('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 });

    return (
        <div className="h-full flex flex-col gap-10 animate-slideIn">
            {/* HEADER: OPERATIONAL STATUS */}
            <div className="flex justify-between items-start">
                <div className="space-y-1">
                    <h2 className="text-billing-total font-black text-foreground-strong tracking-tighter uppercase italic leading-none">Cockpit</h2>
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full animate-pulse ${isLoading ? 'bg-warning' : 'bg-success'}`} />
                        <p className="text-muted text-sm font-black uppercase tracking-widest">
                            {isLoading ? 'Syncing Sensors...' : 'System Secure • All Sensors Nominal'}
                        </p>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <Badge variant="primary">Terminal 01-A</Badge>
                    <span className="text-[10px] font-bold text-muted uppercase">Storage: IndexedDB</span>
                </div>
            </div>

            {/* CORE ACTION ZONE: THE GIANT BUTTON */}
            <section className="flex-1 flex flex-col lg:flex-row gap-8">
                <div
                    onClick={() => onNavigateById('billing')}
                    className="flex-[2] bg-primary group hover:brightness-110 cursor-pointer rounded-2xl p-10 flex flex-col justify-between transition-all active:scale-[0.98] border-4 border-border/30 ring-4 ring-primary/20"
                >
                    <div className="flex justify-between items-start">
                        <span className="text-6xl group-hover:scale-110 transition-transform">🛒</span>
                        <kbd className="bg-surface/20 px-3 py-1 rounded text-xl font-black text-on-primary border-2 border-border/30">F2</kbd>
                    </div>
                    <div>
                        <h3 className="text-4xl font-black text-on-primary uppercase tracking-tighter italic">New Billing Flow</h3>
                        <p className="text-on-primary/80 font-bold uppercase tracking-widest text-sm mt-2">Start Customer checkout transaction</p>
                    </div>
                </div>

                <div className="flex-1 grid grid-cols-1 gap-6">
                    <div
                        onClick={() => onNavigateById('inventory')}
                        className="bg-surface-elevated border-2 border-border hover:border-warning rounded-xl p-6 flex flex-col justify-between group cursor-pointer transition-all active:scale-95"
                    >
                        <div className="flex justify-between items-center">
                            <span className="text-3xl">📦</span>
                            <kbd className="bg-surface px-1.5 py-0.5 rounded text-xs font-black text-warning border border-border">F3</kbd>
                        </div>
                        <span className="text-base font-black text-foreground-strong uppercase tracking-widest">Inventory Health</span>
                    </div>

                    <div
                        onClick={() => onNavigateById('purchase')}
                        className="bg-surface-elevated border-2 border-border hover:border-primary rounded-xl p-6 flex flex-col justify-between group cursor-pointer transition-all active:scale-95"
                    >
                        <div className="flex justify-between items-center">
                            <span className="text-3xl">📥</span>
                            <kbd className="bg-surface px-1.5 py-0.5 rounded text-xs font-black text-primary border border-border">F4</kbd>
                        </div>
                        <span className="text-base font-black text-foreground-strong uppercase tracking-widest">Stock Inward</span>
                    </div>
                </div>
            </section>

            {/* INTELLIGENCE LAYER: KPI FEEDBACK */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pb-6">
                <KpiCard
                    title="Sales (Today)"
                    value={isLoading ? '...' : displaySales}
                    subValue={`${metrics.dailyBillCount} Bill${metrics.dailyBillCount !== 1 ? 's' : ''}`}
                    variant="success"
                />
                <KpiCard
                    title="Low Stock"
                    value={isLoading ? '...' : metrics.lowStockCount.toString().padStart(2, '0')}
                    subValue="Items < 10 units"
                    variant={metrics.lowStockCount > 0 ? "danger" : "neutral"}
                />
                <KpiCard
                    title="Expiring Soon"
                    value={isLoading ? '...' : metrics.expiringSoonCount.toString().padStart(2, '0')}
                    subValue="Within 30 Days"
                    variant={metrics.expiringSoonCount > 0 ? "warning" : "neutral"}
                />
                <KpiCard
                    title="Sync Queue"
                    value={isLoading ? '...' : metrics.syncPendingCount.toString()}
                    subValue={metrics.syncPendingCount === 0 ? "All synced" : "Pending Upload"}
                    variant={metrics.syncPendingCount > 0 ? "primary" : "neutral"}
                />
            </div>
        </div>
    );
};

const KpiCard = ({ title, value, subValue, variant }: any) => {
    const borderColors = {
        primary: 'border-primary/30',
        success: 'border-success/30',
        warning: 'border-warning/30',
        danger: 'border-danger/30',
        neutral: 'border-border'
    };

    const textColors = {
        primary: 'text-primary',
        success: 'text-success',
        warning: 'text-warning',
        danger: 'text-danger',
        neutral: 'text-muted'
    };

    return (
        <div className={`bg-surface-elevated border-2 ${borderColors[variant as keyof typeof borderColors]} p-6 rounded-xl hover:bg-surface-alt transition-colors group`}>
            <p className="text-label font-black uppercase tracking-widest text-muted mb-2">{title}</p>
            <div className="flex flex-col">
                <span className="text-3xl font-black text-foreground-strong tabular-nums">{value}</span>
                <span className={`text-[10px] font-black uppercase tracking-tighter ${textColors[variant as keyof typeof textColors]}`}>
                    {subValue}
                </span>
            </div>
        </div>
    );
};
