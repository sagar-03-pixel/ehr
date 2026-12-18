import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { scaleIn } from '@/lib/motion-variants';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'md'
}) => {
  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl'
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-text-primary/40 dark:bg-black/60 backdrop-blur-sm"
          />

          {/* Dialog Container */}
          <motion.div
            variants={scaleIn}
            initial="initial"
            animate="animate"
            exit="exit"
            className={cn(
              'relative w-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft-hover overflow-hidden z-10 my-8',
              maxWidthClasses[maxWidth]
            )}
          >
            {/* Header */}
            {(title || description) && (
              <div className="px-6 py-5 border-b border-border dark:border-border-dark flex items-start justify-between">
                <div>
                  {title && (
                    <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark">
                      {title}
                    </h3>
                  )}
                  {description && (
                    <p className="text-xs text-text-secondary dark:text-text-secondary-dark mt-1">
                      {description}
                    </p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-background dark:hover:bg-background-dark transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Body */}
            <div className="p-6">{children}</div>

            {/* Footer */}
            {footer && (
              <div className="px-6 py-4 bg-background/50 dark:bg-background-dark/50 border-t border-border dark:border-border-dark flex justify-end gap-3">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
