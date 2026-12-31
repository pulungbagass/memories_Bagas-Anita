import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  glow?: boolean;
  bordered?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  hoverEffect = false,
  glow = false,
  bordered = true,
  ...props
}) => {
  return (
    <div
      className={`
        relative rounded-2xl liquid-glass
        ${bordered ? '' : 'border-transparent'}
        ${hoverEffect ? 'liquid-glass-hover' : ''}
        ${glow ? 'border-pink-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_12px_36px_rgba(236,72,153,0.16)]' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};
