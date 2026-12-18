import React, { createContext, useContext, useEffect, useState } from 'react';

export type AccentKey = 'blue' | 'emerald' | 'violet' | 'amber' | 'rose';

const ACCENT_PALETTES: Record<AccentKey, {
  swatch: string;
  light: Record<string, string>;
  dark: Record<string, string>;
}> = {
  blue: {
    swatch: '#3b82f6',
    light: {
      '--primary-50': '#eff6ff', '--primary-100': '#dbeafe', '--primary-200': '#bfdbfe',
      '--primary-400': '#60a5fa', '--primary-500': '#3b82f6', '--primary-600': '#2563eb',
      '--primary-700': '#1d4ed8', '--primary-900': '#1e3a8a',
    },
    dark: {
      '--primary-50': '#172554', '--primary-100': '#1e3a8a', '--primary-200': '#1d4ed8',
      '--primary-400': '#3b82f6', '--primary-500': '#60a5fa', '--primary-600': '#93c5fd',
      '--primary-700': '#bfdbfe', '--primary-900': '#eff6ff',
    },
  },
  emerald: {
    swatch: '#10b981',
    light: {
      '--primary-50': '#ecfdf5', '--primary-100': '#d1fae5', '--primary-200': '#a7f3d0',
      '--primary-400': '#34d399', '--primary-500': '#10b981', '--primary-600': '#059669',
      '--primary-700': '#047857', '--primary-900': '#064e3b',
    },
    dark: {
      '--primary-50': '#022c22', '--primary-100': '#064e3b', '--primary-200': '#047857',
      '--primary-400': '#10b981', '--primary-500': '#34d399', '--primary-600': '#6ee7b7',
      '--primary-700': '#a7f3d0', '--primary-900': '#ecfdf5',
    },
  },
  violet: {
    swatch: '#8b5cf6',
    light: {
      '--primary-50': '#f5f3ff', '--primary-100': '#ede9fe', '--primary-200': '#ddd6fe',
      '--primary-400': '#a78bfa', '--primary-500': '#8b5cf6', '--primary-600': '#7c3aed',
      '--primary-700': '#6d28d9', '--primary-900': '#4c1d95',
    },
    dark: {
      '--primary-50': '#2e1065', '--primary-100': '#4c1d95', '--primary-200': '#6d28d9',
      '--primary-400': '#8b5cf6', '--primary-500': '#a78bfa', '--primary-600': '#c4b5fd',
      '--primary-700': '#ddd6fe', '--primary-900': '#f5f3ff',
    },
  },
  amber: {
    swatch: '#f59e0b',
    light: {
      '--primary-50': '#fffbeb', '--primary-100': '#fef3c7', '--primary-200': '#fde68a',
      '--primary-400': '#fbbf24', '--primary-500': '#f59e0b', '--primary-600': '#d97706',
      '--primary-700': '#b45309', '--primary-900': '#78350f',
    },
    dark: {
      '--primary-50': '#451a03', '--primary-100': '#78350f', '--primary-200': '#b45309',
      '--primary-400': '#f59e0b', '--primary-500': '#fbbf24', '--primary-600': '#fcd34d',
      '--primary-700': '#fde68a', '--primary-900': '#fffbeb',
    },
  },
  rose: {
    swatch: '#ef4444',
    light: {
      '--primary-50': '#fef2f2', '--primary-100': '#fee2e2', '--primary-200': '#fecaca',
      '--primary-400': '#f87171', '--primary-500': '#ef4444', '--primary-600': '#dc2626',
      '--primary-700': '#b91c1c', '--primary-900': '#7f1d1d',
    },
    dark: {
      '--primary-50': '#450a0a', '--primary-100': '#7f1d1d', '--primary-200': '#b91c1c',
      '--primary-400': '#ef4444', '--primary-500': '#f87171', '--primary-600': '#fca5a5',
      '--primary-700': '#fecaca', '--primary-900': '#fef2f2',
    },
  },
};

export const ACCENT_OPTIONS = Object.entries(ACCENT_PALETTES).map(([key, val]) => ({
  key: key as AccentKey,
  color: val.swatch,
}));

interface ThemeContextType {
  isDark: boolean;
  accent: AccentKey;
  toggleTheme: () => void;
  setTheme: (dark: boolean) => void;
  setAccent: (accent: AccentKey) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    try {
      const stored = localStorage.getItem('ehr-theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  const [accent, setAccentState] = useState<AccentKey>(() => {
    try {
      const stored = localStorage.getItem('ehr-accent') as AccentKey | null;
      return stored && stored in ACCENT_PALETTES ? stored : 'blue';
    } catch {
      return 'blue';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }

    const palette = isDark ? ACCENT_PALETTES[accent].dark : ACCENT_PALETTES[accent].light;
    Object.entries(palette).forEach(([cssVar, val]) => {
      root.style.setProperty(cssVar, val);
    });

    try {
      localStorage.setItem('ehr-theme', isDark ? 'dark' : 'light');
      localStorage.setItem('ehr-accent', accent);
    } catch {
      /* ignore storage errors */
    }
  }, [isDark, accent]);

  const toggleTheme = () => setIsDark((d) => !d);
  const setTheme = (dark: boolean) => setIsDark(dark);
  const setAccent = (next: AccentKey) => setAccentState(next);

  return (
    <ThemeContext.Provider value={{ isDark, accent, toggleTheme, setTheme, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
