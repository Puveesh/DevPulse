import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import {
  isOnboardingCompleted,
  loadOnboardingDraft,
  saveOnboardingDraft,
  markOnboardingCompleted,
  INITIAL_ONBOARDING_DRAFT,
  ONBOARDING_DRAFT_KEY_PREFIX,
  ONBOARDING_COMPLETED_KEY_PREFIX,
} from '../features/onboarding/onboardingUtils';
import { Step1Photo } from '../features/onboarding/components/Step1Photo';
import { Step2AboutYou } from '../features/onboarding/components/Step2AboutYou';
import { Step3Links } from '../features/onboarding/components/Step3Links';
import { QuickAddSingleSelect } from '../features/onboarding/components/QuickAddSingleSelect';
import { ExperienceLevelCards } from '../features/onboarding/components/ExperienceLevelCards';
import { LanguageQuickAdd } from '../features/onboarding/components/LanguageQuickAdd';
import { CategorizedQuickAdd } from '../features/onboarding/components/CategorizedQuickAdd';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { OnboardingRoute } from '../components/common/OnboardingRoute';
import * as AuthContextModule from '../contexts/AuthContext';
import {
  FRAMEWORK_CATEGORIES,
  PROFESSIONAL_TITLES,
  EXPERIENCE_LEVELS,
} from '../features/onboarding/data/onboardingData';

