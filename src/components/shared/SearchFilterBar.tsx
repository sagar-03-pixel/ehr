import React, { useState, useEffect } from 'react';
import { Search, X, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterOption {
  key: string;
  label: string;
  options: { label: string; value: string }[];
}

interface SearchFilterBarProps {
  onSearch: (query: string) => void;
  filters?: FilterOption[];
  onFilterChange?: (activeFilters: Record<string, string>) => void;
  placeholder?: string;
  className?: string;
}

export const SearchFilterBar: React.FC<SearchFilterBarProps> = ({
  onSearch,
  filters = [],
  onFilterChange,
  placeholder = 'Search patients, records, conditions...',
  className
}) => {
  const [query, setQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, onSearch]);

  const handleSelectFilter = (key: string, value: string) => {
    const updated = { ...activeFilters };
    if (value === 'ALL' || !value) {
      delete updated[key];
    } else {
      updated[key] = value;
    }
    setActiveFilters(updated);
    if (onFilterChange) onFilterChange(updated);
  };

  const clearFilter = (key: string) => {
    const updated = { ...activeFilters };
    delete updated[key];
    setActiveFilters(updated);
    if (onFilterChange) onFilterChange(updated);
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary dark:text-text-secondary-dark" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-10 pr-9 py-2.5 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl text-sm text-text-primary dark:text-text-primary-dark placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns */}
        {filters.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <Filter className="w-4 h-4 text-text-secondary dark:text-text-secondary-dark hidden sm:block" />
            {filters.map((f) => (
              <select
                key={f.key}
                value={activeFilters[f.key] || 'ALL'}
                onChange={(e) => handleSelectFilter(f.key, e.target.value)}
                className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-xs font-medium rounded-xl px-3 py-2.5 text-text-primary dark:text-text-primary-dark focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm cursor-pointer"
              >
                <option value="ALL">All {f.label}s</option>
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ))}
          </div>
        )}
      </div>

      {/* Active Filter Chips */}
      {Object.keys(activeFilters).length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-text-secondary dark:text-text-secondary-dark font-medium">Active filters:</span>
          {Object.entries(activeFilters).map(([key, val]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary-500/10 text-primary-600 dark:text-primary-400 border border-primary-500/20"
            >
              <span className="capitalize">{key}:</span> {val}
              <button onClick={() => clearFilter(key)} className="hover:text-primary-900 dark:hover:text-primary-100">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <button
            onClick={() => {
              setActiveFilters({});
              if (onFilterChange) onFilterChange({});
            }}
            className="text-xs text-text-secondary hover:text-text-primary underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};
