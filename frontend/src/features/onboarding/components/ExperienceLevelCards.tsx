import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { EXPERIENCE_LEVELS, type ExperienceOption } from '../data/onboardingData';

interface ExperienceLevelCardsProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
}

export const ExperienceLevelCards: React.FC<ExperienceLevelCardsProps> = ({
  value,
  onChange,
  error,
  required = true,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-zinc-200">
          Experience Level
          {required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        <span className="text-xs text-zinc-400">Select one option</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {EXPERIENCE_LEVELS.map((opt: ExperienceOption) => {
          const isSelected = value === opt.value;

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={cn(
                'group relative flex flex-col items-start p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer',
                isSelected
                  ? 'bg-emerald-500/10 border-emerald-500/60 shadow-sm shadow-emerald-500/15 ring-1 ring-emerald-500/30'
                  : 'bg-zinc-900/70 border-zinc-800/80 hover:bg-zinc-850 hover:border-zinc-700/90'
              )}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span
                  className={cn(
                    'text-sm font-semibold transition-colors',
                    isSelected ? 'text-emerald-400 font-bold' : 'text-zinc-200 group-hover:text-zinc-100'
                  )}
                >
                  {opt.label}
                </span>
                <CheckCircle2
                  className={cn(
                    'h-4 w-4 transition-all',
                    isSelected
                      ? 'text-emerald-400 opacity-100 scale-100'
                      : 'text-zinc-700 opacity-0 group-hover:opacity-40 scale-75'
                  )}
                />
              </div>

              <p
                className={cn(
                  'text-xs leading-relaxed transition-colors',
                  isSelected ? 'text-zinc-300' : 'text-zinc-400 group-hover:text-zinc-300'
                )}
              >
                {opt.description}
              </p>
            </button>
          );
        })}
      </div>

      {error && <p className="text-xs text-rose-400 mt-1">{error}</p>}
    </div>
  );
};
