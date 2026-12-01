import { DevPulseLogo } from './DevPulseLogo';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export function LoadingSpinner({ className, message }: { className?: string; message?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center p-8 space-y-3', className)}>
      <div className="relative flex items-center justify-center">
        <DevPulseLogo size="md" variant="badge" animated />
        <Loader2 className="absolute -inset-1.5 w-11 h-11 text-blue-500/30 animate-spin pointer-events-none" />
      </div>
      {message && <p className="text-xs text-zinc-400 font-medium tracking-wide">{message}</p>}
    </div>
  );
}

export default LoadingSpinner;
