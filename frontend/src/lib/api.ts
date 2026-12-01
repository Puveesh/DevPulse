import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '../types';

/**
 * Normalizes backend API base URL ensuring /api/v1 suffix is present.
 */
export const normalizeApiUrl = (rawUrl?: string): string => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return '/api/v1';
  }

  const clean = trimmed.replace(/\/+$/, '');
  if (clean.endsWith('/api/v1')) return clean;
  if (clean.endsWith('/api')) return `${clean}/v1`;
  return `${clean}/api/v1`;
};

// Centralized API base URL configuration from environment or standard web fallback
export const API_BASE_URL = normalizeApiUrl(
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL
);

export const getApiBaseUrl = (): string => API_BASE_URL;

export const TOKEN_STORAGE_KEY = 'devpulse_token';

/**
 * Safely reads the JWT authentication token from browser storage.
 * Checks localStorage first (enables cross-session restoration when reopening browser),
 * and falls back to sessionStorage.
 */
export const getStoredToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

// Token storage in memory with persistence to localStorage and sessionStorage
let memoryToken: string | null = getStoredToken();

export const setAuthToken = (token: string | null) => {
  memoryToken = token;
  if (typeof window !== 'undefined') {
    try {
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments or private browsing
    }
  }
};

export const getAuthToken = (): string | null => {
  if (memoryToken) return memoryToken;
  const stored = getStoredToken();
  if (stored) {
    memoryToken = stored;
  }
  return memoryToken;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');
      if (!isAuthEndpoint) {
        setAuthToken(null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('devpulse:auth-unauthorized'));
        }
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorResponse | undefined;
    if (data?.validationErrors && data.validationErrors.length > 0) {
      return data.validationErrors.map((v) => `${v.field}: ${v.message}`).join(', ');
    }
    if (data?.message) {
      return data.message;
    }
    if (error.response?.status === 502) {
      return 'Server is unreachable (502 Bad Gateway). The backend service is not running or unreachable.';
    }
    if (error.response?.status === 503) {
      return 'Service temporarily unavailable (503). The server is undergoing maintenance or starting up.';
    }
    if (error.response?.status === 504) {
      return 'Gateway timeout (504). The backend server took too long to respond.';
    }
    if (error.code === 'ECONNABORTED') {
      return 'Connection timed out. Please check your network and server address.';
    }
    if (error.code === 'ERR_NETWORK' || !error.response) {
      return 'Cannot reach the server. Please verify your network connection.';
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred';
}

export default apiClient;
