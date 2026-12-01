import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';
import { isOnboardingCompleted } from '../../features/onboarding/onboardingUtils';

/**
 * Guard for /onboarding:
 * - Shows loading spinner while auth state is resolving.
 * - Redirects unauthenticated users to /login.
 * - Redirects already completed developers to /dashboard.
 * - Renders onboarding flow for developers needing to complete their profile.
 */
export function OnboardingRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#090a0f]">
        <LoadingSpinner message="Verifying profile status..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isOnboardingCompleted(user)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default OnboardingRoute;
