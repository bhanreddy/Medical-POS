import React from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { StatusBar } from './StatusBar';

interface AppShellProps {
    children: React.ReactNode;
    activeNavId?: string | null;
    onNavigate?: (id: string) => void;
}

export const AppShell: React.FC<AppShellProps> = ({ children, activeNavId, onNavigate }) => {
    return (
        <div className="h-screen w-screen flex flex-col bg-background text-foreground overflow-hidden select-none">
            {/* HEADER: 80px */}
            <Header />

            <div className="flex-1 flex overflow-hidden">
                {/* SIDEBAR: 80px width */}
                <Sidebar activeNavId={activeNavId} onNavigate={onNavigate} />

                {/* MAIN CONTENT AREA */}
                <main className="flex-1 relative flex flex-col overflow-hidden bg-background">
                    <div className="flex-1 overflow-auto p-8 focus:outline-none" tabIndex={-1}>
                        {children}
                    </div>
                </main>
            </div>

            {/* STATUS BAR: 40px */}
            <StatusBar />
        </div>
    );
};
