import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LucideIcon, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { slideUp } from '@/lib/motion-variants';

interface KpiCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isUpward: boolean;
    timeframe?: string;
  };
  iconColor?: string;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  prefix = '',
  suffix = '',
  icon: Icon,
  trend,
  iconColor = 'bg-primary-500/10 text-primary-500',
  className
}) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 1000;
    const startTime = performance.now();

    const animateCount = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(easeOut * value));

      if (progress < 1) {
        requestAnimationFrame(animateCount);
      }
    };

    requestAnimationFrame(animateCount);
  }, [value]);

  return (
    <motion.div
      variants={slideUp}
      className={cn(
        'bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft hover:shadow-soft-hover transition-all duration-300 group',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-text-secondary dark:text-text-secondary-dark">
          {label}
        </span>
        <div className={cn('p-3 rounded-xl transition-transform duration-300 group-hover:scale-110', iconColor)}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <h3 className="text-3xl font-extrabold tracking-tight text-text-primary dark:text-text-primary-dark">
          {prefix}{displayValue.toLocaleString()}{suffix}
        </h3>

        {trend && (
          <div
            className={cn(
              'inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold',
              trend.isUpward
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            )}
          >
            {trend.isUpward ? (
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
            )}
            {Math.abs(trend.value)}%
          </div>
        )}
      </div>

      {trend?.timeframe && (
        <p className="text-xs text-text-secondary dark:text-text-secondary-dark mt-2">
          vs {trend.timeframe}
        </p>
      )}
    </motion.div>
  );
};
