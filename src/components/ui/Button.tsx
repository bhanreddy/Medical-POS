import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
    size?: 'sm' | 'md' | 'lg' | 'icon';
    isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
    children,
    variant = 'primary',
    size = 'md',
    isLoading,
    className = '',
    ...props
}) => {
    const baseStyles = "inline-flex items-center justify-center font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-focus focus:ring-offset-2 focus:ring-offset-background";

    const variants = {
        primary: "bg-primary text-on-primary hover:brightness-110",
        secondary: "bg-surface-elevated text-foreground border-2 border-border hover:bg-surface-alt",
        danger: "bg-danger text-on-danger hover:brightness-110",
        success: "bg-success text-on-success hover:brightness-110",
        ghost: "bg-transparent text-muted hover:text-foreground hover:bg-surface-elevated",
    };

    const sizes = {
        sm: "px-3 py-2 text-small rounded-sm",
        md: "px-6 py-3 text-base rounded-md",
        lg: "px-8 py-4 text-heading rounded-lg",
        icon: "p-2 rounded-full",
    };

    return (
        <button
            className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
            disabled={isLoading || props.disabled}
            {...props}
        >
            {isLoading ? (
                <div className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Processing</span>
                </div>
            ) : children}
        </button>
    );
};
