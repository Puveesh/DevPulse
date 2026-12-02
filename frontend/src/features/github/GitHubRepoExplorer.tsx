import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  File as FileIcon,
  Folder,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  Globe,
  Lock,
  RefreshCw,
  Star,
  Calendar,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  useGitHubBranches,
  useGitHubContents,
  useGitHubFile,
  useGitHubRepoDetails,
  isGitHubRevokedError,
  initiateGitHubConnect,
} from '../../hooks/useGitHub';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { Alert } from '../../components/ui/Alert';
import { formatDate } from '../../lib/utils';
import { extractErrorMessage } from '../../lib/api';
import { toSafeExternalHref } from '../../lib/url';
import { formatFileSize, ReadmePreview, SyntaxCodeViewer } from './SyntaxCodeViewer';
import { GitHubCommitPrTracker } from './GitHubCommitPrTracker';
import { GitHubIcon } from '../../components/common/GitHubIcon';

interface GitHubRepoExplorerProps {
  repositoryId: number;
  returnTo?: string;
  showOverviewHeader?: boolean;
  showTrackingTab?: boolean;
  initialView?: 'files' | 'tracking';
  onRefreshExtra?: () => void;
}

export const GitHubRepoExplorer: React.FC<GitHubRepoExplorerProps> = ({
  repositoryId,
  returnTo = '/github',
  showOverviewHeader = true,
  showTrackingTab = true,
  initialView = 'files',
  onRefreshExtra,
}) => {
  const [activeView, setActiveView] = useState<'files' | 'tracking'>(initialView);
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(undefined);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);

  useEffect(() => {
    setActiveView(initialView);
  }, [initialView]);

  // Reset navigation when repository changes
  useEffect(() => {
    setSelectedBranch(undefined);
    setCurrentPath('');
    setSelectedFilePath(null);
  }, [repositoryId]);

  const {
    data: details,
    isLoading: isDetailsLoading,
    isError: isDetailsError,
    error: detailsError,
    refetch: refetchDetails,
  } = useGitHubRepoDetails(repositoryId, selectedBranch);

  const repo = details?.repository;
  const effectiveBranch = selectedBranch || repo?.defaultBranch || undefined;

  const {
    data: branches,
    isLoading: isBranchesLoading,
  } = useGitHubBranches(repositoryId, Boolean(repo));

  const {
    data: contents,
    isLoading: isContentsLoading,
    isError: isContentsError,
    error: contentsError,
    refetch: refetchContents,
  } = useGitHubContents(
    repositoryId,
    currentPath,
    effectiveBranch,
    Boolean(repo) && !selectedFilePath
  );

  const {
    data: fileData,
    isLoading: isFileLoading,
    isError: isFileError,
    error: fileError,
    refetch: refetchFile,
  } = useGitHubFile(
    repositoryId,
    selectedFilePath,
    effectiveBranch
  );

  const handleRefreshAll = () => {
    refetchDetails();
    if (selectedFilePath) {
      refetchFile();
    } else {
      refetchContents();
    }
    onRefreshExtra?.();
  };

  const handleSelectBranch = (branchName: string) => {
    setSelectedBranch(branchName);
    setSelectedFilePath(null);
  };

  const handleOpenFolder = (folderPath: string) => {
    setSelectedFilePath(null);
    setCurrentPath(folderPath);
  };

  const handleOpenFile = (filePath: string) => {
    setSelectedFilePath(filePath);
  };

  const handleNavigateParent = () => {
    if (selectedFilePath) {
      const idx = selectedFilePath.lastIndexOf('/');
      setCurrentPath(idx === -1 ? '' : selectedFilePath.slice(0, idx));
      setSelectedFilePath(null);
      return;
    }
    if (!currentPath) return;
    const idx = currentPath.lastIndexOf('/');
    setCurrentPath(idx === -1 ? '' : currentPath.slice(0, idx));
  };

  const activeBreadcrumbPath = selectedFilePath || currentPath;
  const pathSegments = activeBreadcrumbPath ? activeBreadcrumbPath.split('/').filter(Boolean) : [];

  const handleBreadcrumbClick = (index: number) => {
    if (index < 0) {
      setSelectedFilePath(null);
      setCurrentPath('');
      return;
    }
    const targetPath = pathSegments.slice(0, index + 1).join('/');
    if (selectedFilePath && index === pathSegments.length - 1) {
      return;
    }
    setSelectedFilePath(null);
    setCurrentPath(targetPath);
  };

  if (isDetailsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isDetailsError || !repo) {
    const revoked = isGitHubRevokedError(detailsError);
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 space-y-4 text-center">
        <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-sm font-semibold text-zinc-100">
            {revoked ? 'GitHub Authorization Expired or Revoked' : 'Repository Unavailable on GitHub'}
          </h3>
          <p className="text-xs text-zinc-400">
            {extractErrorMessage(detailsError)}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          {revoked ? (
            <Button
              size="sm"
              onClick={() => initiateGitHubConnect({ returnTo })}
              leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
            >
              Reconnect GitHub
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => refetchDetails()}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  const repoHref = toSafeExternalHref(repo.htmlUrl);
  const currentGithubTreeHref = repoHref
    ? activeBreadcrumbPath
      ? `${repoHref}/${selectedFilePath ? 'blob' : 'tree'}/${encodeURIComponent(effectiveBranch || repo.defaultBranch)}/${activeBreadcrumbPath}`
      : repoHref
    : null;

  return (
    <div className="space-y-5">
      {/* Repository Overview Header */}
      {showOverviewHeader && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <GitHubIcon className="w-5 h-5 text-zinc-200 shrink-0" />
                <h2 className="text-lg font-bold text-white tracking-tight truncate">
                  {repo.fullName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    repo.isPrivate
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                  }`}
                >
                  {repo.isPrivate ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                  {repo.isPrivate ? 'Private' : 'Public'}
                </span>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed max-w-3xl">
                {repo.description || 'No description provided for this repository.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={handleRefreshAll}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Refresh
              </Button>
              {repoHref && (
                <a
                  href={repoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 transition-colors"
                >
                  <span>Open on GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-zinc-800/80 text-xs text-zinc-400">
            {repo.language && (
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
                <Code2 className="w-3.5 h-3.5 text-blue-400" />
                {repo.language}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-mono text-zinc-200">{repo.stargazersCount}</span> stars
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GitFork className="w-3.5 h-3.5 text-zinc-400" />
              <span className="font-mono text-zinc-200">{repo.forksCount}</span> forks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              Default: <span className="font-mono text-zinc-200">{repo.defaultBranch}</span>
            </span>
            {repo.createdAt && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                Created {formatDate(repo.createdAt)}
              </span>
            )}
            {repo.updatedAt && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-500" />
                Updated {formatDate(repo.updatedAt)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Section Switcher: Files & Code vs Commit & Pull Request Tracking */}
      {showTrackingTab && (
        <div className="flex items-center gap-2 border-b border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveView('files')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
              activeView === 'files'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>Files &amp; Code</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('tracking')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
              activeView === 'tracking'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <GitCommitHorizontal className="w-3.5 h-3.5" />
            <span>Commit &amp; Pull Request Tracking</span>
          </button>
        </div>
      )}

      {showTrackingTab && activeView === 'tracking' ? (
        <GitHubCommitPrTracker
          repositoryId={repositoryId}
          defaultBranch={repo.defaultBranch}
          returnTo={returnTo}
        />
      ) : (
        <>
          {/* Explorer Navigation Toolbar: Branch Selector + Breadcrumbs + Open on GitHub */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {/* Branch Selector */}
          <div className="flex items-center gap-1.5 shrink-0">
            <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
            <select
              aria-label="Select branch"
              value={effectiveBranch || ''}
              onChange={(e) => handleSelectBranch(e.target.value)}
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
                <option value={effectiveBranch || ''}>
                  {effectiveBranch || 'main'}
                </option>
              )}
            </select>
          </div>

          <span className="text-zinc-700 hidden sm:inline">|</span>

          {/* Breadcrumbs */}
          <nav aria-label="Repository path" className="flex flex-wrap items-center gap-1 text-xs min-w-0">
            <button
              type="button"
              onClick={() => handleBreadcrumbClick(-1)}
              className={`font-mono px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                pathSegments.length === 0
                  ? 'text-white font-semibold bg-zinc-800'
                  : 'text-blue-400 hover:text-blue-300 hover:bg-zinc-800/60'
              }`}
            >
              {repo.name}
            </button>
            {pathSegments.map((segment, idx) => {
              const isLast = idx === pathSegments.length - 1;
              return (
                <React.Fragment key={`${segment}-${idx}`}>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(idx)}
                    disabled={isLast}
                    className={`font-mono px-1.5 py-0.5 rounded truncate max-w-[180px] ${
                      isLast
                        ? 'text-zinc-100 font-semibold bg-zinc-800/70 cursor-default'
                        : 'text-blue-400 hover:text-blue-300 hover:bg-zinc-800/60 cursor-pointer'
                    }`}
                  >
                    {segment}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(currentPath || selectedFilePath) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleNavigateParent}
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              {selectedFilePath ? 'Back to folder' : 'Parent folder'}
            </Button>
          )}
          {currentGithubTreeHref && (
            <a
              href={currentGithubTreeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
            >
              <span>View on GitHub</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* File Content Viewer OR Directory Tree Browser */}
      {selectedFilePath ? (
        isFileLoading ? (
          <Skeleton className="h-72 w-full rounded-xl" />
        ) : isFileError || !fileData ? (
          <Alert variant="error">
            {extractErrorMessage(fileError)}
          </Alert>
        ) : (
          <SyntaxCodeViewer
            filename={fileData.name}
            content={fileData.content}
            size={fileData.size}
            binary={fileData.binary}
            truncated={fileData.truncated}
            htmlUrl={fileData.htmlUrl}
          />
        )
      ) : isContentsLoading ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-2.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      ) : isContentsError ? (
        <Alert variant="error">
          {extractErrorMessage(contentsError)}
        </Alert>
      ) : contents?.emptyRepository ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-2">
          <Folder className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">This repository is empty</p>
          <p className="text-xs text-zinc-500">
            No commits or files exist in this repository yet.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
          <div className="divide-y divide-zinc-800/70">
            {currentPath && (
              <button
                type="button"
                onClick={handleNavigateParent}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200 transition-colors text-left cursor-pointer"
              >
                <Folder className="w-4 h-4 text-zinc-500 shrink-0" />
                <span className="font-mono">..</span>
                <span className="text-[11px] text-zinc-500">Parent directory</span>
              </button>
            )}

            {contents?.items.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                This directory is empty.
              </div>
            ) : (
              contents?.items.map((item) => {
                const isDir = item.type === 'dir';
                const itemHref = toSafeExternalHref(item.htmlUrl);
                return (
                  <div
                    key={item.path}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-zinc-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => (isDir ? handleOpenFolder(item.path) : handleOpenFile(item.path))}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      {isDir ? (
                        <Folder className="w-4 h-4 text-blue-400 shrink-0" />
                      ) : (
                        <FileIcon className="w-4 h-4 text-zinc-400 shrink-0" />
                      )}
                      <span className="font-mono text-zinc-200 group-hover:text-blue-400 group-hover:underline truncate">
                        {item.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-4 shrink-0 text-[11px] text-zinc-500">
                      <span className="hidden sm:inline font-mono">
                        {isDir ? 'Folder' : formatFileSize(item.size)}
                      </span>
                      {itemHref && (
                        <a
                          href={itemHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open ${item.name} on GitHub`}
                          className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* README Preview when at root (or viewing folder) and README exists */}
      {!selectedFilePath && !currentPath && details?.readme && details.readme.content && (
        <ReadmePreview
          name={details.readme.name}
          content={details.readme.content}
          htmlUrl={details.readme.htmlUrl}
        />
      )}
        </>
      )}
    </div>
  );
};
