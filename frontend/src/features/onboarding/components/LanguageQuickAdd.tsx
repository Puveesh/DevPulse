import React, { useState } from 'react';
import { Search, Plus, X, Check } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { PROGRAMMING_LANGUAGES } from '../data/onboardingData';

interface LanguageQuickAddProps {
  selectedLanguages: string[];
  onChange: (languages: string[]) => void;
  error?: string;
  required?: boolean;
}

export const LanguageQuickAdd: React.FC<LanguageQuickAddProps> = ({
  selectedLanguages,
  onChange,
  error,
  required = true,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [customInput, setCustomInput] = useState('');

  // Handle adding a language
  const handleAddLanguage = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;

    // Check duplicate case-insensitively
    const exists = selectedLanguages.some(
      (lang) => lang.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      // Find matching predefined case if available
      const matchingPredefined = PROGRAMMING_LANGUAGES.find(
        (l) => l.toLowerCase() === trimmed.toLowerCase()
      );
      onChange([...selectedLanguages, matchingPredefined || trimmed]);
    }
    setCustomInput('');
  };

  // Handle removing a language
  const handleRemoveLanguage = (langToRemove: string) => {
    onChange(selectedLanguages.filter((l) => l !== langToRemove));
  };

  // Toggle selection of a chip
  const handleToggle = (lang: string) => {
    const isSelected = selectedLanguages.some(
      (l) => l.toLowerCase() === lang.toLowerCase()
    );
    if (isSelected) {
      onChange(selectedLanguages.filter((l) => l.toLowerCase() !== lang.toLowerCase()));
    } else {
      onChange([...selectedLanguages, lang]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddLanguage(customInput);
    }
  };

  // Filter predefined options by search query
  const filteredLanguages = PROGRAMMING_LANGUAGES.filter((lang) =>
    lang.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-zinc-200">
          Primary Programming Languages
          {required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        <span className="text-xs text-zinc-400">
          {selectedLanguages.length > 0 ? (
            <span className="text-emerald-400 font-medium">
              {selectedLanguages.length} selected
            </span>
          ) : (
            'Select one or more'
          )}
        </span>
      </div>

      {/* Selected tags display */}
      {selectedLanguages.length > 0 && (
        <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] font-semibold text-zinc-400 mr-1 uppercase tracking-wider">
            Selected:
          </span>
          {selectedLanguages.map((lang) => (
            <span
              key={lang}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
            >
              <span>{lang}</span>
              <button
                type="button"
                onClick={() => handleRemoveLanguage(lang)}
                className="rounded-full p-0.5 hover:bg-emerald-500/30 text-emerald-300 hover:text-white transition-colors"
                title={`Remove ${lang}`}
                aria-label={`Remove ${lang}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search and custom input bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search languages..."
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

        {/* Custom Language Adder */}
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
            onClick={() => handleAddLanguage(customInput)}
            disabled={!customInput.trim()}
            className="ml-1 p-2 rounded-lg bg-zinc-800 hover:bg-emerald-600 disabled:opacity-40 disabled:hover:bg-zinc-800 text-zinc-200 hover:text-white transition-colors cursor-pointer"
            title="Add language"
            aria-label="Add custom language"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-400 mt-1">{error}</p>}

      {/* Predefined clickable chips */}
      <div className="pt-1">
        <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 py-1 custom-scrollbar">
          {filteredLanguages.map((lang) => {
            const isSelected = selectedLanguages.some(
              (l) => l.toLowerCase() === lang.toLowerCase()
            );

            return (
              <button
                key={lang}
                type="button"
                onClick={() => handleToggle(lang)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 border cursor-pointer',
                  isSelected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-500/20 font-semibold ring-1 ring-emerald-500/30'
                    : 'bg-zinc-900/80 text-zinc-300 border-zinc-800 hover:bg-zinc-800/80 hover:text-zinc-100 hover:border-zinc-700'
                )}
              >
                {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                <span>{lang}</span>
              </button>
            );
          })}

          {filteredLanguages.length === 0 && (
            <div className="flex items-center justify-between w-full py-2 px-3 rounded bg-zinc-900/40 border border-zinc-800/60">
              <span className="text-xs text-zinc-400">
                No matching language found for "{searchQuery}".
              </span>
              <button
                type="button"
                onClick={() => {
                  handleAddLanguage(searchQuery);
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
    </div>
  );
};
