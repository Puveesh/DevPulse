import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { QuickAddSingleSelect } from './QuickAddSingleSelect';
import { ExperienceLevelCards } from './ExperienceLevelCards';
import { LanguageQuickAdd } from './LanguageQuickAdd';
import { CategorizedQuickAdd } from './CategorizedQuickAdd';
import {
  PROFESSIONAL_TITLES,
  FRAMEWORK_CATEGORIES,
  TECHNOLOGY_CATEGORIES,
  CURRENT_FOCUS_OPTIONS,
} from '../data/onboardingData';

interface Step2AboutYouProps {
  title: string;
  onTitleChange: (val: string) => void;
  experienceLevel: string;
  onExperienceLevelChange: (val: string) => void;
  bio: string;
  onBioChange: (val: string) => void;
  languages: string[];
  onLanguagesChange: (val: string[]) => void;
  frameworks: string[];
  onFrameworksChange: (val: string[]) => void;
  technologies: string[];
  onTechnologiesChange: (val: string[]) => void;
  currentFocus: string;
  onCurrentFocusChange: (val: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

export const Step2AboutYou: React.FC<Step2AboutYouProps> = ({
  title,
  onTitleChange,
  experienceLevel,
  onExperienceLevelChange,
  bio,
  onBioChange,
  languages,
  onLanguagesChange,
  frameworks,
  onFrameworksChange,
  technologies,
  onTechnologiesChange,
  currentFocus,
  onCurrentFocusChange,
  onBack,
  onContinue,
}) => {
  const [errors, setErrors] = useState<{
    title?: string;
    experienceLevel?: string;
    bio?: string;
    languages?: string;
    frameworks?: string;
    currentFocus?: string;
  }>({});

  const handleValidateAndContinue = () => {
    const newErrors: typeof errors = {};

    if (!title.trim()) {
      newErrors.title = 'Professional title is required. Select an option or type your title.';
    }

    if (!experienceLevel.trim()) {
      newErrors.experienceLevel = 'Please select your experience level.';
    }

    const trimmedBio = bio.trim();
    if (!trimmedBio) {
      newErrors.bio = 'Developer bio is required (minimum 20 characters).';
    } else if (trimmedBio.length < 20) {
      newErrors.bio = `Bio must be at least 20 characters (${20 - trimmedBio.length} more characters needed).`;
    } else if (trimmedBio.length > 500) {
      newErrors.bio = `Bio cannot exceed 500 characters (${trimmedBio.length} / 500).`;
    }

    if (!languages || languages.length === 0) {
      newErrors.languages = 'Please select or add at least one programming language.';
    }

    if (!frameworks || frameworks.length === 0) {
      newErrors.frameworks = 'Please select or add at least one framework or library.';
    }

    if (!currentFocus.trim()) {
      newErrors.currentFocus = 'Please select or enter your current development focus.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      // Scroll to the first error smoothly
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setErrors({});
    onContinue();
  };

  const bioLength = bio.length;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-8">
      {/* Step Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-100">
          Tell us about yourself
        </h1>
        <p className="text-sm md:text-base text-zinc-400 max-w-lg mx-auto">
          Let's build your developer profile and tell the world what you work with.
        </p>
      </div>

      <div className="space-y-8 p-6 md:p-8 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 shadow-xl shadow-black/30 backdrop-blur-sm">
        {/* Section A: Professional Title */}
        <section className="space-y-2">
          <QuickAddSingleSelect
            label="Professional Title"
            value={title}
            onChange={(val) => {
              onTitleChange(val);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            options={PROFESSIONAL_TITLES}
            placeholder="e.g. Full-Stack Developer, DevOps Engineer, or type custom..."
            required
            error={errors.title}
            helperText="Click any quick-add chip or type a custom title."
          />
        </section>

        <hr className="border-zinc-800/80" />

        {/* Section B: Experience Level */}
        <section className="space-y-2">
          <ExperienceLevelCards
            value={experienceLevel}
            onChange={(val) => {
              onExperienceLevelChange(val);
              if (errors.experienceLevel) setErrors((prev) => ({ ...prev, experienceLevel: undefined }));
            }}
            required
            error={errors.experienceLevel}
          />
        </section>

        <hr className="border-zinc-800/80" />

        {/* Section C: Developer Bio */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-zinc-200">
              Developer Bio <span className="text-rose-400">*</span>
            </label>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'text-xs font-mono font-medium',
                  bioLength === 0
                    ? 'text-zinc-500'
                    : bioLength < 20
                    ? 'text-amber-400'
                    : bioLength <= 500
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                )}
              >
                {bioLength}/500 chars
              </span>
              {bioLength < 20 && bioLength > 0 && (
                <span className="text-[11px] text-amber-400/80">
                  (min 20)
                </span>
              )}
            </div>
          </div>

          <textarea
            value={bio}
            onChange={(e) => {
              onBioChange(e.target.value);
              if (errors.bio) setErrors((prev) => ({ ...prev, bio: undefined }));
            }}
            rows={4}
            placeholder="Tell us about yourself, what you build, your interests, and what you're passionate about in technology..."
            className={cn(
              'w-full rounded-lg border bg-zinc-900/90 p-3.5 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus:ring-2 resize-y min-h-[100px]',
              errors.bio
                ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-zinc-800 focus:border-emerald-500/70 focus:ring-emerald-500/20'
            )}
          />

          {errors.bio ? (
            <p className="text-xs text-rose-400">{errors.bio}</p>
          ) : (
            <p className="text-xs text-zinc-400">
              A brief intro to showcase on your developer profile (20–500 characters).
            </p>
          )}
        </section>

        <hr className="border-zinc-800/80" />

        {/* Section D: Primary Programming Languages */}
        <section className="space-y-2">
          <LanguageQuickAdd
            selectedLanguages={languages}
            onChange={(langs) => {
              onLanguagesChange(langs);
              if (errors.languages) setErrors((prev) => ({ ...prev, languages: undefined }));
            }}
            required
            error={errors.languages}
          />
        </section>

        <hr className="border-zinc-800/80" />

        {/* Section E: Frameworks */}
        <section className="space-y-2">
          <CategorizedQuickAdd
            label="Frameworks & Libraries"
            selectedItems={frameworks}
            onChange={(items) => {
              onFrameworksChange(items);
              if (errors.frameworks) setErrors((prev) => ({ ...prev, frameworks: undefined }));
            }}
            categories={FRAMEWORK_CATEGORIES}
            placeholder="Search frameworks (React, Spring Boot, PyTorch...)"
            required
            error={errors.frameworks}
            helperText="Select or add the primary frameworks you work with."
          />
        </section>

        <hr className="border-zinc-800/80" />

        {/* Section F: Technologies & Tools */}
        <section className="space-y-2">
          <CategorizedQuickAdd
            label="Technologies & Tools"
            selectedItems={technologies}
            onChange={onTechnologiesChange}
            categories={TECHNOLOGY_CATEGORIES}
            placeholder="Search databases, devops, tools (Docker, PostgreSQL, Git...)"
            required={false}
            helperText="Databases, cloud platforms, dev tools, or hardware/IoT you use (optional)."
          />
        </section>

        <hr className="border-zinc-800/80" />

        {/* Section G: Current Focus */}
        <section className="space-y-2">
          <QuickAddSingleSelect
            label="Current Focus"
            value={currentFocus}
            onChange={(val) => {
              onCurrentFocusChange(val);
              if (errors.currentFocus) setErrors((prev) => ({ ...prev, currentFocus: undefined }));
            }}
            options={CURRENT_FOCUS_OPTIONS}
            placeholder="e.g. Full-Stack Web Development, Learning New Languages..."
            required
            error={errors.currentFocus}
            helperText="What are you primarily building or focusing on right now?"
          />
        </section>
      </div>

      {/* Step Navigation */}
      <div className="pt-4 flex items-center justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4 shrink-0" />}
          className="border-zinc-700 text-zinc-300 hover:text-white font-medium px-4 py-2"
        >
          Back
        </Button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-400 hidden sm:inline">Step 2 of 3</span>
          <Button
            type="button"
            onClick={handleValidateAndContinue}
            leftIcon={<ArrowRight className="h-4 w-4 shrink-0" />}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 shadow-sm shadow-emerald-950/40"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};
