import React from 'react';
import { cn } from '@/lib/utils';

interface RiskBadgeProps {
  level: 'Low' | 'Medium' | 'High' | 'Critical';
  className?: string;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({ level, className }) => {
  const badgeStyles = {
    Low: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    Medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    High: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    Critical: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 animate-pulse font-bold'
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors',
        badgeStyles[level] || badgeStyles.Low,
        className
      )}
    >
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full mr-1.5',
          level === 'Low' && 'bg-emerald-500',
          level === 'Medium' && 'bg-amber-500',
          level === 'High' && 'bg-rose-500',
          level === 'Critical' && 'bg-red-500 animate-ping'
        )}
      />
      {level} Risk
    </span>
  );
};
