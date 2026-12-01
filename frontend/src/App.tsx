import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useSearchParams, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { WorkSessionProvider } from './contexts/WorkSessionContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { PublicRoute } from './components/common/PublicRoute';
import { OnboardingRoute } from './components/common/OnboardingRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { OnboardingPage } from './features/onboarding/OnboardingPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { ProjectDetailPage } from './features/projects/ProjectDetailPage';
import { WorkSessionsPage } from './features/worklog/WorkSessionsPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { GitHubPage } from './features/github/GitHubPage';
import { GitHubRepoDetailPage } from './features/github/GitHubRepoDetailPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { setAuthToken } from './lib/api';

/**
 * Handles seamless web redirection if an OAuth callback lands on /auth/callback.
 * Extracts token or errors and routes directly to the dashboard (or login/settings).
 */
function OAuthCallbackRedirect() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const error = searchParams.get('error');
  const message = searchParams.get('message');
  const action = searchParams.get('action');

  useEffect(() => {
    if (token) {
      setAuthToken(token);
    }
  }, [token]);

  if (error || message) {
    const target = action === 'REGISTER' ? '/register' : action === 'LINK' ? '/settings' : '/login';
    return <Navigate to={`${target}?${searchParams.toString()}`} replace />;
  }

  if (action === 'LINK') {
    return <Navigate to="/settings?linked=google" replace />;
  }

  const destination = token ? `/dashboard?token=${encodeURIComponent(token)}` : '/dashboard';
  return <Navigate to={destination} replace />;
}

/**
 * Dynamically updates browser tab title based on the active application route,
 * maintaining consistent DevPulse branding.
 */
function PageTitleManager() {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    let title = 'DevPulse — Developer Work Log & Analytics';

    if (path === '/dashboard') {
      title = 'Dashboard | DevPulse';
    } else if (path === '/projects') {
      title = 'Projects | DevPulse';
    } else if (path.startsWith('/projects/')) {
      title = 'Project Details | DevPulse';
    } else if (path === '/worklogs') {
      title = 'Work Sessions | DevPulse';
    } else if (path === '/analytics') {
      title = 'Analytics | DevPulse';
    } else if (path === '/github') {
      title = 'GitHub | DevPulse';
    } else if (path.startsWith('/github/')) {
      title = 'GitHub Repository | DevPulse';
    } else if (path === '/settings') {
      title = 'Settings | DevPulse';
    } else if (path === '/onboarding') {
      title = 'Developer Profile Onboarding | DevPulse';
    } else if (path === '/login') {
      title = 'Sign In | DevPulse';
    } else if (path === '/register') {
      title = 'Create Account | DevPulse';
    } else if (path.includes('/callback')) {
      title = 'Authenticating... | DevPulse';
    }

    document.title = title;
  }, [location.pathname]);

  return null;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <PageTitleManager />
          <WorkSessionProvider>
            <Routes>
              {/* Public Auth Routes */}
              <Route element={<PublicRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
              <Route path="/auth/callback" element={<OAuthCallbackRedirect />} />
              <Route path="/oauth/callback" element={<OAuthCallbackRedirect />} />

              {/* Onboarding Flow Route */}
              <Route element={<OnboardingRoute />}>
                <Route path="/onboarding" element={<OnboardingPage />} />
              </Route>

              {/* Protected Application Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:id" element={<ProjectDetailPage />} />
                  <Route path="/worklogs" element={<WorkSessionsPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/github" element={<GitHubPage />} />
                  <Route path="/github/:repositoryId" element={<GitHubRepoDetailPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              {/* 404 Route */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </WorkSessionProvider>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
