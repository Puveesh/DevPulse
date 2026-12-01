import type { User } from '../../types';

export const ONBOARDING_DRAFT_KEY_PREFIX = 'devpulse_onboarding_draft_';
export const ONBOARDING_COMPLETED_KEY_PREFIX = 'devpulse_onboarding_completed_';

export interface OnboardingDraft {
  step: 1 | 2 | 3;
  photoDataUrl: string | null;
  photoFileName: string | null;
  professionalTitle: string;
  experienceLevel: string;
  bio: string;
  programmingLanguages: string[];
  frameworks: string[];
  technologies: string[];
  currentFocus: string;
  githubUrl: string;
  portfolioUrl: string;
  linkedinUrl: string;
}

export const INITIAL_ONBOARDING_DRAFT: OnboardingDraft = {
  step: 1,
  photoDataUrl: null,
  photoFileName: null,
  professionalTitle: '',
  experienceLevel: '',
  bio: '',
  programmingLanguages: [],
  frameworks: [],
  technologies: [],
  currentFocus: '',
  githubUrl: '',
  portfolioUrl: '',
  linkedinUrl: '',
};

/**
 * Checks whether the developer has already completed onboarding.
 * - Checks persistent backend profile attributes (title, experience level, bio, languages, focus).
 * - Also checks local storage completion marker for immediate client-side feedback.
 */
export function isOnboardingCompleted(user: User | null): boolean {
  if (!user) return false;

  if (typeof window !== 'undefined') {
    const localFlag = localStorage.getItem(`${ONBOARDING_COMPLETED_KEY_PREFIX}${user.id}`);
    if (localFlag === 'true') {
      return true;
    }
  }

  const hasTitle = Boolean(user.professionalTitle && user.professionalTitle.trim().length > 0);
  const hasExp = Boolean(user.experienceLevel && user.experienceLevel.trim().length > 0);
  const hasBio = Boolean(user.bio && user.bio.trim().length > 0);
  const hasLangs = Boolean(user.programmingLanguages && user.programmingLanguages.trim().length > 0);
  const hasFocus = Boolean(user.currentFocus && user.currentFocus.trim().length > 0);

  return hasTitle && hasExp && hasBio && hasLangs && hasFocus;
}

/**
 * Loads saved onboarding draft from localStorage.
 */
export function loadOnboardingDraft(userId: string): OnboardingDraft {
  if (typeof window === 'undefined') return { ...INITIAL_ONBOARDING_DRAFT };
  try {
    const raw = localStorage.getItem(`${ONBOARDING_DRAFT_KEY_PREFIX}${userId}`);
    if (!raw) return { ...INITIAL_ONBOARDING_DRAFT };
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_ONBOARDING_DRAFT,
      ...parsed,
      step: parsed.step === 2 || parsed.step === 3 ? parsed.step : 1,
      programmingLanguages: Array.isArray(parsed.programmingLanguages) ? parsed.programmingLanguages : [],
      frameworks: Array.isArray(parsed.frameworks) ? parsed.frameworks : [],
      technologies: Array.isArray(parsed.technologies) ? parsed.technologies : [],
    };
  } catch {
    return { ...INITIAL_ONBOARDING_DRAFT };
  }
}

/**
 * Persists current onboarding draft in localStorage.
 */
export function saveOnboardingDraft(userId: string, draft: OnboardingDraft): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${ONBOARDING_DRAFT_KEY_PREFIX}${userId}`, JSON.stringify(draft));
  } catch {
    // Non-fatal if localStorage quota exceeded
  }
}

/**
 * Clears onboarding draft and records completion flag.
 */
export function markOnboardingCompleted(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${ONBOARDING_DRAFT_KEY_PREFIX}${userId}`);
    localStorage.setItem(`${ONBOARDING_COMPLETED_KEY_PREFIX}${userId}`, 'true');
  } catch {
    // Non-fatal
  }
}
