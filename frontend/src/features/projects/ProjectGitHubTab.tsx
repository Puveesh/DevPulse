import React, { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Globe,
  Link2,
  Lock,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Alert } from '../../components/ui/Alert';
import { GitHubIcon } from '../../components/common/GitHubIcon';
import { GitHubRepoExplorer } from '../github/GitHubRepoExplorer';
import { GitHubCommitPrTracker } from '../github/GitHubCommitPrTracker';
import { GitHubRepoSelector } from '../github/GitHubRepoSelector';
import { initiateGitHubConnect, useGitHubConnection } from '../../hooks/useGitHub';
import { useUpdateProject } from '../../hooks/useProjects';
import { toSafeExternalHref } from '../../lib/url';
import type { GitHubRepo, Project } from '../../types';

interface ProjectGitHubTabProps {
  project: Project;
  mode?: 'explorer' | 'tracking';
}

export const ProjectGitHubTab: React.FC<ProjectGitHubTabProps> = ({
  project,
  mode = 'explorer',
}) => {
  const { data: githubConn, isLoading: isConnLoading } = useGitHubConnection();
  const updateProjectMutation = useUpdateProject();

  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isUnlinkModalOpen, setIsUnlinkModalOpen] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isConnectingGitHub, setIsConnectingGitHub] = useState(false);

  const isGitHubConnected = Boolean(githubConn?.connected) && githubConn?.status !== 'REVOKED';
  const isGitHubRevoked = githubConn?.status === 'REVOKED';
  const hasLinkedRepo = Boolean(project.githubRepoId);
  const safeRepoHref = toSafeExternalHref(project.repositoryUrl);

  const handleOpenLinkModal = () => {
    setSelectedRepo(null);
    setActionError(null);
    setIsLinkModalOpen(true);
  };

  const handleConfirmLinkRepo = async () => {
    if (!selectedRepo) return;
    setActionError(null);
    try {
      await updateProjectMutation.mutateAsync({
        id: project.id,
        payload: { githubRepoId: selectedRepo.id },
      });
      setIsLinkModalOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to link GitHub repository.');
    }
  };

  const handleConfirmUnlinkRepo = async () => {
    setActionError(null);
    try {
      await updateProjectMutation.mutateAsync({
        id: project.id,
        payload: { unlinkGithub: true },
      });
      setIsUnlinkModalOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to unlink GitHub repository.');
    }
  };

  const handleConnectGitHub = async () => {
    setIsConnectingGitHub(true);
    setActionError(null);
    await initiateGitHubConnect({
      returnTo: '/projects',
      includePrivate: true,
      onError: (msg) => {
        setActionError(msg);
        setIsConnectingGitHub(false);
      },
    });
  };

  return (
    <div className="space-y-5">
      {actionError && <Alert variant="error">{actionError}</Alert>}

      {!hasLinkedRepo ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
            <GitHubIcon className="w-6 h-6 text-zinc-300" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-sm font-semibold text-zinc-100">
              No GitHub repository linked to this project.
            </h3>
            <p className="text-xs text-zinc-400">
              Link a repository from your connected GitHub account to browse its files, branches, and README right here.
            </p>
            {safeRepoHref && (
              <p className="text-xs text-zinc-400 pt-1">
                Manual URL saved:{' '}
                <a
                  href={safeRepoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:underline font-mono inline-flex items-center gap-1"
                >
                  {project.repositoryUrl}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {isGitHubConnected ? (
              <Button
                size="sm"
                onClick={handleOpenLinkModal}
                leftIcon={<Link2 className="w-3.5 h-3.5" />}
              >
                Link Repository
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleConnectGitHub}
                isLoading={isConnectingGitHub}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
                leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
              >
                Connect GitHub to Link Repository
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Linked Repository Management Bar */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <FolderGit2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-xs font-mono font-semibold text-zinc-100 truncate">
                {project.githubRepoFullName || `Repository #${project.githubRepoId}`}
              </span>
              {project.githubVisibility && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                    project.githubVisibility === 'private'
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                  }`}
                >
                  {project.githubVisibility === 'private' ? (
                    <Lock className="w-2.5 h-2.5" />
                  ) : (
                    <Globe className="w-2.5 h-2.5" />
                  )}
                  {project.githubVisibility === 'private' ? 'Private' : 'Public'}
                </span>
              )}
              {project.githubDefaultBranch && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400">
                  <GitBranch className="w-3 h-3 text-emerald-400" />
                  {project.githubDefaultBranch}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isGitHubConnected && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleOpenLinkModal}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Change Repository
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsUnlinkModalOpen(true)}
                className="border-zinc-700 hover:border-red-500/50 hover:text-red-300"
                leftIcon={<Unlink className="w-3.5 h-3.5" />}
              >
                Disconnect Repository
              </Button>
              {safeRepoHref && (
                <a
                  href={safeRepoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
                >
                  <span>Open on GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Disconnected / Revoked GitHub Account Fallback */}
          {!isConnLoading && !isGitHubConnected ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-6 space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-amber-200">
                    {isGitHubRevoked
                      ? 'GitHub Authorization Revoked'
                      : 'GitHub Account Disconnected'}
                  </h3>
                  <p className="text-xs text-amber-200/80 leading-relaxed">
                    This project remains linked to{' '}
                    <span className="font-mono font-semibold">
                      {project.githubRepoFullName || `repository #${project.githubRepoId}`}
                    </span>
                    , but live GitHub repository browsing is unavailable until you{' '}
                    {isGitHubRevoked ? 'reconnect' : 'connect'} your GitHub account.
                  </p>
                </div>
              </div>
              <div>
                <Button
                  size="sm"
                  onClick={handleConnectGitHub}
                  isLoading={isConnectingGitHub}
                  className="bg-amber-600 hover:bg-amber-500 text-white"
                  leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
                >
                  {isGitHubRevoked ? 'Reconnect GitHub' : 'Connect GitHub'}
                </Button>
              </div>
            </div>
          ) : (
            project.githubRepoId && (
              mode === 'tracking' ? (
                <GitHubCommitPrTracker
                  repositoryId={project.githubRepoId}
                  defaultBranch={project.githubDefaultBranch || undefined}
                  returnTo="/projects"
                />
              ) : (
                <GitHubRepoExplorer
                  repositoryId={project.githubRepoId}
                  returnTo="/projects"
                  showOverviewHeader
                  showTrackingTab={false}
                />
              )
            )
          )}
        </>
      )}

      {/* Link / Change Repository Modal */}
      <Modal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        title={hasLinkedRepo ? 'Change Linked GitHub Repository' : 'Link GitHub Repository'}
        description={`Select a repository from your connected GitHub account to associate with ${project.name}`}
        className="max-w-lg"
      >
        <div className="space-y-4">
          <GitHubRepoSelector
            selectedRepoId={selectedRepo?.id ?? project.githubRepoId ?? null}
            currentProjectId={project.id}
            onSelect={(repo) => setSelectedRepo(repo)}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsLinkModalOpen(false)}
              disabled={updateProjectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!selectedRepo || selectedRepo.id === project.githubRepoId}
              isLoading={updateProjectMutation.isPending}
              onClick={handleConfirmLinkRepo}
            >
              {hasLinkedRepo ? 'Update Linked Repository' : 'Link Repository'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Disconnect Repository Confirmation Modal */}
      <Modal
        isOpen={isUnlinkModalOpen}
        onClose={() => setIsUnlinkModalOpen(false)}
        title="Disconnect GitHub Repository"
      >
        <div className="space-y-4 text-xs text-zinc-300">
          <p>
            Unlink{' '}
            <strong className="font-mono text-zinc-100">
              {project.githubRepoFullName || 'this GitHub repository'}
            </strong>{' '}
            from <strong>{project.name}</strong>?
          </p>
          <p className="text-zinc-400">
            This will only remove the repository association from this DevPulse project. Your tasks,
            work sessions, daily notes, and the repository on GitHub itself will not be affected.
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsUnlinkModalOpen(false)}
              disabled={updateProjectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={handleConfirmUnlinkRepo}
              isLoading={updateProjectMutation.isPending}
            >
              Disconnect Repository
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
