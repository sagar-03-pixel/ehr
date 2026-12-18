import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ConfidenceGaugeProps {
  value: number; // 0 to 100
  label?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export const ConfidenceGauge: React.FC<ConfidenceGaugeProps> = ({
  value,
  label = 'AI Confidence Score',
  size = 220,
  strokeWidth = 16,
  className
}) => {
  const [displayValue, setDisplayValue] = useState(0);

  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius; // Half arc gauge
  const progressOffset = circumference - (value / 100) * circumference;

  useEffect(() => {
    let start = 0;
    const duration = 1200;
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

  const getColor = (val: number) => {
    if (val < 40) return '#10b981'; // Green
    if (val < 70) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  const currentColor = getColor(value);

  return (
    <div className={cn('flex flex-col items-center justify-center relative w-full max-w-full', className)}>
      <svg
        width={size}
        height={size / 2 + 25}
        viewBox={`0 0 ${size} ${size / 2 + 25}`}
        className="overflow-visible max-w-full h-auto"
      >
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>

        {/* Background Track Arc */}
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Animated Progress Arc */}
        <motion.path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke={currentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: progressOffset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>

      {/* Counter Overlay */}
      <div className="absolute top-[42%] flex flex-col items-center text-center">
        <motion.span
          className="text-4xl font-extrabold tracking-tight text-text-primary dark:text-text-primary-dark"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          {displayValue}%
        </motion.span>
        {label && (
          <span className="text-xs font-medium text-text-secondary dark:text-text-secondary-dark mt-1">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};
