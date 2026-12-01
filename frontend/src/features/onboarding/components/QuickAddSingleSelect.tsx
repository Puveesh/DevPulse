import React, { useState } from 'react';
import { Search, X, Check } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface QuickAddSingleSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
}

export const QuickAddSingleSelect: React.FC<QuickAddSingleSelectProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option or type custom value...',
  required = false,
  error,
  helperText,
}) => {
  const [filterText, setFilterText] = useState('');
  const [showAll, setShowAll] = useState(false);

  // Filter chips based on filterText
  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(filterText.trim().toLowerCase())
  );

  // If user hasn't typed in search, show top 12 or all if showAll is true
  const displayedOptions = filterText.trim()
    ? filteredOptions
    : showAll
    ? options
    : options.slice(0, 14);

  const isCustomValue = Boolean(
    value.trim() && !options.some((opt) => opt.toLowerCase() === value.trim().toLowerCase())
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-zinc-200">
          {label}
          {required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        {isCustomValue && (
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            Custom entry
          </span>
        )}
      </div>

      {/* Main input for custom typing or displaying selected */}
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            'w-full rounded-lg border bg-zinc-900/90 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus:ring-2',
            error
              ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-zinc-800 focus:border-emerald-500/70 focus:ring-emerald-500/20'
          )}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 p-1"
            title="Clear selection"
            aria-label="Clear selection"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {error ? (
        <p className="text-xs text-rose-400 mt-1">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-zinc-400 mt-1">{helperText}</p>
      ) : null}

      {/* Quick-add chips section header with quick filter */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
            Quick-Add Options
          </span>
          {options.length > 14 && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3 w-3 absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter options..."
                  className="h-6 w-32 rounded bg-zinc-950 border border-zinc-800 pl-6 pr-2 text-[11px] text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-zinc-700"
                />
              </div>
              {!filterText && (
                <button
                  type="button"
                  onClick={() => setShowAll(!showAll)}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium underline underline-offset-2 ml-1"
                >
                  {showAll ? 'Show fewer' : `Show all (${options.length})`}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Clickable Quick-Add Chips */}
        <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 py-1 custom-scrollbar">
          {displayedOptions.map((opt) => {
            const isSelected = value.trim().toLowerCase() === opt.toLowerCase();

            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    onChange('');
                  } else {
                    onChange(opt);
                  }
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 border cursor-pointer',
                  isSelected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-500/20 font-semibold ring-1 ring-emerald-500/30'
                    : 'bg-zinc-900/80 text-zinc-300 border-zinc-800 hover:bg-zinc-800/80 hover:text-zinc-100 hover:border-zinc-700'
                )}
              >
                {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                <span>{opt}</span>
              </button>
            );
          })}

          {displayedOptions.length === 0 && (
            <p className="text-xs text-zinc-400 italic py-1">
              No matching predefined options. You can use your custom title above!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
