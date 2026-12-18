import React from 'react';
import { cn } from '@/lib/utils';

const CHART_BAR_HEIGHTS = [35, 62, 48, 82, 55, 74, 42, 88];

export const Skeleton: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('animate-pulse bg-border/60 dark:bg-border-dark/60 rounded-lg', className)} {...props} />
);

export const CardSkeleton: React.FC = () => (
  <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft space-y-4">
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-10 w-10 rounded-xl" />
    </div>
    <Skeleton className="h-8 w-20" />
    <Skeleton className="h-3 w-36" />
  </div>
);

export const TableRowSkeleton: React.FC<{ columns?: number }> = ({ columns = 5 }) => (
  <tr>
    {Array.from({ length: columns }).map((_, i) => (
      <td key={i} className="px-6 py-4">
        <Skeleton className="h-4 w-full max-w-[120px]" />
      </td>
    ))}
  </tr>
);

export const ChartSkeleton: React.FC<{ height?: string }> = ({ height = 'h-64' }) => (
  <div className={cn('bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft flex flex-col', height)}>
    <div className="flex justify-between items-center mb-4">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-8 w-24 rounded-lg" />
    </div>
    <div className="w-full flex-1 flex items-end gap-3 pt-4">
      {CHART_BAR_HEIGHTS.map((pct, i) => (
        <Skeleton key={i} className="flex-1" style={{ height: `${pct}%` }} />
      ))}
    </div>
  </div>
);

export const GaugeSkeleton: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-8 space-y-4">
    <Skeleton className="w-52 h-28 rounded-t-full" />
    <Skeleton className="h-8 w-16" />
    <Skeleton className="h-6 w-32 rounded-full" />
  </div>
);
