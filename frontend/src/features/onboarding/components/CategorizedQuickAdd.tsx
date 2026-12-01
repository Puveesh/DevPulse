import React, { useState } from 'react';
import { Search, Plus, X, Check } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { CategoryGroup } from '../data/onboardingData';

interface CategorizedQuickAddProps {
  label: string;
  selectedItems: string[];
  onChange: (items: string[]) => void;
  categories: CategoryGroup[];
  placeholder?: string;
  error?: string;
  required?: boolean;
  helperText?: string;
}

export const CategorizedQuickAdd: React.FC<CategorizedQuickAddProps> = ({
  label,
  selectedItems,
  onChange,
  categories,
  placeholder = 'Search or add custom...',
  error,
  required = false,
  helperText,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [customInput, setCustomInput] = useState('');

  // Handle adding an item
  const handleAddItem = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;

    // Check duplicate case-insensitively
    const exists = selectedItems.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      // Find matching predefined case if available
      let matchedName = trimmed;
      for (const group of categories) {
        const found = group.items.find(
          (i) => i.toLowerCase() === trimmed.toLowerCase()
        );
        if (found) {
          matchedName = found;
          break;
        }
      }
      onChange([...selectedItems, matchedName]);
    }
    setCustomInput('');
  };

  // Handle removing an item
  const handleRemoveItem = (itemToRemove: string) => {
    onChange(selectedItems.filter((i) => i !== itemToRemove));
  };

  // Toggle selection of a chip
  const handleToggle = (item: string) => {
    const isSelected = selectedItems.some(
      (i) => i.toLowerCase() === item.toLowerCase()
    );
    if (isSelected) {
      onChange(selectedItems.filter((i) => i.toLowerCase() !== item.toLowerCase()));
    } else {
      onChange([...selectedItems, item]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddItem(customInput);
    }
  };

  // Flattened or filtered list of options based on active category & search query
  const query = searchQuery.trim().toLowerCase();

  // If category is 'All', collect from all categories
  const relevantGroups =
    activeCategory === 'All'
      ? categories
      : categories.filter((c) => c.category === activeCategory);

  const displayedGroups = relevantGroups
    .map((g) => ({
      category: g.category,
      items: g.items.filter((item) => item.toLowerCase().includes(query)),
    }))
    .filter((g) => g.items.length > 0);

  const totalMatchingItems = displayedGroups.reduce(
    (acc, g) => acc + g.items.length,
    0
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-zinc-200">
          {label}
          {required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        <span className="text-xs text-zinc-400">
          {selectedItems.length > 0 ? (
            <span className="text-emerald-400 font-medium">
              {selectedItems.length} selected
            </span>
          ) : required ? (
            'Select at least one'
          ) : (
            'Optional'
          )}
        </span>
      </div>

      {/* Selected tags display */}
      {selectedItems.length > 0 && (
        <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] font-semibold text-zinc-400 mr-1 uppercase tracking-wider">
            Selected:
          </span>
          {selectedItems.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => handleRemoveItem(item)}
                className="rounded-full p-0.5 hover:bg-emerald-500/30 text-emerald-300 hover:text-white transition-colors"
                title={`Remove ${item}`}
                aria-label={`Remove ${item}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Category selector pills */}
      <div className="flex flex-wrap gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => setActiveCategory('All')}
          className={cn(
            'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
            activeCategory === 'All'
              ? 'bg-zinc-800 text-zinc-100 border border-zinc-700 font-semibold'
              : 'bg-zinc-900/50 text-zinc-400 hover:text-zinc-200 border border-transparent'
          )}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.category}
            type="button"
            onClick={() => setActiveCategory(c.category)}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
              activeCategory === c.category
                ? 'bg-zinc-800 text-zinc-100 border border-zinc-700 font-semibold'
                : 'bg-zinc-900/50 text-zinc-400 hover:text-zinc-200 border border-transparent'
            )}
          >
            {c.category}
          </button>
        ))}
      </div>

      {/* Search and custom input bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 pl-9 pr-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Custom Adder */}
        <div className="relative flex items-center">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add custom..."
            className="w-32 sm:w-36 rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/70"
          />
          <button
            type="button"
            onClick={() => handleAddItem(customInput)}
            disabled={!customInput.trim()}
            className="ml-1 p-2 rounded-lg bg-zinc-800 hover:bg-emerald-600 disabled:opacity-40 disabled:hover:bg-zinc-800 text-zinc-200 hover:text-white transition-colors cursor-pointer"
            title="Add custom item"
            aria-label="Add custom item"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-xs text-rose-400 mt-1">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-zinc-400 mt-1">{helperText}</p>
      ) : null}

      {/* Predefined categorized chips */}
      <div className="pt-1 space-y-3 max-h-56 overflow-y-auto pr-1 py-1 custom-scrollbar">
        {displayedGroups.map((group) => (
          <div key={group.category} className="space-y-1.5">
            {activeCategory === 'All' && (
              <span className="text-[11px] font-semibold text-zinc-400 tracking-wider uppercase block">
                {group.category}
              </span>
            )}
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((item) => {
                const isSelected = selectedItems.some(
                  (i) => i.toLowerCase() === item.toLowerCase()
                );

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleToggle(item)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 border cursor-pointer',
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-500/20 font-semibold ring-1 ring-emerald-500/30'
                        : 'bg-zinc-900/80 text-zinc-300 border-zinc-800 hover:bg-zinc-800/80 hover:text-zinc-100 hover:border-zinc-700'
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {totalMatchingItems === 0 && (
          <div className="flex items-center justify-between w-full py-2 px-3 rounded bg-zinc-900/40 border border-zinc-800/60">
            <span className="text-xs text-zinc-400">
              No matching option found for "{searchQuery}".
            </span>
            <button
              type="button"
              onClick={() => {
                handleAddItem(searchQuery);
                setSearchQuery('');
              }}
              className="text-xs text-emerald-400 hover:underline font-medium"
            >
              + Add "{searchQuery}"
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
