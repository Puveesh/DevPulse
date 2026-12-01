import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';
import { isOnboardingCompleted } from '../../features/onboarding/onboardingUtils';

/**
 * PublicRoute guard for authentication-entry routes (/login, /register).
 * - Shows loading spinner while session validation is in-flight.
 * - If user is already authenticated:
 *     - If onboarding is completed -> redirects to /dashboard.
 *     - If onboarding is incomplete -> redirects to /onboarding.
 * - Otherwise renders nested child route (e.g., login or register page).
 */
export function PublicRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#090a0f]">
        <LoadingSpinner message="Verifying authentication..." />
      </div>
    );
  }

  if (isAuthenticated) {
    if (!isOnboardingCompleted(user)) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default PublicRoute;
