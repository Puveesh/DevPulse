import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface StepProgressHeaderProps {
  currentStep: 1 | 2 | 3;
}

const STEPS = [
  { step: 1, label: 'Profile Photo', description: 'Photo' },
  { step: 2, label: 'About You', description: 'Developer Profile' },
  { step: 3, label: 'Profile Links', description: 'Links' },
] as const;

export const StepProgressHeader: React.FC<StepProgressHeaderProps> = ({ currentStep }) => {
  return (
    <div className="w-full max-w-2xl mx-auto mb-2 px-2">
      <nav aria-label="Onboarding Progress" className="relative">
        <div className="flex items-center justify-between">
          {STEPS.map((s, index) => {
            const isCompleted = currentStep > s.step;
            const isCurrent = currentStep === s.step;
            const isPending = currentStep < s.step;

            return (
              <React.Fragment key={s.step}>
                {/* Step Item */}
                <div className="flex flex-col items-center relative z-10">
                  <div
                    aria-current={isCurrent ? 'step' : undefined}
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-all duration-200 border',
                      isCompleted &&
                        'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-500/30',
                      isCurrent &&
                        'bg-emerald-500/15 border-emerald-500 text-emerald-400 ring-4 ring-emerald-500/20 font-bold',
                      isPending &&
                        'bg-zinc-900 border-zinc-700/80 text-zinc-400'
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      <span>{s.step}</span>
                    )}
                  </div>
                  <span
                    className={cn(
                      'mt-2 text-xs md:text-sm font-medium tracking-tight text-center whitespace-nowrap',
                      isCurrent ? 'text-zinc-100 font-semibold' : isCompleted ? 'text-emerald-400' : 'text-zinc-400'
                    )}
                  >
                    {s.label}
                  </span>
                </div>

                {/* Connecting Line between steps */}
                {index < STEPS.length - 1 && (
                  <div className="flex-1 mx-3 md:mx-6 h-0.5 relative -top-3.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full transition-all duration-300',
                        currentStep > s.step ? 'w-full bg-emerald-500' : 'w-0 bg-transparent'
                      )}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
