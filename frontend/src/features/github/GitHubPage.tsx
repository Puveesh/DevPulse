import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  Globe,
  Lock,
  RefreshCw,
  Search,
  Settings,
  Star,
  Unlink,
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  initiateGitHubConnect,
  isGitHubRevokedError,
  useDisconnectGitHub,
  useGitHubConnection,
  useGitHubRepositories,
} from '../../hooks/useGitHub';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Skeleton';
import { Alert } from '../../components/ui/Alert';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';
import { EmptyState } from '../../components/common/EmptyState';
import { GitHubIcon } from '../../components/common/GitHubIcon';
import { formatDate } from '../../lib/utils';
import apiClient, { extractErrorMessage } from '../../lib/api';
import { toSafeExternalHref } from '../../lib/url';
import { useQueryClient } from '@tanstack/react-query';

export function GitHubPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState<'all' | 'public' | 'private'>('all');
  const [language, setLanguage] = useState('');
  const [sort, setSort] = useState<'updated' | 'name' | 'stars'>('updated');
  const [page, setPage] = useState(0);
  const [includePrivate, setIncludePrivate] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; title?: string; message: string } | null>(null);

  const {
    data: connection,
    isLoading: isConnectionLoading,
    refetch: refetchConnection,
  } = useGitHubConnection();

  const disconnectMutation = useDisconnectGitHub();

  const isConnected = Boolean(connection?.connected);
  const isRevoked = connection?.status === 'REVOKED';

  const {
    data: repoPage,
    isLoading: isReposLoading,
    isError: isReposError,
    error: reposError,
    refetch: refetchRepos,
  } = useGitHubRepositories(
    {
      search: search.trim() || undefined,
      visibility,
      language: language || undefined,
      sort,
      page,
      size: 24,
    },
    isConnected && !isRevoked
  );

  // Handle OAuth callback return parameters
  useEffect(() => {
    const ghStatus = searchParams.get('github');
    const ghError = searchParams.get('github_error');
    const ghMessage = searchParams.get('github_message');

    if (ghStatus === 'connected') {
      setToast({
        type: 'success',
        title: 'GitHub Connected',
        message: 'Your GitHub account is now connected and your repositories are ready to browse.',
      });
      queryClient.invalidateQueries({ queryKey: ['github'] });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (ghError || ghMessage) {
      setToast({
        type: 'error',
        title: 'GitHub Connection Failed',
        message: ghMessage || `Unable to connect GitHub (${ghError}).`,
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [searchParams, queryClient]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(0);
  }, [search, visibility, language, sort]);

  const handleConnect = async () => {
    setIsConnecting(true);
    await initiateGitHubConnect({
      returnTo: '/github',
      includePrivate,
      onError: (message) => {
        setToast({
          type: 'error',
          title: 'Connection Error',
          message,
        });
        setIsConnecting(false);
      },
    });
  };

  const handleRefreshRepositories = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.fetchQuery({
        queryKey: ['github', 'repositories', {
          search: search.trim() || undefined,
          visibility,
          language: language || undefined,
          sort,
          page,
          size: 24,
          refresh: true,
        }],
        queryFn: async () => {
          const params = new URLSearchParams();
          if (search.trim()) params.set('search', search.trim());
          params.set('visibility', visibility);
          if (language) params.set('language', language);
          params.set('sort', sort);
          params.set('page', String(page));
          params.set('size', '24');
          params.set('refresh', 'true');
          const res = await apiClient.get(`/github/repositories?${params.toString()}`);
          return res.data.data;
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['github'] });
      setToast({
        type: 'success',
        title: 'Repositories Refreshed',
        message: 'Live repository metadata has been synced from GitHub.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Refresh Failed',
        message: extractErrorMessage(err),
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleConfirmDisconnect = async () => {
    try {
      await disconnectMutation.mutateAsync();
      setIsDisconnectOpen(false);
      setToast({
        type: 'success',
        title: 'GitHub Disconnected',
        message: 'Your GitHub connection has been removed. All DevPulse projects and records remain intact.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Disconnect Failed',
        message: extractErrorMessage(err),
      });
    }
  };

  const profileHref = toSafeExternalHref(connection?.profileUrl);
  const repos = repoPage?.repositories || [];
  const totalPages = repoPage ? Math.max(1, Math.ceil(repoPage.totalCount / repoPage.size)) : 1;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
            <GitHubIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">GitHub</h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Browse connected GitHub repositories, inspect codebases, and link them to DevPulse projects.
            </p>
          </div>
        </div>

        {isConnected && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefreshRepositories}
              isLoading={isRefreshing}
              disabled={isRevoked}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh Repositories
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/settings')}
              leftIcon={<Settings className="w-3.5 h-3.5" />}
            >
              Manage Connection
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsDisconnectOpen(true)}
              className="border-zinc-700 hover:border-red-500/50 hover:bg-red-950/20 hover:text-red-300"
              leftIcon={<Unlink className="w-3.5 h-3.5" />}
            >
              Disconnect
            </Button>
          </div>
        )}
      </div>

      {/* Connection Status Card */}
      {isConnectionLoading ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : !isConnected ? (
        <Card className="border-zinc-800/80 bg-zinc-900/40">
          <CardContent className="p-8 text-center space-y-5 max-w-xl mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-center mx-auto shadow-lg">
              <GitHubIcon className="w-7 h-7 text-white" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-white">Connect Your GitHub Account</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Link your personal GitHub account to browse your repositories, explore source directories,
                preview README files, and connect repositories directly to your DevPulse projects.
              </p>
            </div>

            {connection && !connection.configured && (
              <Alert variant="warning">
                GitHub OAuth credentials (<code className="font-mono">GITHUB_CLIENT_ID</code> and{' '}
                <code className="font-mono">GITHUB_CLIENT_SECRET</code>) are not configured on the backend yet.
              </Alert>
            )}

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePrivate}
                onChange={(e) => setIncludePrivate(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-900 text-blue-600 focus:ring-blue-500"
              />
              <span>Grant access to private repositories (recommended for private worklogs)</span>
            </label>

            <div>
              <Button
                onClick={handleConnect}
                isLoading={isConnecting}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
                leftIcon={<GitHubIcon className="w-4 h-4" />}
              >
                {isConnecting ? 'Redirecting to GitHub...' : 'Connect GitHub Account'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Connected Profile & Counts Summary */}
          <Card className="border-zinc-800/80 bg-zinc-900/40">
            <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                {connection?.avatarUrl ? (
                  <img
                    src={connection.avatarUrl}
                    alt={connection.username || 'GitHub Avatar'}
                    className="w-14 h-14 rounded-full border-2 border-zinc-700 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full border border-zinc-700 bg-zinc-800 flex items-center justify-center shrink-0">
                    <GitHubIcon className="w-6 h-6 text-zinc-300" />
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-white truncate">
                      {connection?.displayName || connection?.username}
                    </h2>
                    <span className="text-xs font-mono text-zinc-400">
                      @{connection?.username}
                    </span>
                    {isRevoked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
                        <AlertTriangle className="w-3 h-3" />
                        Authorization Revoked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" />
                        Connected
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                    {profileHref && (
                      <a
                        href={profileHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-mono"
                      >
                        <span>{connection?.profileUrl}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {connection?.connectedAt && (
                      <span>Connected {formatDate(connection.connectedAt)}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Repo Count Pills */}
              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3.5 py-2 text-center">
                  <div className="text-base font-bold font-mono text-emerald-400">
                    {repoPage?.publicCount ?? connection?.publicReposCount ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">Public</div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3.5 py-2 text-center">
                  <div className="text-base font-bold font-mono text-amber-400">
                    {repoPage?.privateCount ?? connection?.privateReposCount ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">Private</div>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3.5 py-2 text-center">
                  <div className="text-base font-bold font-mono text-blue-400">
                    {(repoPage ? repoPage.publicCount + repoPage.privateCount : connection?.totalReposCount) ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">Available</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Revoked Token Banner */}
          {isRevoked && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-amber-200">
                    GitHub Authorization Expired or Revoked
                  </h3>
                  <p className="text-xs text-amber-300/80">
                    Your GitHub access token is no longer valid. Reconnect your GitHub account to restore repository access.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={handleConnect}
                isLoading={isConnecting}
                className="shrink-0 bg-amber-600 hover:bg-amber-500 text-white"
                leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
              >
                Reconnect GitHub
              </Button>
            </div>
          )}

          {/* Repository Filters & Search */}
          {!isRevoked && (
            <>
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
                  <Input
                    placeholder="Search repositories by name or description..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by visibility"
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'all' | 'public' | 'private')}
                    className="h-9 rounded-lg border border-zinc-700/80 bg-zinc-900/90 px-3 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/80"
                  >
                    <option value="all">All Visibility</option>
                    <option value="public">Public Only</option>
                    <option value="private">Private Only</option>
                  </select>

                  <select
                    aria-label="Filter by language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="h-9 rounded-lg border border-zinc-700/80 bg-zinc-900/90 px-3 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/80"
                  >
                    <option value="">All Languages</option>
                    {(repoPage?.languages || []).map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500 hidden sm:block" />
                    <select
                      aria-label="Sort repositories"
                      value={sort}
                      onChange={(e) => setSort(e.target.value as 'updated' | 'name' | 'stars')}
                      className="h-9 rounded-lg border border-zinc-700/80 bg-zinc-900/90 px-3 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/80"
                    >
                      <option value="updated">Recently Updated</option>
                      <option value="name">Alphabetical (A-Z)</option>
                      <option value="stars">Most Stars</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Repository Grid */}
              {isReposLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Skeleton key={i} className="h-44 w-full rounded-xl" />
                  ))}
                </div>
              ) : isReposError ? (
                <div className="space-y-3">
                  <Alert variant="error">
                    {extractErrorMessage(reposError)}
                  </Alert>
                  {isGitHubRevokedError(reposError) ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        refetchConnection();
                        handleConnect();
                      }}
                      leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
                    >
                      Reconnect GitHub
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => refetchRepos()}
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    >
                      Try Again
                    </Button>
                  )}
                </div>
              ) : repos.length === 0 ? (
                <EmptyState
                  icon={<FolderGit2 className="w-6 h-6" />}
                  title="No repositories found"
                  description={
                    search || visibility !== 'all' || language
                      ? 'No repositories match your active search or filter criteria.'
                      : 'No repositories are currently accessible for this GitHub connection.'
                  }
                  actionText={search || visibility !== 'all' || language ? 'Clear Filters' : undefined}
                  onAction={
                    search || visibility !== 'all' || language
                      ? () => {
                          setSearch('');
                          setVisibility('all');
                          setLanguage('');
                        }
                      : undefined
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {repos.map((repo) => {
                      const repoHref = toSafeExternalHref(repo.htmlUrl);
                      return (
                        <Card
                          key={repo.id}
                          onClick={() => navigate(`/github/${repo.id}`)}
                          className="border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/70 transition-all cursor-pointer flex flex-col justify-between"
                        >
                          <CardContent className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                            <div className="space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="text-sm font-semibold text-zinc-100 truncate hover:text-blue-400">
                                    {repo.name}
                                  </h3>
                                  <p className="text-[11px] font-mono text-zinc-500 truncate">
                                    {repo.fullName}
                                  </p>
                                </div>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                                    repo.isPrivate
                                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                  }`}
                                >
                                  {repo.isPrivate ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                                  {repo.isPrivate ? 'Private' : 'Public'}
                                </span>
                              </div>

                              <p className="text-xs text-zinc-400 line-clamp-2 min-h-[2rem]">
                                {repo.description || 'No description provided.'}
                              </p>

                              {repo.alreadyLinkedToProject && repo.linkedProjectName && (
                                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300">
                                  <FolderGit2 className="w-3 h-3" />
                                  <span>Linked to {repo.linkedProjectName}</span>
                                </div>
                              )}
                            </div>

                            <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                                {repo.language && (
                                  <span className="inline-flex items-center gap-1 text-zinc-200">
                                    <Code2 className="w-3 h-3 text-blue-400" />
                                    {repo.language}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-400" />
                                  {repo.stargazersCount}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <GitFork className="w-3 h-3 text-zinc-400" />
                                  {repo.forksCount}
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <GitBranch className="w-3 h-3 text-emerald-400" />
                                  {repo.defaultBranch}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                                <span>
                                  {repo.updatedAt ? `Updated ${formatDate(repo.updatedAt)}` : ''}
                                </span>
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigate(`/github/${repo.id}?tab=tracking`);
                                    }}
                                    className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
                                    title="View Commit & Pull Request Tracking"
                                  >
                                    <GitCommitHorizontal className="w-3 h-3" />
                                    <span>Commit &amp; Pull Request Tracking</span>
                                  </button>
                                  {repoHref && (
                                    <a
                                      href={repoHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                                    >
                                      <span>GitHub</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2 text-xs text-zinc-400">
                      <span>
                        Showing page {page + 1} of {totalPages} ({repoPage?.totalCount} repositories)
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={page === 0}
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!repoPage?.hasMore}
                          onClick={() => setPage((p) => p + 1)}
                          rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}

      {/* Disconnect Confirmation Modal */}
      <Modal
        isOpen={isDisconnectOpen}
        onClose={() => setIsDisconnectOpen(false)}
        title="Disconnect GitHub Account"
      >
        <div className="space-y-4 text-xs text-zinc-300">
          <p>
            Are you sure you want to disconnect{' '}
            <strong className="text-zinc-100 font-mono">@{connection?.username}</strong> from DevPulse?
          </p>
          <p className="text-zinc-400 leading-relaxed">
            Disconnecting removes your GitHub OAuth association and encrypted token from DevPulse.
            Your DevPulse projects, tasks, work sessions, and notes will be preserved, though live
            GitHub repository browsing will be unavailable until you reconnect.
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsDisconnectOpen(false)}
              disabled={disconnectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={handleConfirmDisconnect}
              isLoading={disconnectMutation.isPending}
            >
              Disconnect GitHub
            </Button>
          </div>
        </div>
      </Modal>

      <Toast
        isOpen={!!toast}
        type={toast?.type || 'success'}
        title={toast?.title}
        message={toast?.message || ''}
        durationMs={5000}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
