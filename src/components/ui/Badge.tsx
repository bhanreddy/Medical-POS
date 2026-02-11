import React from 'react';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'success' | 'warning' | 'danger' | 'neutral' | 'primary';
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral' }) => {
    const variants = {
        primary: "bg-primary/20 text-primary border-primary/30",
        success: "bg-success/20 text-success border-success/30",
        warning: "bg-warning/20 text-warning border-warning/30",
        danger: "bg-danger/20 text-danger border-danger/30",
        neutral: "bg-surface-elevated text-muted border-border",
    };

    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-small font-black uppercase tracking-widest border ${variants[variant]}`}>
            {children}
        </span>
    );
};
