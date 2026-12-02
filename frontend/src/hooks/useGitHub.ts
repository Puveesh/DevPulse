import axios from 'axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient, { extractErrorMessage } from '../lib/api';
import type {
  ApiResponse,
  GitHubBranch,
  GitHubCommitsResponse,
  GitHubConnectResponse,
  GitHubConnectionStatus,
  GitHubContents,
  GitHubFileContent,
  GitHubPullRequestsResponse,
  GitHubRepoDetails,
  GitHubRepositoriesPage,
} from '../types';

export interface GitHubRepoFilters {
  search?: string;
  visibility?: 'all' | 'public' | 'private';
  language?: string;
  sort?: 'updated' | 'name' | 'stars';
  page?: number;
  size?: number;
  refresh?: boolean;
}

export function isGitHubRevokedError(error: unknown): boolean {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 424) return true;
    const msg = error.response?.data?.message || '';
    return typeof msg === 'string' && msg.toLowerCase().includes('revoked');
  }
  if (error instanceof Error) {
    return error.message.toLowerCase().includes('revoked');
  }
  return false;
}

export async function initiateGitHubConnect(options?: {
  returnTo?: string;
  includePrivate?: boolean;
  onError?: (message: string) => void;
}): Promise<void> {
  try {
    const params = new URLSearchParams();
    if (options?.returnTo) params.set('returnTo', options.returnTo);
    params.set('includePrivate', String(options?.includePrivate ?? true));

    const res = await apiClient.get<ApiResponse<GitHubConnectResponse>>(
      `/github/connect?${params.toString()}`
    );
    if (!res.data?.success || !res.data.data?.authorizationUrl) {
      throw new Error(res.data?.message || 'Failed to initiate GitHub authorization.');
    }
    window.location.href = res.data.data.authorizationUrl;
  } catch (err) {
    const message = extractErrorMessage(err);
    if (options?.onError) {
      options.onError(message);
    } else {
      throw new Error(message);
    }
  }
}

export function useGitHubConnection() {
  return useQuery({
    queryKey: ['github', 'connection'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<GitHubConnectionStatus>>('/github/connection');
      return res.data.data;
    },
    staleTime: 1000 * 60,
  });
}

export function useDisconnectGitHub() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await apiClient.delete('/github/connection');
      } catch (err) {
        throw new Error(extractErrorMessage(err));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['github'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useGitHubRepositories(
  filters: GitHubRepoFilters = {},
  enabled = true
) {
  return useQuery({
    queryKey: ['github', 'repositories', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.visibility) params.set('visibility', filters.visibility);
      if (filters.language) params.set('language', filters.language);
      if (filters.sort) params.set('sort', filters.sort);
      if (filters.page !== undefined) params.set('page', String(filters.page));
      if (filters.size !== undefined) params.set('size', String(filters.size));
      if (filters.refresh) params.set('refresh', 'true');

      const res = await apiClient.get<ApiResponse<GitHubRepositoriesPage>>(
        `/github/repositories?${params.toString()}`
      );
      return res.data.data;
    },
    enabled,
    staleTime: 1000 * 60,
  });
}

export function useGitHubRepoDetails(
  repositoryId: number | string | null | undefined,
  branch?: string,
  enabled = true
) {
  return useQuery({
    queryKey: ['github', 'repository', repositoryId, branch || 'default'],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (branch) params.set('branch', branch);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiClient.get<ApiResponse<GitHubRepoDetails>>(
        `/github/repositories/${repositoryId}${query}`
      );
      return res.data.data;
    },
    enabled: enabled && Boolean(repositoryId),
    retry: false,
  });
}

export function useGitHubBranches(
  repositoryId: number | string | null | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: ['github', 'branches', repositoryId],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<GitHubBranch[]>>(
        `/github/repositories/${repositoryId}/branches`
      );
      return res.data.data;
    },
    enabled: enabled && Boolean(repositoryId),
    retry: false,
  });
}

export function useGitHubContents(
  repositoryId: number | string | null | undefined,
  path: string,
  branch?: string,
  enabled = true
) {
  return useQuery({
    queryKey: ['github', 'contents', repositoryId, path, branch || 'default'],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('path', path);
      if (branch) params.set('branch', branch);
      const res = await apiClient.get<ApiResponse<GitHubContents>>(
        `/github/repositories/${repositoryId}/contents?${params.toString()}`
      );
      return res.data.data;
    },
    enabled: enabled && Boolean(repositoryId),
    retry: false,
  });
}

export function useGitHubFile(
  repositoryId: number | string | null | undefined,
  path: string | null,
  branch?: string
) {
  return useQuery({
    queryKey: ['github', 'file', repositoryId, path, branch || 'default'],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('path', path || '');
      if (branch) params.set('branch', branch);
      const res = await apiClient.get<ApiResponse<GitHubFileContent>>(
        `/github/repositories/${repositoryId}/file?${params.toString()}`
      );
      return res.data.data;
    },
    enabled: Boolean(repositoryId) && Boolean(path),
    retry: false,
  });
}

export function useGitHubCommits(
  repositoryId: number | string | null | undefined,
  branch?: string,
  page = 1,
  perPage = 20,
  enabled = true
) {
  return useQuery({
    queryKey: ['github', 'commits', repositoryId, branch || 'default', page, perPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (branch) params.set('branch', branch);
      params.set('page', String(page));
      params.set('perPage', String(perPage));
      const res = await apiClient.get<ApiResponse<GitHubCommitsResponse>>(
        `/github/repositories/${repositoryId}/commits?${params.toString()}`
      );
      return res.data.data;
    },
    enabled: enabled && Boolean(repositoryId),
    retry: false,
  });
}

export function useGitHubPullRequests(
  repositoryId: number | string | null | undefined,
  state: 'all' | 'open' | 'closed' = 'all',
  page = 1,
  perPage = 20,
  enabled = true
) {
  return useQuery({
    queryKey: ['github', 'pulls', repositoryId, state, page, perPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('state', state);
      params.set('page', String(page));
      params.set('perPage', String(perPage));
      const res = await apiClient.get<ApiResponse<GitHubPullRequestsResponse>>(
        `/github/repositories/${repositoryId}/pulls?${params.toString()}`
      );
      return res.data.data;
    },
    enabled: enabled && Boolean(repositoryId),
    retry: false,
  });
}
