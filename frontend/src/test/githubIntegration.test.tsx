import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GitHubPage } from '../features/github/GitHubPage';
import { GitHubRepoExplorer } from '../features/github/GitHubRepoExplorer';
import { GitHubCommitPrTracker } from '../features/github/GitHubCommitPrTracker';
import { ProjectModal } from '../features/projects/ProjectModal';
import { ProjectGitHubTab } from '../features/projects/ProjectGitHubTab';
import { ProjectDetailPage } from '../features/projects/ProjectDetailPage';
import { ConnectedAccountsCard } from '../features/settings/ConnectedAccountsCard';
import { WorkSessionProvider } from '../contexts/WorkSessionContext';
import * as AuthContextModule from '../contexts/AuthContext';
import apiClient from '../lib/api';

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('GitHub Integration Frontend Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders GitHubPage disconnected state and allows initiating connection', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          connected: false,
          configured: true,
          status: 'DISCONNECTED',
          githubUserId: null,
          username: null,
          displayName: null,
          avatarUrl: null,
          profileUrl: null,
          scope: null,
          connectedAt: null,
          publicReposCount: 0,
          privateReposCount: 0,
          totalReposCount: 0,
        },
      },
    } as any);

    renderWithProviders(<GitHubPage />);

    await waitFor(() => {
      expect(screen.getByText('Connect Your GitHub Account')).toBeDefined();
    });
    expect(screen.getByText('Connect GitHub Account')).toBeDefined();
  });

  it('renders GitHubPage connected state with profile stats and repositories', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/github/connection') {
        return {
          data: {
            success: true,
            data: {
              connected: true,
              configured: true,
              status: 'CONNECTED',
              githubUserId: 42,
              username: 'octodev',
              displayName: 'Octo Dev',
              avatarUrl: 'https://avatars.githubusercontent.com/u/42',
              profileUrl: 'https://github.com/octodev',
              scope: 'read:user repo',
              connectedAt: '2026-12-01T00:00:00Z',
              publicReposCount: 1,
              privateReposCount: 1,
              totalReposCount: 2,
            },
          },
        } as any;
      }
      if (url.startsWith('/github/repositories?')) {
        return {
          data: {
            success: true,
            data: {
              repositories: [
                {
                  id: 101,
                  nodeId: 'n1',
                  name: 'devpulse-core',
                  fullName: 'octodev/devpulse-core',
                  owner: 'octodev',
                  ownerAvatarUrl: null,
                  description: 'DevPulse core platform',
                  isPrivate: false,
                  visibility: 'public',
                  language: 'TypeScript',
                  stargazersCount: 25,
                  forksCount: 4,
                  defaultBranch: 'main',
                  htmlUrl: 'https://github.com/octodev/devpulse-core',
                  createdAt: '2026-01-01T00:00:00Z',
                  updatedAt: '2026-12-01T00:00:00Z',
                  alreadyLinkedToProject: false,
                  linkedProjectId: null,
                  linkedProjectName: null,
                },
              ],
              languages: ['TypeScript'],
              totalCount: 1,
              publicCount: 1,
              privateCount: 1,
              page: 0,
              size: 24,
              hasMore: false,
            },
          },
        } as any;
      }
      throw new Error('Unexpected URL: ' + url);
    });

    renderWithProviders(<GitHubPage />);

    await waitFor(() => {
      expect(screen.getByText('@octodev')).toBeDefined();
      expect(screen.getByText('devpulse-core')).toBeDefined();
    });
    expect(screen.getAllByText('TypeScript').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Refresh Repositories')).toBeDefined();
    expect(screen.getByText('Commit & Pull Request Tracking')).toBeDefined();
  });

  it('browses repository folders, switches branches, and renders syntax-highlighted file content', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.startsWith('/github/repositories/101/branches')) {
        return {
          data: {
            success: true,
            data: [
              { name: 'main', isDefault: true, isProtected: true },
              { name: 'feature/github', isDefault: false, isProtected: false },
            ],
          },
        } as any;
      }
      if (url.startsWith('/github/repositories/101/contents')) {
        if (url.includes('path=src')) {
          return {
            data: {
              success: true,
              data: {
                path: 'src',
                branch: 'main',
                emptyRepository: false,
                items: [
                  {
                    name: 'index.ts',
                    path: 'src/index.ts',
                    type: 'file',
                    size: 128,
                    sha: 'sha-file',
                    htmlUrl: 'https://github.com/octodev/devpulse-core/blob/main/src/index.ts',
                    downloadUrl: null,
                  },
                ],
              },
            },
          } as any;
        }
        return {
          data: {
            success: true,
            data: {
              path: '',
              branch: 'main',
              emptyRepository: false,
              items: [
                {
                  name: 'src',
                  path: 'src',
                  type: 'dir',
                  size: 0,
                  sha: 'sha-dir',
                  htmlUrl: 'https://github.com/octodev/devpulse-core/tree/main/src',
                  downloadUrl: null,
                },
              ],
            },
          },
        } as any;
      }
      if (url.startsWith('/github/repositories/101/file')) {
        return {
          data: {
            success: true,
            data: {
              name: 'index.ts',
              path: 'src/index.ts',
              branch: 'main',
              size: 42,
              sha: 'sha-file',
              encoding: 'base64',
              content: 'export const version = "1.0.0";',
              binary: false,
              truncated: false,
              htmlUrl: 'https://github.com/octodev/devpulse-core/blob/main/src/index.ts',
              downloadUrl: null,
            },
          },
        } as any;
      }
      if (url.startsWith('/github/repositories/101')) {
        return {
          data: {
            success: true,
            data: {
              repository: {
                id: 101,
                nodeId: 'n1',
                name: 'devpulse-core',
                fullName: 'octodev/devpulse-core',
                owner: 'octodev',
                ownerAvatarUrl: null,
                description: 'DevPulse core platform',
                isPrivate: false,
                visibility: 'public',
                language: 'TypeScript',
                stargazersCount: 25,
                forksCount: 4,
                defaultBranch: 'main',
                htmlUrl: 'https://github.com/octodev/devpulse-core',
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-12-01T00:00:00Z',
                alreadyLinkedToProject: false,
                linkedProjectId: null,
                linkedProjectName: null,
              },
              readme: {
                name: 'README.md',
                path: 'README.md',
                content: '# Hello DevPulse',
                htmlUrl: 'https://github.com/octodev/devpulse-core/blob/main/README.md',
              },
            },
          },
        } as any;
      }
      throw new Error('Unexpected URL: ' + url);
    });

    renderWithProviders(<GitHubRepoExplorer repositoryId={101} />);

    await waitFor(() => {
      expect(screen.getByText('octodev/devpulse-core')).toBeDefined();
      expect(screen.getByText('src')).toBeDefined();
      expect(screen.getByText('Hello DevPulse')).toBeDefined();
    });

    // Click into src folder
    fireEvent.click(screen.getByText('src'));
    await waitFor(() => {
      expect(screen.getByText('index.ts')).toBeDefined();
    });

    // Click index.ts file
    fireEvent.click(screen.getByText('index.ts'));
    await waitFor(() => {
      expect(screen.getAllByText('TypeScript').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('"1.0.0"')).toBeDefined();
    });
  });

  it('displays project GitHub empty state when unlinked and preserved fallback when GitHub is disconnected', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          connected: false,
          configured: true,
          status: 'DISCONNECTED',
          githubUserId: null,
          username: null,
          displayName: null,
          avatarUrl: null,
          profileUrl: null,
          scope: null,
          connectedAt: null,
          publicReposCount: 0,
          privateReposCount: 0,
          totalReposCount: 0,
        },
      },
    } as any);

    const unlinkedProject = {
      id: 'proj-1',
      userId: 'user-1',
      name: 'Unlinked App',
      description: null,
      repositoryUrl: null,
      techStack: 'React',
      status: 'ACTIVE' as const,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    };

    renderWithProviders(<ProjectGitHubTab project={unlinkedProject} />);
    await waitFor(() => {
      expect(screen.getByText('No GitHub repository linked to this project.')).toBeDefined();
    });

    const linkedButDisconnected = {
      ...unlinkedProject,
      id: 'proj-2',
      githubRepoId: 101,
      githubRepoFullName: 'octodev/devpulse-core',
      repositoryUrl: 'https://github.com/octodev/devpulse-core',
    };

    renderWithProviders(<ProjectGitHubTab project={linkedButDisconnected} />);
    await waitFor(() => {
      expect(screen.getByText('GitHub Account Disconnected')).toBeDefined();
      expect(screen.getAllByText('octodev/devpulse-core').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows Connect GitHub prompt in ProjectModal when GitHub is not connected and allows manual URL entry', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          connected: false,
          configured: true,
          status: 'DISCONNECTED',
          githubUserId: null,
          username: null,
          displayName: null,
          avatarUrl: null,
          profileUrl: null,
          scope: null,
          connectedAt: null,
          publicReposCount: 0,
          privateReposCount: 0,
          totalReposCount: 0,
        },
      },
    } as any);

    renderWithProviders(<ProjectModal isOpen onClose={vi.fn()} />);

    await waitFor(() => {
      expect(
        screen.getByText('Connect your GitHub account to select repositories directly.')
      ).toBeDefined();
    });
    expect(screen.getByLabelText('Repository URL (Manual)')).toBeDefined();
  });

  it('renders Google SSO and GitHub integration independently inside ConnectedAccountsCard', async () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u-1',
        email: 'dev@devpulse.io',
        displayName: 'Dev',
        googleLinked: true,
        googleEmail: 'dev@gmail.com',
        hasPassword: true,
      },
      unlinkGoogle: vi.fn(),
    } as any);

    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          connected: true,
          configured: true,
          status: 'CONNECTED',
          githubUserId: 77,
          username: 'octodev',
          displayName: 'Octo Dev',
          avatarUrl: null,
          profileUrl: 'https://github.com/octodev',
          scope: 'read:user repo',
          connectedAt: '2026-12-01T00:00:00Z',
          publicReposCount: 3,
          privateReposCount: 1,
          totalReposCount: 4,
        },
      },
    } as any);

    renderWithProviders(<ConnectedAccountsCard />);

    await waitFor(() => {
      expect(screen.getByText('Google Account')).toBeDefined();
      expect(screen.getByText('GitHub Account')).toBeDefined();
      expect(screen.getByText('@octodev')).toBeDefined();
    });
    expect(screen.getByText('Disconnect Google Account')).toBeDefined();
    expect(screen.getByText('Disconnect GitHub')).toBeDefined();
  });

  it('renders Commit & Pull Request Tracking for commits and pull requests', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url.startsWith('/github/repositories/101/branches')) {
        return {
          data: {
            success: true,
            data: [{ name: 'main', isDefault: true, isProtected: true }],
          },
        } as any;
      }
      if (url.startsWith('/github/repositories/101/commits')) {
        return {
          data: {
            success: true,
            data: {
              branch: 'main',
              emptyRepository: false,
              page: 1,
              perPage: 20,
              hasMore: false,
              commits: [
                {
                  sha: 'abcdef1234567890',
                  shortSha: 'abcdef1',
                  title: 'feat: implement commit and PR tracking',
                  message: 'feat: implement commit and PR tracking',
                  authorName: 'Octo Dev',
                  authorLogin: 'octodev',
                  authorAvatarUrl: null,
                  committedAt: '2026-12-01T10:00:00Z',
                  htmlUrl: 'https://github.com/octodev/devpulse-core/commit/abcdef1234567890',
                },
              ],
            },
          },
        } as any;
      }
      if (url.startsWith('/github/repositories/101/pulls')) {
        return {
          data: {
            success: true,
            data: {
              state: 'all',
              page: 1,
              perPage: 20,
              hasMore: false,
              pullRequests: [
                {
                  id: 5001,
                  number: 14,
                  title: 'Add GitHub Commit & PR Tracking',
                  state: 'closed',
                  merged: true,
                  draft: false,
                  authorLogin: 'octodev',
                  authorAvatarUrl: null,
                  headRef: 'feature/tracking',
                  baseRef: 'main',
                  createdAt: '2026-11-30T10:00:00Z',
                  updatedAt: '2026-12-01T11:00:00Z',
                  mergedAt: '2026-12-01T11:00:00Z',
                  htmlUrl: 'https://github.com/octodev/devpulse-core/pull/14',
                  labels: ['feature'],
                },
              ],
            },
          },
        } as any;
      }
      throw new Error('Unexpected URL: ' + url);
    });

    renderWithProviders(<GitHubCommitPrTracker repositoryId={101} defaultBranch="main" />);

    await waitFor(() => {
      expect(screen.getByText('feat: implement commit and PR tracking')).toBeDefined();
      expect(screen.getByText('abcdef1')).toBeDefined();
    });

    fireEvent.click(screen.getByText('Pull Requests'));

    await waitFor(() => {
      expect(screen.getByText('Add GitHub Commit & PR Tracking')).toBeDefined();
      expect(screen.getByText('Merged')).toBeDefined();
      expect(screen.getByText('feature/tracking → main')).toBeDefined();
    });
  });

  it('shows Commit & Pull Request Tracking tab under Project Info only when project is connected to a repo', async () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u-1', email: 'dev@devpulse.io', displayName: 'Dev' },
      isAuthenticated: true,
      isLoading: false,
    } as any);

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/projects/proj-linked') {
        return {
          data: {
            success: true,
            data: {
              id: 'proj-linked',
              userId: 'u-1',
              name: 'Linked Project',
              description: 'Connected to GitHub repo',
              repositoryUrl: 'https://github.com/octodev/devpulse-core',
              techStack: 'TypeScript',
              status: 'ACTIVE',
              createdAt: '2026-12-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
              githubRepoId: 101,
              githubRepoFullName: 'octodev/devpulse-core',
              githubDefaultBranch: 'main',
              githubVisibility: 'public',
            },
          },
        } as any;
      }
      if (url === '/projects/proj-unlinked') {
        return {
          data: {
            success: true,
            data: {
              id: 'proj-unlinked',
              userId: 'u-1',
              name: 'Unlinked Project',
              description: 'No GitHub repo',
              repositoryUrl: null,
              techStack: 'Java',
              status: 'ACTIVE',
              createdAt: '2026-12-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
              githubRepoId: null,
            },
          },
        } as any;
      }
      if (url.includes('/tasks')) {
        return { data: { success: true, data: [] } } as any;
      }
      if (url.includes('/work-sessions')) {
        return { data: { success: true, data: { content: [], totalElements: 0 } } } as any;
      }
      if (url.includes('/notes')) {
        return { data: { success: true, data: [] } } as any;
      }
      return { data: { success: true, data: null } } as any;
    });

    const client1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { unmount } = render(
      <QueryClientProvider client={client1}>
        <MemoryRouter initialEntries={['/projects/proj-linked']}>
          <WorkSessionProvider>
            <Routes>
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
            </Routes>
          </WorkSessionProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Linked Project')).toBeDefined();
    });
    expect(screen.getByText('Commit & Pull Request Tracking')).toBeDefined();
    unmount();

    expect(getSpy).toHaveBeenCalled();

    const client2 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client2}>
        <MemoryRouter initialEntries={['/projects/proj-unlinked']}>
          <WorkSessionProvider>
            <Routes>
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
            </Routes>
          </WorkSessionProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Unlinked Project')).toBeDefined();
    });
    expect(screen.queryByText('Commit & Pull Request Tracking')).toBeNull();
  });
});
