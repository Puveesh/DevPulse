import React, { useRef, useState } from 'react';
import { Camera, Trash2, Upload, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { getInitials } from '../../../lib/utils';

interface Step1PhotoProps {
  displayName?: string;
  photoDataUrl: string | null;
  onPhotoChange: (dataUrl: string | null, fileName: string | null) => void;
  onContinue: () => void;
}

export const Step1Photo: React.FC<Step1PhotoProps> = ({
  displayName = 'Developer',
  photoDataUrl,
  onPhotoChange,
  onContinue,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);

    // Validate type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrorMessage('Please upload a valid JPG, PNG, or WebP image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Validate size (2MB limit)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrorMessage('Image size exceeds 2MB. Please select a smaller photo.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoChange(reader.result, file.name);
      }
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read image file. Please try another image.');
    };
    reader.readAsDataURL(file);

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemovePhoto = () => {
    onPhotoChange(null, null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-8 text-center">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-100">
          Let's personalize your profile
        </h1>
        <p className="text-sm md:text-base text-zinc-400 max-w-md mx-auto">
          Start by adding a photo so your DevPulse profile feels like yours.
        </p>
      </div>

      {/* Avatar Preview Area */}
      <div className="flex flex-col items-center justify-center space-y-3 pt-2">
        <div className="relative group">
          <div className="h-30 w-30 md:h-40 md:w-40 rounded-full overflow-hidden border-2 border-dashed border-zinc-700 bg-zinc-900/90 flex items-center justify-center shadow-xl shadow-black/40 transition-all group-hover:border-emerald-500/50">
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt="Profile preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-zinc-400">
                <span className="text-3xl md:text-4xl font-bold tracking-wider text-emerald-400">
                  {getInitials(displayName)}
                </span>
                <span className="text-[11px] mt-1 text-zinc-400">Default Avatar</span>
              </div>
            )}
          </div>

          {/* Quick upload badge on bottom right of circle */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-1 right-1 p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/60 transition-transform active:scale-95 cursor-pointer"
            title="Upload photo"
            aria-label="Upload photo"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
          data-testid="onboarding-photo-input"
        />

        {/* Upload & Remove Action Buttons */}
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Upload className="h-4 w-4 shrink-0" />}
            className="border-zinc-700 hover:border-zinc-500 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-200 font-medium px-4 py-2"
          >
            {photoDataUrl ? 'Replace Photo' : 'Upload Photo'}
          </Button>

          {photoDataUrl && (
            <Button
              type="button"
              variant="outline"
              onClick={handleRemovePhoto}
              leftIcon={<Trash2 className="h-4 w-4 shrink-0 text-rose-400" />}
              className="border-zinc-800 text-rose-400 hover:text-rose-300 hover:border-rose-900/50 hover:bg-rose-950/20 font-medium px-4 py-2"
            >
              Remove
            </Button>
          )}
        </div>

        {/* Validation Error Message */}
        {errorMessage && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs text-left max-w-md">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <p className="text-xs text-zinc-400 max-w-sm">
          Supports JPG, PNG, or WebP up to 2MB. Profile photo is optional.
        </p>
      </div>

      {/* Step Navigation */}
      <div className="pt-6 border-t border-zinc-800/80 flex items-center justify-between">
        <span className="text-xs text-zinc-400">Step 1 of 3</span>
        <Button
          type="button"
          onClick={onContinue}
          leftIcon={<ArrowRight className="h-4 w-4 shrink-0" />}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 shadow-sm shadow-emerald-950/40"
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
