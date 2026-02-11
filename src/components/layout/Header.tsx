import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../state/store';
import { useTheme } from '../../hooks/useTheme';

export const Header: React.FC = () => {
    const { user, session } = useSelector((state: RootState) => state.auth);
    const [time, setTime] = useState(new Date().toLocaleTimeString());
    const { toggleTheme } = useTheme();

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <header className="h-20 bg-surface-elevated border-b border-border flex items-center justify-between px-6 z-10">
            <div className="flex items-center gap-6">
                <h1 className="text-xl font-bold text-primary track-wider">MedPOS Pro</h1>
                <div className="h-8 w-px bg-border" />
                <div className="flex flex-col">
                    <span className="text-xs text-muted font-medium uppercase tracking-wider">Operator</span>
                    <span className="text-sm font-semibold text-foreground-strong">{user?.name || 'Authorized Personnel'}</span>
                </div>
            </div>

            <div className="flex items-center gap-8">
                <div className="flex flex-col items-center">
                    <span className="text-xs text-muted font-medium uppercase tracking-wider">Session</span>
                    <span className={`text-sm font-bold ${session?.is_offline_session ? 'text-error' : 'text-success'}`}>
                        {session?.is_offline_session ? 'OFFLINE MODE' : 'STABLE CONNECT'}
                    </span>
                </div>
                <div className="h-8 w-px bg-border" />
                <div className="text-2xl font-black text-foreground-strong tabular-nums tracking-tight">
                    {time}
                </div>
                <button
                    type="button"
                    title="Toggle theme"
                    aria-label="Toggle theme"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={toggleTheme}
                    className="h-10 w-10 rounded-md border border-border bg-surface hover:bg-surface-alt text-foreground flex items-center justify-center"
                >
                    <span className="theme-toggle-icon text-lg" aria-hidden="true" />
                </button>
            </div>
        </header>
    );
};
