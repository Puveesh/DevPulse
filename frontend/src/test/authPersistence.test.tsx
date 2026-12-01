import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import {
  setAuthToken,
  getAuthToken,
  getStoredToken,
  TOKEN_STORAGE_KEY,
  apiClient,
} from '../lib/api';
import { PublicRoute } from '../components/common/PublicRoute';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import * as AuthContextModule from '../contexts/AuthContext';

describe('Auth Persistence & Route Protection Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setAuthToken(null);
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setAuthToken(null);
    vi.restoreAllMocks();
  });

  describe('Token Storage & Session Restoration', () => {
    it('saves token to both localStorage and sessionStorage on setAuthToken', () => {
      setAuthToken('test-token-abc');

      expect(getAuthToken()).toBe('test-token-abc');
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('test-token-abc');
      expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('test-token-abc');
    });

    it('clears token from both localStorage and sessionStorage on setAuthToken(null)', () => {
      setAuthToken('test-token-abc');
      expect(getAuthToken()).toBe('test-token-abc');

      setAuthToken(null);
      expect(getAuthToken()).toBeNull();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
      expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    });

    it('restores token from localStorage when browser is reopened (sessionStorage empty)', () => {
      // Simulate existing session in localStorage
      localStorage.setItem(TOKEN_STORAGE_KEY, 'persistent-user-token');
      // sessionStorage is empty (new browser window / reopened tab)
      sessionStorage.clear();

      // Clear memory token to force read from storage
      setAuthToken(null);
      // Re-populate localStorage to simulate browser reopen
      localStorage.setItem(TOKEN_STORAGE_KEY, 'persistent-user-token');

      const restored = getStoredToken();
      expect(restored).toBe('persistent-user-token');

      // getAuthToken should restore from storage
      expect(getAuthToken()).toBe('persistent-user-token');
    });

    it('attaches Authorization Bearer header to apiClient requests', async () => {
      setAuthToken('header-test-token');

      const config = await apiClient.interceptors.request.handlers[0].fulfilled({
        headers: {},
      } as any);

      expect(config.headers.Authorization).toBe('Bearer header-test-token');
    });

    it('clears token and dispatches event when non-login API returns 401 Unauthorized', async () => {
      setAuthToken('active-token-to-expire');
      const eventSpy = vi.fn();
      window.addEventListener('devpulse:auth-unauthorized', eventSpy);

      const unauthorizedError = {
        response: { status: 401 },
        config: { url: '/projects' },
      };

      const errorHandler = apiClient.interceptors.response.handlers[0].rejected;
      await expect(errorHandler(unauthorizedError)).rejects.toEqual(unauthorizedError);

      expect(getAuthToken()).toBeNull();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
      expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
      expect(eventSpy).toHaveBeenCalled();

      window.removeEventListener('devpulse:auth-unauthorized', eventSpy);
    });

    it('does NOT clear token when login endpoint returns 401 for wrong credentials', async () => {
      setAuthToken('some-token');

      const unauthorizedError = {
        response: { status: 401 },
        config: { url: '/auth/login' },
      };

      const errorHandler = apiClient.interceptors.response.handlers[0].rejected;
      await expect(errorHandler(unauthorizedError)).rejects.toEqual(unauthorizedError);

      // Token should remain untouched because this was just a failed login attempt
      expect(getAuthToken()).toBe('some-token');
    });
  });

  describe('PublicRoute Guards', () => {
    it('shows loading spinner when auth state is loading', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: null,
        token: null,
        isLoading: true,
        isAuthenticated: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<div>Login Page Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Verifying authentication...')).toBeDefined();
      expect(screen.queryByText('Login Page Content')).toBeNull();
    });

    it('redirects authenticated user away from public login route to /dashboard', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: {
          id: 'u1',
          email: 'user@example.com',
          displayName: 'User',
          professionalTitle: 'Full-Stack Developer',
          experienceLevel: 'Intermediate',
          bio: 'Building modern web applications and developer tools with TypeScript',
          programmingLanguages: 'TypeScript, JavaScript',
          currentFocus: 'Full-Stack Web Development',
        } as any,
        token: 'valid-token',
        isLoading: false,
        isAuthenticated: true,
      } as any);

      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<div>Login Page Content</div>} />
            </Route>
            <Route path="/dashboard" element={<div>Dashboard Page Content</div>} />
            <Route path="/onboarding" element={<div>Onboarding Page Content</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.queryByText('Login Page Content')).toBeNull();
      expect(screen.getByText('Dashboard Page Content')).toBeDefined();
    });

    it('redirects authenticated user with incomplete profile from public route to /onboarding', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { id: 'u1', email: 'new@example.com', displayName: 'New User' } as any,
        token: 'valid-token',
        isLoading: false,
        isAuthenticated: true,
      } as any);

      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<div>Login Page Content</div>} />
            </Route>
            <Route path="/dashboard" element={<div>Dashboard Page Content</div>} />
            <Route path="/onboarding" element={<div>Onboarding Page Content</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.queryByText('Login Page Content')).toBeNull();
      expect(screen.getByText('Onboarding Page Content')).toBeDefined();
    });

    it('allows unauthenticated user to access public route', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: null,
        token: null,
        isLoading: false,
        isAuthenticated: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<div>Login Page Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page Content')).toBeDefined();
    });
  });

  describe('ProtectedRoute Guards', () => {
    it('shows loading spinner when auth state is loading', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: null,
        token: null,
        isLoading: true,
        isAuthenticated: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Protected Dashboard Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Verifying authentication...')).toBeDefined();
      expect(screen.queryByText('Protected Dashboard Content')).toBeNull();
    });

    it('redirects unauthenticated user to /login', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: null,
        token: null,
        isLoading: false,
        isAuthenticated: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Protected Dashboard Content</div>} />
            </Route>
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.queryByText('Protected Dashboard Content')).toBeNull();
      expect(screen.getByText('Login Page')).toBeDefined();
    });

    it('allows authenticated user with complete profile to view protected route', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: {
          id: 'u1',
          email: 'user@example.com',
          displayName: 'User',
          professionalTitle: 'Full-Stack Developer',
          experienceLevel: 'Intermediate',
          bio: 'Building modern web applications and developer tools with TypeScript',
          programmingLanguages: 'TypeScript, JavaScript',
          currentFocus: 'Full-Stack Web Development',
        } as any,
        token: 'valid-token',
        isLoading: false,
        isAuthenticated: true,
      } as any);

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Protected Dashboard Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Protected Dashboard Content')).toBeDefined();
    });

    it('redirects incomplete user from protected route to /onboarding', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { id: 'u1', email: 'new@example.com', displayName: 'New User' } as any,
        token: 'valid-token',
        isLoading: false,
        isAuthenticated: true,
      } as any);

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Protected Dashboard Content</div>} />
            </Route>
            <Route path="/onboarding" element={<div>Onboarding Page Content</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.queryByText('Protected Dashboard Content')).toBeNull();
      expect(screen.getByText('Onboarding Page Content')).toBeDefined();
    });
  });
});
