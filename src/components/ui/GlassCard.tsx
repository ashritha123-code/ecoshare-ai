import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export default function GlassCard({ children, className = '', hoverable = false, ...props }: GlassCardProps) {
  return (
    <div
      className={`
        backdrop-blur-md 
        bg-white/75 dark:bg-darkCard/75 
        border border-emerald-500/10 dark:border-emerald-500/20 
        rounded-2xl 
        shadow-lg shadow-emerald-950/5 
        transition-all duration-300
        ${hoverable ? 'hover:shadow-xl hover:shadow-emerald-950/10 hover:border-emerald-500/30 hover:-translate-y-0.5' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}
