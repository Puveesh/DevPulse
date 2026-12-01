import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';
import { isOnboardingCompleted } from '../../features/onboarding/onboardingUtils';

export function ProtectedRoute({ requireOnboarding = true }: { requireOnboarding?: boolean }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#090a0f]">
        <LoadingSpinner message="Verifying authentication..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireOnboarding && !isOnboardingCompleted(user)) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
