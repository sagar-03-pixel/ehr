import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimelineItemProps {
  title: string;
  subtitle: string;
  date: string;
  icon?: LucideIcon;
  iconBg?: string;
  children?: React.ReactNode;
  isLast?: boolean;
  className?: string;
}

export const TimelineItem: React.FC<TimelineItemProps> = ({
  title,
  subtitle,
  date,
  icon: Icon = CheckCircle2,
  iconBg = 'bg-primary-500 text-white',
  children,
  isLast = false,
  className
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={cn('relative flex gap-4', className)}
    >
      {/* Connector Line & Icon Node */}
      <div className="flex flex-col items-center">
        <div className={cn('p-2 rounded-full shadow-sm z-10', iconBg)}>
          <Icon className="w-4 h-4" />
        </div>
        {!isLast && (
          <div className="w-0.5 flex-1 bg-border dark:bg-border-dark my-1" />
        )}
      </div>

      {/* Content Block */}
      <div className="flex-1 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
          <h4 className="text-sm font-bold text-text-primary dark:text-text-primary-dark">
            {title}
          </h4>
          <span className="text-xs font-medium text-text-secondary dark:text-text-secondary-dark">
            {date}
          </span>
        </div>
        <p className="text-xs text-text-secondary dark:text-text-secondary-dark mb-2">
          {subtitle}
        </p>
        {children && (
          <div className="mt-2 bg-background dark:bg-background-dark/60 border border-border dark:border-border-dark rounded-xl p-3 text-xs text-text-primary dark:text-text-primary-dark shadow-sm">
            {children}
          </div>
        )}
      </div>
    </motion.div>
  );
};
