import React from 'react';
import { cn } from '../../lib/utils';

export interface DevPulseLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'icon' | 'badge';
  showText?: boolean;
  subtitle?: string;
  centered?: boolean;
  animated?: boolean;
  className?: string;
  iconClassName?: string;
}

const sizeConfig = {
  xs: {
    container: 'w-5 h-5 rounded',
    svg: 'w-3.5 h-3.5',
    title: 'text-xs font-semibold',
    subtitle: 'text-[9px]',
    gap: 'gap-1.5',
  },
  sm: {
    container: 'w-7 h-7 rounded-lg',
    svg: 'w-4 h-4',
    title: 'text-sm font-bold',
    subtitle: 'text-[10px]',
    gap: 'gap-2',
  },
  md: {
    container: 'w-8 h-8 rounded-lg',
    svg: 'w-5 h-5',
    title: 'text-base font-bold',
    subtitle: 'text-xs',
    gap: 'gap-2.5',
  },
  lg: {
    container: 'w-12 h-12 rounded-xl',
    svg: 'w-7 h-7',
    title: 'text-2xl font-bold',
    subtitle: 'text-xs',
    gap: 'gap-3',
  },
  xl: {
    container: 'w-16 h-16 rounded-2xl',
    svg: 'w-9 h-9',
    title: 'text-3xl font-extrabold',
    subtitle: 'text-sm',
    gap: 'gap-3.5',
  },
};

/**
 * Modern, recognizable DevPulse logo symbol combining developer brackets (< >)
 * with an engineering activity pulse waveform (/\\/).
 * Supports both dark and light themes cleanly.
 */
export const DevPulseLogoMark = React.memo(function DevPulseLogoMark({
  className = 'w-5 h-5',
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0 transition-transform duration-150', className)}
      aria-label="DevPulse Logo Mark"
    >
      <defs>
        <linearGradient id="dp-bracket-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id="dp-pulse-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>

      {/* Code Chevron Left: < */}
      <path
        d="M 20 37 L 11 50 L 20 63"
        stroke="url(#dp-bracket-grad)"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Velocity / ECG Pulse Waveform: /\/ */}
      <path
        d="M 28 50 H 37 L 43 64 L 50 26 L 57 64 L 63 50 H 72"
        stroke="url(#dp-pulse-grad)"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(animated && 'animate-pulse')}
      />

      {/* Code Chevron Right: > */}
      <path
        d="M 80 37 L 89 50 L 80 63"
        stroke="url(#dp-bracket-grad)"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

/**
 * Universal DevPulse application logo component.
 * Can render as a standalone vector mark, badge, or full brand lockup with text and subtitle.
 */
export const DevPulseLogo = React.memo(function DevPulseLogo({
  size = 'md',
  variant = 'badge',
  showText = false,
  subtitle,
  centered = false,
  animated = false,
  className,
  iconClassName,
}: DevPulseLogoProps) {
  const cfg = sizeConfig[size];

  const iconElement =
    variant === 'badge' ? (
      <div
        className={cn(
          'flex items-center justify-center shrink-0 border transition-colors shadow-xs',
          'bg-blue-600/15 border-blue-500/30 text-blue-400',
          'in-[.light]:bg-blue-50 in-[.light]:border-blue-200 in-[.light]:text-blue-600',
          cfg.container,
          iconClassName
        )}
      >
        <DevPulseLogoMark className={cfg.svg} animated={animated} />
      </div>
    ) : (
      <DevPulseLogoMark className={cn(cfg.svg, iconClassName)} animated={animated} />
    );

  if (!showText && !subtitle) {
    return iconElement;
  }

  return (
    <div
      className={cn(
        'flex',
        centered ? 'flex-col items-center text-center space-y-2' : `items-center ${cfg.gap}`,
        className
      )}
    >
      {iconElement}
      <div className={centered ? 'text-center' : 'text-left'}>
        {showText && (
          <span
            className={cn(
              'tracking-tight font-sans text-zinc-100 in-[.light]:text-zinc-900 leading-none block',
              cfg.title
            )}
          >
            DevPulse
          </span>
        )}
        {subtitle && (
          <span
            className={cn(
              'text-zinc-400 in-[.light]:text-zinc-500 font-sans block',
              size === 'sm' || size === 'xs' ? 'font-mono' : 'mt-1',
              cfg.subtitle
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
});

export default DevPulseLogo;
