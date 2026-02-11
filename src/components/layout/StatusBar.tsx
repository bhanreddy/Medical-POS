import React from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../state/store';

export const StatusBar: React.FC = () => {
    const { statusMessage, isLoading } = useSelector((state: RootState) => state.ui);

    return (
        <footer className="h-10 bg-surface border-t border-border flex items-center justify-between px-4 text-xs font-bold tracking-tight z-10">
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 uppercase">
                    <span className="text-muted">System:</span>
                    <span className="text-success">Ready</span>
                </div>
                <div className="h-3 w-px bg-border" />
                <div className="flex items-center gap-1.5 uppercase">
                    <span className="text-muted">Sync:</span>
                    <span className="text-warning">2m ago</span>
                </div>
            </div>

            <div className="flex-1 px-8 truncate text-center uppercase tracking-widest text-muted">
                {isLoading ? (
                    <span className="text-primary animate-pulse">Processing Transaction • Wait...</span>
                ) : (
                    statusMessage || 'POS Terminal Secure • Encryption Active'
                )}
            </div>

            <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 uppercase">
                    <span className="text-muted">Database:</span>
                    <span className="text-foreground-strong">IndexedDB Local</span>
                </div>
                <div className="h-3 w-px bg-border" />
                <div className="text-muted uppercase">Ver 1.0.4</div>
            </div>
        </footer>
    );
};
