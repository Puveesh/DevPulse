import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { DevPulseLogo } from '../../components/common/DevPulseLogo';
import { StepProgressHeader } from './components/StepProgressHeader';
import { Step1Photo } from './components/Step1Photo';
import { Step2AboutYou } from './components/Step2AboutYou';
import { Step3Links } from './components/Step3Links';
import {
  type OnboardingDraft,
  INITIAL_ONBOARDING_DRAFT,
  loadOnboardingDraft,
  saveOnboardingDraft,
  markOnboardingCompleted,
  isOnboardingCompleted,
} from './onboardingUtils';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { normalizeOptionalUrl } from '../../lib/url';
import apiClient, { extractErrorMessage } from '../../lib/api';
import { initiateGitHubConnect } from '../../hooks/useGitHub';
import type { ApiResponse, GitHubConnectionStatus } from '../../types';

export function OnboardingPage() {
  const { user, updateProfile, uploadAvatar } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL_ONBOARDING_DRAFT);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [githubBanner, setGithubBanner] = useState<string | null>(null);
  const [githubConnection, setGithubConnection] = useState<GitHubConnectionStatus | null>(null);
  const [isGitHubLoading, setIsGitHubLoading] = useState<boolean>(false);
  const [isConnectingGitHub, setIsConnectingGitHub] = useState<boolean>(false);
  const [isDisconnectingGitHub, setIsDisconnectingGitHub] = useState<boolean>(false);

  const loadGitHubConnection = useCallback(async () => {
    setIsGitHubLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<GitHubConnectionStatus>>('/github/connection');
      if (res.data?.success && res.data.data) {
        setGithubConnection(res.data.data);
      }
    } catch {
      // Non-fatal during onboarding
    } finally {
      setIsGitHubLoading(false);
    }
  }, []);

  // Initialize draft from localStorage when user is loaded
  useEffect(() => {
    if (user?.id) {
      // If user has already completed onboarding, redirect straight to dashboard
      if (isOnboardingCompleted(user)) {
        navigate('/dashboard', { replace: true });
        return;
      }

      const saved = loadOnboardingDraft(user.id);
      const ghStatus = searchParams.get('github');
      const ghError = searchParams.get('github_error');
      const ghMessage = searchParams.get('github_message');

      if (ghStatus === 'connected') {
        saved.step = 3;
        saveOnboardingDraft(user.id, saved);
        setGithubBanner('GitHub account connected! Complete your profile to start linking repositories.');
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (ghError || ghMessage) {
        saved.step = 3;
        saveOnboardingDraft(user.id, saved);
        setSubmitError(ghMessage || `GitHub connection failed (${ghError}). You can try again or skip for now.`);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      setDraft(saved);
      setIsInitialized(true);
      loadGitHubConnection();
    }
  }, [user, navigate, searchParams, loadGitHubConnection]);

  // Persist draft to localStorage on changes once initialized
  const updateDraft = useCallback(
    (updater: (prev: OnboardingDraft) => OnboardingDraft) => {
      setDraft((prev) => {
        const next = updater(prev);
        if (user?.id) {
          saveOnboardingDraft(user.id, next);
        }
        return next;
      });
    },
    [user?.id]
  );

  // Step 1: Photo change
  const handlePhotoChange = (dataUrl: string | null, fileName: string | null) => {
    updateDraft((prev) => ({
      ...prev,
      photoDataUrl: dataUrl,
      photoFileName: fileName,
    }));
  };

  // Step navigation
  const goToStep = (step: 1 | 2 | 3) => {
    updateDraft((prev) => ({ ...prev, step }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Final completion handler
  const handleCompleteOnboarding = async () => {
    if (!user) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // 1. Upload photo if present and newly provided
      if (draft.photoDataUrl && draft.photoDataUrl.startsWith('data:')) {
        try {
          await uploadAvatar(draft.photoDataUrl);
        } catch (avatarErr) {
          console.warn('Avatar upload warning during onboarding:', avatarErr);
          // Non-fatal: continue saving profile even if image upload warning occurs
        }
      }

      // 2. Combine frameworks and technologies into technologies field
      const combinedTechs = Array.from(
        new Set([...draft.frameworks, ...draft.technologies])
      );

      // 3. Save profile to backend
      const normalizedGithub =
        githubConnection?.connected && githubConnection.profileUrl
          ? normalizeOptionalUrl(githubConnection.profileUrl)
          : normalizeOptionalUrl(draft.githubUrl);
      const normalizedPortfolio =
        normalizeOptionalUrl(draft.portfolioUrl) || normalizeOptionalUrl(draft.linkedinUrl);

      await updateProfile({
        displayName: user.displayName || 'Developer',
        bio: draft.bio.trim(),
        professionalTitle: draft.professionalTitle.trim(),
        experienceLevel: draft.experienceLevel.trim(),
        programmingLanguages: draft.programmingLanguages.join(', '),
        technologies: combinedTechs.join(', '),
        githubUrl: normalizedGithub,
        portfolioUrl: normalizedPortfolio,
        currentFocus: draft.currentFocus.trim(),
      });

      // 4. Mark completed and clear draft
      markOnboardingCompleted(user.id);

      // 5. Navigate to Dashboard
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Failed to save profile. Please try again.');
      }
      setIsSubmitting(false);
    }
  };

  const handleConnectGitHub = async (includePrivate: boolean) => {
    setSubmitError(null);
    setIsConnectingGitHub(true);
    if (user?.id) {
      saveOnboardingDraft(user.id, { ...draft, step: 3 });
    }
    await initiateGitHubConnect({
      returnTo: '/onboarding',
      includePrivate,
      onError: (message) => {
        setSubmitError(message);
        setIsConnectingGitHub(false);
      },
    });
  };

  const handleDisconnectGitHub = async () => {
    setIsDisconnectingGitHub(true);
    setSubmitError(null);
    setGithubBanner(null);
    try {
      await apiClient.delete('/github/connection');
      setGithubConnection((prev) =>
        prev ? { ...prev, connected: false, status: 'DISCONNECTED', username: null } : null
      );
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsDisconnectingGitHub(false);
    }
  };

  if (!isInitialized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090a0f] text-zinc-100">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090a0f] text-zinc-100 px-4 py-8 md:py-12 flex flex-col justify-between">
      <div className="w-full max-w-4xl mx-auto space-y-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center justify-center">
          <DevPulseLogo
            size="lg"
            variant="badge"
            showText
            subtitle="Developer Worklog & Analytics Platform"
            centered
          />
        </div>

        {/* Multi-Step Progress Indicator */}
        <StepProgressHeader currentStep={draft.step} />

        {/* Global Submission Error / GitHub Success Alerts */}
        {githubBanner && (
          <div className="max-w-xl mx-auto flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{githubBanner}</span>
          </div>
        )}
        {submitError && (
          <div className="max-w-xl mx-auto flex items-center gap-2 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Step Content */}
        <main className="transition-all duration-200">
          {draft.step === 1 && (
            <Step1Photo
              displayName={user.displayName}
              photoDataUrl={draft.photoDataUrl || user.profileImage || null}
              onPhotoChange={handlePhotoChange}
              onContinue={() => goToStep(2)}
            />
          )}

          {draft.step === 2 && (
            <Step2AboutYou
              title={draft.professionalTitle}
              onTitleChange={(val) => updateDraft((p) => ({ ...p, professionalTitle: val }))}
              experienceLevel={draft.experienceLevel}
              onExperienceLevelChange={(val) => updateDraft((p) => ({ ...p, experienceLevel: val }))}
              bio={draft.bio}
              onBioChange={(val) => updateDraft((p) => ({ ...p, bio: val }))}
              languages={draft.programmingLanguages}
              onLanguagesChange={(langs) => updateDraft((p) => ({ ...p, programmingLanguages: langs }))}
              frameworks={draft.frameworks}
              onFrameworksChange={(fws) => updateDraft((p) => ({ ...p, frameworks: fws }))}
              technologies={draft.technologies}
              onTechnologiesChange={(techs) => updateDraft((p) => ({ ...p, technologies: techs }))}
              currentFocus={draft.currentFocus}
              onCurrentFocusChange={(focus) => updateDraft((p) => ({ ...p, currentFocus: focus }))}
              onBack={() => goToStep(1)}
              onContinue={() => goToStep(3)}
            />
          )}

          {draft.step === 3 && (
            <Step3Links
              githubConnection={githubConnection}
              isGitHubLoading={isGitHubLoading}
              isConnectingGitHub={isConnectingGitHub}
              isDisconnectingGitHub={isDisconnectingGitHub}
              onConnectGitHub={handleConnectGitHub}
              onDisconnectGitHub={handleDisconnectGitHub}
              portfolioUrl={draft.portfolioUrl}
              onPortfolioUrlChange={(val) => updateDraft((p) => ({ ...p, portfolioUrl: val }))}
              linkedinUrl={draft.linkedinUrl}
              onLinkedinUrlChange={(val) => updateDraft((p) => ({ ...p, linkedinUrl: val }))}
              onBack={() => goToStep(2)}
              onComplete={handleCompleteOnboarding}
              isSubmitting={isSubmitting}
            />
          )}
        </main>
      </div>

      {/* Footer copyright */}
      <footer className="mt-7 text-center text-xs text-zinc-400">
        DevPulse © {new Date().getFullYear()} — Developer Work Log & Analytics
      </footer>
    </div>
  );
}

export default OnboardingPage;
