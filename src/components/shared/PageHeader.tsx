import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { slideUp } from '@/lib/motion-variants';
import { cn } from '@/lib/utils';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  action?: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    variant?: 'primary' | 'secondary' | 'outline';
  };
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs = [],
  action,
  className
}) => {
  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="animate"
      className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6', className)}
    >
      <div>
        {/* Breadcrumb Navigation */}
        {breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-1 text-xs text-text-secondary dark:text-text-secondary-dark mb-1.5">
            {breadcrumbs.map((item, index) => (
              <React.Fragment key={index}>
                {index > 0 && <ChevronRight className="w-3 h-3 text-text-secondary/60" />}
                <span className={cn(index === breadcrumbs.length - 1 && 'font-semibold text-primary-600 dark:text-primary-400')}>
                  {item.label}
                </span>
              </React.Fragment>
            ))}
          </nav>
        )}

        <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-text-primary dark:text-text-primary-dark">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-text-secondary dark:text-text-secondary-dark mt-1">
            {description}
          </p>
        )}
      </div>

      {/* Action Button */}
      {action && (
        <button
          onClick={action.onClick}
          className={cn(
            'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm shadow-soft transition-all duration-200 active:scale-95',
            action.variant === 'secondary'
              ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300 hover:bg-primary-200'
              : action.variant === 'outline'
              ? 'bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary dark:text-text-primary-dark hover:bg-background'
              : 'bg-primary-500 text-white hover:bg-primary-600 shadow-primary-500/20 shadow-lg'
          )}
        >
          {action.icon}
          {action.label}
        </button>
      )}
    </motion.div>
  );
};
