import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User, ApiResponse, AuthResponseData, UpdateProfilePayload, UpdatePreferencesPayload, GoogleLinkStatus } from '../types';
import apiClient, { setAuthToken, getAuthToken, extractErrorMessage } from '../lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: { email: string; password: string }) => Promise<void>;
  register: (data: { email: string; password: string; displayName: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<User>;
  updatePreferences: (payload: UpdatePreferencesPayload) => Promise<User>;
  uploadAvatar: (dataUrlOrFile: string | File) => Promise<User>;
  removeAvatar: () => Promise<User>;
  deleteAccount: (payload: { confirmation: string }) => Promise<void>;
  getGoogleLinkStatus: () => Promise<GoogleLinkStatus>;
  unlinkGoogle: () => Promise<void>;
  changePassword: (payload: { currentPassword: string; newPassword: string; confirmPassword: string }) => Promise<void>;
  setPassword: (payload: { newPassword: string; confirmPassword: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Extract OAuth direct redirect token from URL before initial profile fetch
  if (typeof window !== 'undefined') {
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    if (urlToken) {
      setAuthToken(urlToken);
      urlParams.delete('token');
      const newSearch = urlParams.toString() ? `?${urlParams.toString()}` : '';
      window.history.replaceState({}, document.title, window.location.pathname + newSearch);
    }
  }

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(getAuthToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await apiClient.get<ApiResponse<User>>('/auth/me');
      if (res.data?.success && res.data.data) {
        setUser(res.data.data);
        setToken(getAuthToken());
      } else {
        setUser(null);
        setAuthToken(null);
        setToken(null);
      }
    } catch {
      setUser(null);
      setAuthToken(null);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      setAuthToken(null);
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'devpulse_token') {
        if (!e.newValue) {
          setUser(null);
          setToken(null);
        } else if (e.newValue !== token) {
          setToken(e.newValue);
          refreshProfile();
        }
      }
    };

    window.addEventListener('devpulse:auth-unauthorized', handleUnauthorized);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('devpulse:auth-unauthorized', handleUnauthorized);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [token, refreshProfile]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      apiClient.post('/auth/heartbeat').catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, [user]);

  const login = async (credentials: { email: string; password: string }) => {
    try {
      const res = await apiClient.post<ApiResponse<AuthResponseData>>('/auth/login', credentials);
      const data = res.data.data;
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
        setToken(data.accessToken);
      }
      setUser(data.user);
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const register = async (payload: { email: string; password: string; displayName: string }) => {
    try {
      const res = await apiClient.post<ApiResponse<AuthResponseData>>('/auth/register', payload);
      const data = res.data.data;
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
        setToken(data.accessToken);
      }
      setUser(data.user);
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Continue client cleanup even if network request fails
    } finally {
      setAuthToken(null);
      setToken(null);
      setUser(null);
    }
  };

  const updateProfile = async (payload: UpdateProfilePayload): Promise<User> => {
    try {
      const res = await apiClient.put<ApiResponse<User>>('/users/profile', payload);
      if (res.data?.success && res.data.data) {
        setUser(res.data.data);
        return res.data.data;
      }
      throw new Error(res.data?.message || 'Failed to update profile');
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const updatePreferences = async (payload: UpdatePreferencesPayload): Promise<User> => {
    try {
      const res = await apiClient.put<ApiResponse<User>>('/users/preferences', payload);
      if (res.data?.success && res.data.data) {
        setUser(res.data.data);
        return res.data.data;
      }
      throw new Error(res.data?.message || 'Failed to update preferences');
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const uploadAvatar = async (dataUrlOrFile: string | File): Promise<User> => {
    try {
      let res;
      if (typeof dataUrlOrFile === 'string') {
        res = await apiClient.post<ApiResponse<User>>('/users/profile/avatar', {
          avatarDataUrl: dataUrlOrFile,
        });
      } else {
        const formData = new FormData();
        formData.append('file', dataUrlOrFile);
        res = await apiClient.post<ApiResponse<User>>('/users/profile/avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      if (res.data?.success && res.data.data) {
        setUser(res.data.data);
        return res.data.data;
      }
      throw new Error(res.data?.message || 'Failed to upload avatar');
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const removeAvatar = async (): Promise<User> => {
    try {
      const res = await apiClient.delete<ApiResponse<User>>('/users/profile/avatar');
      if (res.data?.success && res.data.data) {
        setUser(res.data.data);
        return res.data.data;
      }
      throw new Error(res.data?.message || 'Failed to remove avatar');
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const deleteAccount = async (payload: { confirmation: string }) => {
    const confirmationValue = payload.confirmation.trim().toUpperCase();
    try {
      await apiClient.delete('/users/account', {
        data: {
          confirmation: confirmationValue,
        },
        params: { confirmation: confirmationValue },
        headers: { 'X-Confirmation': confirmationValue },
      });

      // ONLY clear credentials and user state after verified server deletion
      setAuthToken(null);
      setToken(null);
      setUser(null);
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const getGoogleLinkStatus = async (): Promise<GoogleLinkStatus> => {
    try {
      const res = await apiClient.get<ApiResponse<GoogleLinkStatus>>('/account/google/link/status');
      if (res.data?.success && res.data.data) {
        return res.data.data;
      }
      throw new Error(res.data?.message || 'Failed to retrieve Google link status');
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const unlinkGoogle = async (): Promise<void> => {
    try {
      const res = await apiClient.delete<ApiResponse<void>>('/account/google/link');
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to unlink Google account');
      }
      await refreshProfile();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const changePassword = async (payload: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<void> => {
    try {
      const res = await apiClient.put<ApiResponse<void>>('/account/change-password', payload);
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to change password');
      }
      await refreshProfile();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const setPassword = async (payload: { newPassword: string; confirmPassword: string }): Promise<void> => {
    try {
      const res = await apiClient.post<ApiResponse<void>>('/account/set-password', payload);
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to set password');
      }
      await refreshProfile();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  const value = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshProfile,
    updateProfile,
    updatePreferences,
    uploadAvatar,
    removeAvatar,
    deleteAccount,
    getGoogleLinkStatus,
    unlinkGoogle,
    changePassword,
    setPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