describe('Developer Profile Onboarding Flow Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.scrollTo = vi.fn();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  describe('1. Onboarding Completion Logic & Utilities', () => {
    it('evaluates newly registered user as incomplete', () => {
      const newUser = {
        id: 'u-new',
        email: 'developer@example.com',
        displayName: 'New Dev',
        createdAt: '2026-11-27T00:00:00Z',
      };

      expect(isOnboardingCompleted(newUser as any)).toBe(false);
    });

    it('evaluates user with complete profile as completed', () => {
      const completeUser = {
        id: 'u-complete',
        email: 'developer@example.com',
        displayName: 'Full Stack Dev',
        createdAt: '2026-11-27T00:00:00Z',
        professionalTitle: 'Full-Stack Developer',
        experienceLevel: 'Intermediate',
        bio: 'Full-stack software developer with passion for building scalable web apps',
        programmingLanguages: 'TypeScript, Python',
        technologies: 'React, Node.js, PostgreSQL',
        currentFocus: 'Full-Stack Web Development',
      };

      expect(isOnboardingCompleted(completeUser as any)).toBe(true);
    });

    it('honors local storage completion flag', () => {
      const user = {
        id: 'u-flagged',
        email: 'flagged@example.com',
        displayName: 'Flagged User',
        createdAt: '2026-11-27T00:00:00Z',
      };

      expect(isOnboardingCompleted(user as any)).toBe(false);
      localStorage.setItem(`${ONBOARDING_COMPLETED_KEY_PREFIX}u-flagged`, 'true');
      expect(isOnboardingCompleted(user as any)).toBe(true);
    });

    it('persists and restores onboarding draft correctly', () => {
      const draft = {
        ...INITIAL_ONBOARDING_DRAFT,
        step: 2 as const,
        professionalTitle: 'Backend Developer',
        experienceLevel: 'Experienced',
        bio: 'Backend systems engineer building high-throughput microservices',
        programmingLanguages: ['Java', 'Go'],
        frameworks: ['Spring Boot'],
        technologies: ['PostgreSQL', 'Docker'],
        currentFocus: 'Backend Systems',
      };

      saveOnboardingDraft('u-draft', draft);
      const loaded = loadOnboardingDraft('u-draft');

      expect(loaded.step).toBe(2);
      expect(loaded.professionalTitle).toBe('Backend Developer');
      expect(loaded.programmingLanguages).toEqual(['Java', 'Go']);
      expect(loaded.technologies).toEqual(['PostgreSQL', 'Docker']);
    });

    it('markOnboardingCompleted clears draft and sets completion marker', () => {
      localStorage.setItem(`${ONBOARDING_DRAFT_KEY_PREFIX}u-1`, JSON.stringify({ step: 3 }));
      markOnboardingCompleted('u-1');

      expect(localStorage.getItem(`${ONBOARDING_DRAFT_KEY_PREFIX}u-1`)).toBeNull();
      expect(localStorage.getItem(`${ONBOARDING_COMPLETED_KEY_PREFIX}u-1`)).toBe('true');
    });
  });

  describe('2. Step 1 — Profile Photo', () => {
    it('renders circular preview with default initials when no photo uploaded', () => {
      render(
        <Step1Photo
          displayName="Alex Rivera"
          photoDataUrl={null}
          onPhotoChange={vi.fn()}
          onContinue={vi.fn()}
        />
      );

      expect(screen.getByText("Let's personalize your profile")).toBeDefined();
      expect(screen.getByText('AR')).toBeDefined();
      expect(screen.getByText('Upload Photo')).toBeDefined();
      expect(screen.getByText('Continue')).toBeDefined();
    });

    it('renders image preview when photoDataUrl is provided', () => {
      const fakeDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      render(
        <Step1Photo
          displayName="Alex Rivera"
          photoDataUrl={fakeDataUrl}
          onPhotoChange={vi.fn()}
          onContinue={vi.fn()}
        />
      );

      const img = screen.getByAltText('Profile preview') as HTMLImageElement;
      expect(img.src).toBe(fakeDataUrl);
      expect(screen.getByText('Replace Photo')).toBeDefined();
      expect(screen.getByText('Remove')).toBeDefined();
    });

    it('allows continuing without uploading a photo (optional)', () => {
      const continueSpy = vi.fn();
      render(
        <Step1Photo
          displayName="Alex Rivera"
          photoDataUrl={null}
          onPhotoChange={vi.fn()}
          onContinue={continueSpy}
        />
      );

      fireEvent.click(screen.getByText('Continue'));
      expect(continueSpy).toHaveBeenCalledTimes(1);
    });

    it('validates file type and rejects non-image files', () => {
      render(
        <Step1Photo
          displayName="Alex Rivera"
          photoDataUrl={null}
          onPhotoChange={vi.fn()}
          onContinue={vi.fn()}
        />
      );

      const input = screen.getByTestId('onboarding-photo-input') as HTMLInputElement;
      const file = new File(['text content'], 'notes.txt', { type: 'text/plain' });

      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText('Please upload a valid JPG, PNG, or WebP image.')).toBeDefined();
    });
  });

  describe('3. QuickAddSingleSelect (Professional Title & Current Focus)', () => {
    it('allows selecting a predefined chip directly without a dropdown', () => {
      const onChange = vi.fn();
      render(
        <QuickAddSingleSelect
          label="Professional Title"
          value=""
          onChange={onChange}
          options={PROFESSIONAL_TITLES}
          required
        />
      );

      const chip = screen.getByText('Full-Stack Developer');
      fireEvent.click(chip);
      expect(onChange).toHaveBeenCalledWith('Full-Stack Developer');
    });

    it('accepts custom typed input not in the predefined list', () => {
      const onChange = vi.fn();
      render(
        <QuickAddSingleSelect
          label="Professional Title"
          value=""
          onChange={onChange}
          options={PROFESSIONAL_TITLES}
          placeholder="Enter title..."
        />
      );

      const input = screen.getByPlaceholderText('Enter title...');
      fireEvent.change(input, { target: { value: 'Quantum Computing Specialist' } });
      expect(onChange).toHaveBeenCalledWith('Quantum Computing Specialist');
    });

    it('highlights chip when current value matches option', () => {
      render(
        <QuickAddSingleSelect
          label="Professional Title"
          value="Frontend Developer"
          onChange={vi.fn()}
          options={PROFESSIONAL_TITLES}
        />
      );

      const chip = screen.getByText('Frontend Developer').closest('button');
      expect(chip?.className).toContain('bg-emerald-500/20');
    });

    it('filters quick-add chips in real time via filter input', () => {
      render(
        <QuickAddSingleSelect
          label="Professional Title"
          value=""
          onChange={vi.fn()}
          options={PROFESSIONAL_TITLES}
        />
      );

      const filterInput = screen.getByPlaceholderText('Filter options...');
      fireEvent.change(filterInput, { target: { value: 'DevOps' } });

      expect(screen.getByText('DevOps Engineer')).toBeDefined();
      expect(screen.queryByText('UI/UX Designer')).toBeNull();
    });
  });

  describe('4. ExperienceLevelCards (NO DROPDOWNS)', () => {
    it('renders all 6 experience levels with descriptions as clickable cards', () => {
      const onChange = vi.fn();
      render(
        <ExperienceLevelCards
          value=""
          onChange={onChange}
          required
        />
      );

      EXPERIENCE_LEVELS.forEach((level) => {
        expect(screen.getByText(level.label)).toBeDefined();
        expect(screen.getByText(level.description)).toBeDefined();
      });

      // Select Junior
      fireEvent.click(screen.getByText('Junior'));
      expect(onChange).toHaveBeenCalledWith('Junior');
    });

    it('visually highlights the selected card', () => {
      render(
        <ExperienceLevelCards
          value="Senior"
          onChange={vi.fn()}
          required
        />
      );

      const seniorCard = screen.getByText('Senior').closest('button');
      expect(seniorCard?.className).toContain('border-emerald-500/60');
    });
  });

  describe('5. LanguageQuickAdd (Primary Programming Languages)', () => {
    it('toggles selection when clicking predefined chip', () => {
      const onChange = vi.fn();
      render(
        <LanguageQuickAdd
          selectedLanguages={['TypeScript']}
          onChange={onChange}
          required
        />
      );

      // Deselect TypeScript by clicking the chip in the list
      const tsChips = screen.getAllByText('TypeScript');
      fireEvent.click(tsChips[tsChips.length - 1]);
      expect(onChange).toHaveBeenCalledWith([]);

      // Select Python
      fireEvent.click(screen.getByText('Python'));
      expect(onChange).toHaveBeenCalledWith(['TypeScript', 'Python']);
    });

    it('allows typing and adding custom language with Enter key', () => {
      const onChange = vi.fn();
      render(
        <LanguageQuickAdd
          selectedLanguages={['JavaScript']}
          onChange={onChange}
          required
        />
      );

      const customInput = screen.getByPlaceholderText('Add custom...');
      fireEvent.change(customInput, { target: { value: 'Mojo' } });
      fireEvent.keyDown(customInput, { key: 'Enter' });

      expect(onChange).toHaveBeenCalledWith(['JavaScript', 'Mojo']);
    });

    it('prevents case-insensitive duplicates', () => {
      const onChange = vi.fn();
      render(
        <LanguageQuickAdd
          selectedLanguages={['Rust']}
          onChange={onChange}
          required
        />
      );

      const customInput = screen.getByPlaceholderText('Add custom...');
      fireEvent.change(customInput, { target: { value: 'rust' } });
      fireEvent.keyDown(customInput, { key: 'Enter' });

      // Should not add duplicate
      expect(onChange).not.toHaveBeenCalled();
    });

    it('removes selected chip when clicking ×', () => {
      const onChange = vi.fn();
      render(
        <LanguageQuickAdd
          selectedLanguages={['Go', 'Rust']}
          onChange={onChange}
          required
        />
      );

      const removeGo = screen.getByLabelText('Remove Go');
      fireEvent.click(removeGo);
      expect(onChange).toHaveBeenCalledWith(['Rust']);
    });
  });

  describe('6. CategorizedQuickAdd (Frameworks & Technologies)', () => {
    it('filters items by category tab', () => {
      render(
        <CategorizedQuickAdd
          label="Frameworks"
          selectedItems={[]}
          onChange={vi.fn()}
          categories={FRAMEWORK_CATEGORIES}
        />
      );

      // Click Backend tab
      const backendTab = screen.getByRole('button', { name: 'Backend' });
      fireEvent.click(backendTab);
      expect(screen.getByText('Spring Boot')).toBeDefined();
      expect(screen.getByText('FastAPI')).toBeDefined();
      expect(screen.queryByText('React Native')).toBeNull();
    });

    it('searches across all categories', () => {
      render(
        <CategorizedQuickAdd
          label="Frameworks"
          selectedItems={[]}
          onChange={vi.fn()}
          categories={FRAMEWORK_CATEGORIES}
        />
      );

      const searchInput = screen.getByPlaceholderText('Search or add custom...');
      fireEvent.change(searchInput, { target: { value: 'PyTorch' } });

      expect(screen.getByText('PyTorch')).toBeDefined();
      expect(screen.queryByText('Angular')).toBeNull();
    });
  });

  describe('7. Step 2 — About You Validation', () => {
    it('validates required fields and displays field errors when clicking continue with empty values', () => {
      const onContinue = vi.fn();
      render(
        <Step2AboutYou
          title=""
          onTitleChange={vi.fn()}
          experienceLevel=""
          onExperienceLevelChange={vi.fn()}
          bio=""
          onBioChange={vi.fn()}
          languages={[]}
          onLanguagesChange={vi.fn()}
          frameworks={[]}
          onFrameworksChange={vi.fn()}
          technologies={[]}
          onTechnologiesChange={vi.fn()}
          currentFocus=""
          onCurrentFocusChange={vi.fn()}
          onBack={vi.fn()}
          onContinue={onContinue}
        />
      );

      fireEvent.click(screen.getByText('Continue'));
      expect(onContinue).not.toHaveBeenCalled();
      expect(screen.getByText(/Professional title is required/i)).toBeDefined();
      expect(screen.getByText(/Please select your experience level/i)).toBeDefined();
      expect(screen.getByText(/Developer bio is required/i)).toBeDefined();
      expect(screen.getByText(/Please select or add at least one programming language/i)).toBeDefined();
      expect(screen.getByText(/Please select or add at least one framework/i)).toBeDefined();
      expect(screen.getByText(/Please select or enter your current development focus/i)).toBeDefined();
    });

    it('enforces minimum 20 characters for Developer Bio', () => {
      const onContinue = vi.fn();
      render(
        <Step2AboutYou
          title="Software Engineer"
          onTitleChange={vi.fn()}
          experienceLevel="Intermediate"
          onExperienceLevelChange={vi.fn()}
          bio="Too short bio" // only 13 chars
          onBioChange={vi.fn()}
          languages={['TypeScript']}
          onLanguagesChange={vi.fn()}
          frameworks={['React']}
          onFrameworksChange={vi.fn()}
          technologies={['Docker']}
          onTechnologiesChange={vi.fn()}
          currentFocus="Full-Stack Web Development"
          onCurrentFocusChange={vi.fn()}
          onBack={vi.fn()}
          onContinue={onContinue}
        />
      );

      fireEvent.click(screen.getByText('Continue'));
      expect(onContinue).not.toHaveBeenCalled();
      expect(screen.getByText(/Bio must be at least 20 characters/i)).toBeDefined();
    });

    it('proceeds when all required fields meet validation', () => {
      const onContinue = vi.fn();
      render(
        <Step2AboutYou
          title="Software Engineer"
          onTitleChange={vi.fn()}
          experienceLevel="Intermediate"
          onExperienceLevelChange={vi.fn()}
          bio="Full-stack engineer passionate about building cloud-native applications"
          onBioChange={vi.fn()}
          languages={['TypeScript', 'Python']}
          onLanguagesChange={vi.fn()}
          frameworks={['React', 'FastAPI']}
          onFrameworksChange={vi.fn()}
          technologies={['PostgreSQL']}
          onTechnologiesChange={vi.fn()}
          currentFocus="Full-Stack Web Development"
          onCurrentFocusChange={vi.fn()}
          onBack={vi.fn()}
          onContinue={onContinue}
        />
      );

      fireEvent.click(screen.getByText('Continue'));
      expect(onContinue).toHaveBeenCalledTimes(1);
    });
  });

  describe('8. Step 3 — Connect Developer Accounts & URL Validation', () => {
    it('allows completing profile with GitHub skipped and optional links left empty', () => {
      const onComplete = vi.fn();
      render(
        <Step3Links
          portfolioUrl=""
          onPortfolioUrlChange={vi.fn()}
          linkedinUrl=""
          onLinkedinUrlChange={vi.fn()}
          onBack={vi.fn()}
          onComplete={onComplete}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('Connect Your Developer Accounts')).toBeDefined();
      expect(screen.getByText('Skip for now')).toBeDefined();
      fireEvent.click(screen.getByText('Complete Profile'));
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('renders connected GitHub profile state when connected', () => {
      const onDisconnectGitHub = vi.fn();
      render(
        <Step3Links
          githubConnection={{
            connected: true,
            configured: true,
            status: 'CONNECTED',
            githubUserId: 123,
            username: 'octodev',
            displayName: 'Octo Dev',
            avatarUrl: 'https://avatars.githubusercontent.com/u/1',
            profileUrl: 'https://github.com/octodev',
            scope: 'read:user repo',
            connectedAt: '2026-12-01T00:00:00Z',
            publicReposCount: 4,
            privateReposCount: 2,
            totalReposCount: 6,
          }}
          onDisconnectGitHub={onDisconnectGitHub}
          portfolioUrl=""
          onPortfolioUrlChange={vi.fn()}
          linkedinUrl=""
          onLinkedinUrlChange={vi.fn()}
          onBack={vi.fn()}
          onComplete={vi.fn()}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('@octodev')).toBeDefined();
      expect(screen.getByText('Connected')).toBeDefined();
      fireEvent.click(screen.getByText('Disconnect'));
      expect(onDisconnectGitHub).toHaveBeenCalledTimes(1);
    });

    it('validates optional Portfolio URL format when non-empty', () => {
      const onComplete = vi.fn();
      render(
        <Step3Links
          portfolioUrl="invalid-url-without-domain"
          onPortfolioUrlChange={vi.fn()}
          linkedinUrl=""
          onLinkedinUrlChange={vi.fn()}
          onBack={vi.fn()}
          onComplete={onComplete}
          isSubmitting={false}
        />
      );

      fireEvent.click(screen.getByText('Complete Profile'));
      expect(onComplete).not.toHaveBeenCalled();
      expect(screen.getByText(/Please enter a valid Portfolio URL/i)).toBeDefined();
    });
  });

  describe('9. Complete Guided Onboarding Page Integration', () => {
    it('walks through all 3 steps and submits profile to backend', async () => {
      const mockUpdateProfile = vi.fn().mockResolvedValue({
        id: 'u-flow',
        displayName: 'Test Dev',
        professionalTitle: 'Full-Stack Developer',
      });
      const mockUploadAvatar = vi.fn().mockResolvedValue({});

      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { id: 'u-flow', displayName: 'Test Dev', email: 'dev@test.com' },
        updateProfile: mockUpdateProfile,
        uploadAvatar: mockUploadAvatar,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<div>Target Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );

      // Step 1: Click Continue
      expect(screen.getByText("Let's personalize your profile")).toBeDefined();
      fireEvent.click(screen.getByText('Continue'));

      // Step 2: Fill required fields
      await waitFor(() => {
        expect(screen.getByText('Tell us about yourself')).toBeDefined();
      });

      // Select Title chip
      fireEvent.click(screen.getByText('Full-Stack Developer'));

      // Select Experience Level card
      fireEvent.click(screen.getByText('Intermediate'));

      // Fill Bio
      const bioInput = screen.getByPlaceholderText(/Tell us about yourself/i);
      fireEvent.change(bioInput, {
        target: {
          value: 'Full-stack software developer focused on distributed systems and cloud tooling',
        },
      });

      // Select Programming Language
      fireEvent.click(screen.getByText('TypeScript'));

      // Select Framework
      fireEvent.click(screen.getByText('React'));

      // Select Current Focus
      fireEvent.click(screen.getByText('Full-Stack Web Development'));

      // Click Continue to Step 3
      fireEvent.click(screen.getByText('Continue'));

      // Step 3: Fill optional portfolio link (without https:// to verify normalization) and skip GitHub
      await waitFor(() => {
        expect(screen.getByText('Connect Your Developer Accounts')).toBeDefined();
      });

      const portfolioInput = screen.getByPlaceholderText('https://yourportfolio.dev');
      fireEvent.change(portfolioInput, { target: { value: 'testdev.portfolio.dev' } });

      fireEvent.click(screen.getByText('Complete Profile'));

      // Verify updateProfile call payload
      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith(
          expect.objectContaining({
            displayName: 'Test Dev',
            professionalTitle: 'Full-Stack Developer',
            experienceLevel: 'Intermediate',
            programmingLanguages: 'TypeScript',
            technologies: 'React',
            currentFocus: 'Full-Stack Web Development',
            portfolioUrl: 'https://testdev.portfolio.dev',
          })
        );
      });

      // Verify completion marker set
      expect(localStorage.getItem(`${ONBOARDING_COMPLETED_KEY_PREFIX}u-flow`)).toBe('true');
    });

    it('retains entered data when navigating backward from Step 2 to Step 1 and forward again', async () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { id: 'u-back', displayName: 'Nav Tester', email: 'nav@test.com' },
        updateProfile: vi.fn(),
        uploadAvatar: vi.fn(),
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Routes>
        </MemoryRouter>
      );

      // Step 1: Click Continue
      fireEvent.click(screen.getByText('Continue'));

      // Step 2: Fill Title and Bio
      await waitFor(() => {
        expect(screen.getByText('Tell us about yourself')).toBeDefined();
      });

      fireEvent.click(screen.getByText('Software Engineer'));

      // Click Back to Step 1
      fireEvent.click(screen.getByText('Back'));

      // Should be back on Step 1
      expect(screen.getByText("Let's personalize your profile")).toBeDefined();

      // Click Continue to Step 2 again
      fireEvent.click(screen.getByText('Continue'));

      // Title should still be Software Engineer
      await waitFor(() => {
        const titleInput = screen.getByDisplayValue('Software Engineer');
        expect(titleInput).toBeDefined();
      });
    });

    it('redirects already onboarded user from /onboarding to /dashboard', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: {
          id: 'u-done',
          displayName: 'Done Dev',
          email: 'done@test.com',
          professionalTitle: 'Senior Engineer',
          experienceLevel: 'Senior',
          bio: 'Experienced engineer with 10 years of software development background',
          programmingLanguages: 'Go, Python',
          currentFocus: 'Systems Programming',
        },
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route element={<OnboardingRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
            </Route>
            <Route path="/dashboard" element={<div>Target Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Target Dashboard')).toBeDefined();
      expect(screen.queryByText("Let's personalize your profile")).toBeNull();
    });

    it('redirects unauthenticated user from /onboarding to /login', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route element={<OnboardingRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
            </Route>
            <Route path="/login" element={<div>Sign In Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Sign In Page')).toBeDefined();
    });
  });
});
