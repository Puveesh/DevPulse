import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  RefreshCw,
} from 'lucide-react';
import {
  initiateGitHubConnect,
  isGitHubRevokedError,
  useGitHubBranches,
  useGitHubCommits,
  useGitHubPullRequests,
} from '../../hooks/useGitHub';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { Alert } from '../../components/ui/Alert';
import { GitHubIcon } from '../../components/common/GitHubIcon';
import { formatDate, formatTimeAgo } from '../../lib/utils';
import { extractErrorMessage } from '../../lib/api';
import { toSafeExternalHref } from '../../lib/url';

interface GitHubCommitPrTrackerProps {
  repositoryId: number;
  defaultBranch?: string;
  returnTo?: string;
}

export const GitHubCommitPrTracker: React.FC<GitHubCommitPrTrackerProps> = ({
  repositoryId,
  defaultBranch,
  returnTo = '/github',
}) => {
  const [trackingSection, setTrackingSection] = useState<'commits' | 'pulls'>('commits');
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(defaultBranch);
  const [commitPage, setCommitPage] = useState(1);
  const [prState, setPrState] = useState<'all' | 'open' | 'closed'>('all');
  const [prPage, setPrPage] = useState(1);
  const [copiedSha, setCopiedSha] = useState<string | null>(null);

  useEffect(() => {
    setSelectedBranch(defaultBranch);
    setCommitPage(1);
    setPrPage(1);
  }, [repositoryId, defaultBranch]);

  const { data: branches, isLoading: isBranchesLoading } = useGitHubBranches(repositoryId);
  const effectiveBranch = selectedBranch || defaultBranch || branches?.[0]?.name;

  const {
    data: commitsData,
    isLoading: isCommitsLoading,
    isError: isCommitsError,
    error: commitsError,
    refetch: refetchCommits,
  } = useGitHubCommits(
    repositoryId,
    effectiveBranch,
    commitPage,
    20,
    trackingSection === 'commits'
  );

  const {
    data: pullsData,
    isLoading: isPullsLoading,
    isError: isPullsError,
    error: pullsError,
    refetch: refetchPulls,
  } = useGitHubPullRequests(
    repositoryId,
    prState,
    prPage,
    20,
    trackingSection === 'pulls'
  );

  const handleCopySha = async (sha: string) => {
    try {
      await navigator.clipboard.writeText(sha);
      setCopiedSha(sha);
      setTimeout(() => setCopiedSha(null), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const activeError = trackingSection === 'commits' ? commitsError : pullsError;
  const hasError = trackingSection === 'commits' ? isCommitsError : isPullsError;

  return (
    <div className="space-y-4">
      {/* Tracking Toolbar */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTrackingSection('commits')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                trackingSection === 'commits'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <GitCommitHorizontal className="w-3.5 h-3.5 text-blue-400" />
              <span>Commits</span>
            </button>
            <button
              type="button"
              onClick={() => setTrackingSection('pulls')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                trackingSection === 'pulls'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <GitPullRequest className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pull Requests</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {trackingSection === 'commits' ? (
            <div className="flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              <select
                aria-label="Filter commits by branch"
                value={effectiveBranch || ''}
                onChange={(e) => {
                  setSelectedBranch(e.target.value);
                  setCommitPage(1);
                }}
                disabled={isBranchesLoading || !branches || branches.length === 0}
                className="h-8 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 text-xs font-mono text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/70"
              >
                {branches && branches.length > 0 ? (
                  branches.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name} {b.isDefault ? '(default)' : ''}
                    </option>
                  ))
                ) : (
                  <option value={effectiveBranch || ''}>{effectiveBranch || 'main'}</option>
                )}
              </select>
            </div>
          ) : (
            <select
              aria-label="Filter pull requests by status"
              value={prState}
              onChange={(e) => {
                setPrState(e.target.value as 'all' | 'open' | 'closed');
                setPrPage(1);
              }}
              className="h-8 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/70"
            >
              <option value="all">All Pull Requests</option>
              <option value="open">Open Only</option>
              <option value="closed">Closed / Merged</option>
            </select>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => (trackingSection === 'commits' ? refetchCommits() : refetchPulls())}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Error State */}
      {hasError ? (
        isGitHubRevokedError(activeError) ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-amber-200">
                  GitHub Authorization Expired or Revoked
                </h4>
                <p className="text-xs text-amber-200/80">
                  {extractErrorMessage(activeError)}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => initiateGitHubConnect({ returnTo })}
              className="bg-amber-600 hover:bg-amber-500 text-white shrink-0"
              leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
            >
              Reconnect GitHub
            </Button>
          </div>
        ) : (
          <Alert variant="error">{extractErrorMessage(activeError)}</Alert>
        )
      ) : trackingSection === 'commits' ? (
        isCommitsLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : commitsData?.emptyRepository || !commitsData?.commits.length ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-2">
            <GitCommitHorizontal className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-medium text-zinc-300">No commits found</p>
            <p className="text-xs text-zinc-500">
              {commitsData?.emptyRepository
                ? 'This repository does not have any commits yet.'
                : 'No commits were found on the selected branch.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 divide-y divide-zinc-800/80 overflow-hidden">
              {commitsData.commits.map((commit) => {
                const commitHref = toSafeExternalHref(commit.htmlUrl);
                return (
                  <div
                    key={commit.sha}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-900/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-start gap-2">
                        <GitCommitHorizontal className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <p className="text-sm font-medium text-zinc-100 break-words">
                          {commit.title || '(no commit message)'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pl-6 text-xs text-zinc-400">
                        {commit.authorAvatarUrl && (
                          <img
                            src={commit.authorAvatarUrl}
                            alt={commit.authorName}
                            className="w-4 h-4 rounded-full object-cover"
                          />
                        )}
                        <span className="text-zinc-300 font-medium">
                          {commit.authorLogin ? `@${commit.authorLogin}` : commit.authorName}
                        </span>
                        {commit.committedAt && (
                          <span title={formatDate(commit.committedAt)}>
                            committed {formatTimeAgo(commit.committedAt)} ({formatDate(commit.committedAt)})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => handleCopySha(commit.sha)}
                        title="Copy full commit SHA"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-700/80 bg-zinc-950 hover:bg-zinc-800 text-xs font-mono text-zinc-200 transition-colors cursor-pointer"
                      >
                        <span>{commit.shortSha}</span>
                        {copiedSha === commit.sha ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-zinc-400" />
                        )}
                      </button>

                      {commitHref && (
                        <a
                          href={commitHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="View commit on GitHub"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-xs text-zinc-300 hover:text-white transition-colors"
                        >
                          <span>GitHub</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {(commitPage > 1 || commitsData.hasMore) && (
              <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                <span>Page {commitPage}</span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={commitPage <= 1}
                    onClick={() => setCommitPage((p) => Math.max(1, p - 1))}
                    leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                  >
                    Newer
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!commitsData.hasMore}
                    onClick={() => setCommitPage((p) => p + 1)}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    Older
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      ) : isPullsLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : !pullsData?.pullRequests.length ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-2">
          <GitPullRequest className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">No pull requests found</p>
          <p className="text-xs text-zinc-500">
            No {prState === 'all' ? '' : `${prState} `}pull requests exist for this repository.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 divide-y divide-zinc-800/80 overflow-hidden">
            {pullsData.pullRequests.map((pr) => {
              const prHref = toSafeExternalHref(pr.htmlUrl);
              const statusBadge = pr.merged ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  <GitMerge className="w-3 h-3" />
                  Merged
                </span>
              ) : pr.state === 'open' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <GitPullRequest className="w-3 h-3" />
                  {pr.draft ? 'Draft' : 'Open'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  <GitPullRequestClosed className="w-3 h-3" />
                  Closed
                </span>
              );

              return (
                <div
                  key={pr.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-900/70 transition-colors"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {statusBadge}
                      <span className="text-xs font-mono text-zinc-500">#{pr.number}</span>
                      <p className="text-sm font-medium text-zinc-100 break-words">
                        {pr.title}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
                      {pr.authorAvatarUrl && (
                        <img
                          src={pr.authorAvatarUrl}
                          alt={pr.authorLogin || 'Author'}
                          className="w-4 h-4 rounded-full object-cover"
                        />
                      )}
                      {pr.authorLogin && (
                        <span className="text-zinc-300 font-medium">@{pr.authorLogin}</span>
                      )}
                      {pr.headRef && pr.baseRef && (
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">
                          {pr.headRef} → {pr.baseRef}
                        </span>
                      )}
                      {pr.updatedAt && (
                        <span>
                          updated {formatTimeAgo(pr.updatedAt)} ({formatDate(pr.updatedAt)})
                        </span>
                      )}
                    </div>

                    {pr.labels.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {pr.labels.map((label) => (
                          <span
                            key={label}
                            className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/10 text-blue-300 border border-blue-500/20"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {prHref && (
                    <a
                      href={prHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-200 hover:text-white transition-colors shrink-0 self-start sm:self-center"
                    >
                      <span>View PR</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          {(prPage > 1 || pullsData.hasMore) && (
            <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
              <span>Page {prPage}</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={prPage <= 1}
                  onClick={() => setPrPage((p) => Math.max(1, p - 1))}
                  leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pullsData.hasMore}
                  onClick={() => setPrPage((p) => p + 1)}
                  rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
