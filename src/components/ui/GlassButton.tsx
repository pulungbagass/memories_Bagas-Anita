import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  children,
  icon,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-3.5 py-1.5 text-xs rounded-full gap-1.5 min-h-[36px]',
    md: 'px-4 py-2 text-sm rounded-full gap-2 min-h-[40px]',
    lg: 'px-6 py-2.5 text-sm sm:text-base rounded-full gap-2.5 font-medium min-h-[44px]',
  };

  const variantClasses = {
    primary: 'liquid-glass-btn-primary',
    secondary: 'liquid-glass-btn',
    ghost:
      'bg-transparent text-slate-300 hover:text-white hover:bg-white/10 active:scale-[0.97]',
    danger:
      'bg-rose-500/20 backdrop-blur-xl text-rose-200 border border-rose-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-rose-500/30 active:scale-[0.97]',
    amber:
      'bg-amber-500/20 backdrop-blur-xl text-amber-200 border border-amber-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-amber-500/30 active:scale-[0.97]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`
        inline-flex items-center justify-center font-medium whitespace-nowrap
        transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none cursor-pointer
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${className}
      `}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
};
