import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { Alert } from '../../components/ui/Alert';
import { GitHubIcon } from '../../components/common/GitHubIcon';
import { GitHubRepoSelector } from '../github/GitHubRepoSelector';
import { useCreateProject, useUpdateProject } from '../../hooks/useProjects';
import { initiateGitHubConnect, useGitHubConnection } from '../../hooks/useGitHub';
import { isValidUrl, normalizeOptionalUrl, normalizeUrl } from '../../lib/url';
import { Globe, Lock, X } from 'lucide-react';
import type { GitHubRepo, Project, ProjectStatus } from '../../types';

const projectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(150, 'Project name cannot exceed 150 characters'),
  description: z.string().optional(),
  repositoryUrl: z
    .string()
    .trim()
    .refine((val) => isValidUrl(val), {
      message: 'Please enter a valid URL',
    })
    .refine((val) => normalizeUrl(val).length <= 500, {
      message: 'Repository URL cannot exceed 500 characters',
    })
    .optional(),
  techStack: z
    .string()
    .max(500, 'Tech stack cannot exceed 500 characters')
    .optional(),
  status: z.enum(['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']),
});

type ProjectFormData = z.infer<typeof projectSchema>;

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectToEdit?: Project | null;
  onSuccess?: (project: Project) => void;
}

export function ProjectModal({ isOpen, onClose, projectToEdit, onSuccess }: ProjectModalProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [repoMode, setRepoMode] = useState<'github' | 'manual'>('github');
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [selectedRepoId, setSelectedRepoId] = useState<number | null>(null);
  const [unlinkGithub, setUnlinkGithub] = useState<boolean>(false);
  const [isConnectingGitHub, setIsConnectingGitHub] = useState<boolean>(false);

  const isEditing = !!projectToEdit;

  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();
  const { data: githubConn } = useGitHubConnection();

  const isGitHubConnected = Boolean(githubConn?.connected) && githubConn?.status !== 'REVOKED';

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      description: '',
      repositoryUrl: '',
      techStack: '',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (projectToEdit) {
      reset({
        name: projectToEdit.name,
        description: projectToEdit.description || '',
        repositoryUrl: projectToEdit.repositoryUrl || '',
        techStack: projectToEdit.techStack || '',
        status: projectToEdit.status,
      });
      setSelectedRepoId(projectToEdit.githubRepoId ?? null);
      setSelectedRepo(null);
      setUnlinkGithub(false);
      setRepoMode(projectToEdit.githubRepoId || isGitHubConnected ? 'github' : 'manual');
    } else {
      reset({
        name: '',
        description: '',
        repositoryUrl: '',
        techStack: '',
        status: 'ACTIVE',
      });
      setSelectedRepoId(null);
      setSelectedRepo(null);
      setUnlinkGithub(false);
      setRepoMode(isGitHubConnected ? 'github' : 'manual');
    }
    setErrorMsg(null);
  }, [projectToEdit, reset, isOpen, isGitHubConnected]);

  const handleSelectGitHubRepo = (repo: GitHubRepo) => {
    setSelectedRepo(repo);
    setSelectedRepoId(repo.id);
    setUnlinkGithub(false);
    setValue('repositoryUrl', repo.htmlUrl, { shouldValidate: true });
  };

  const handleClearGitHubRepo = () => {
    setSelectedRepo(null);
    setSelectedRepoId(null);
    if (projectToEdit?.githubRepoId) {
      setUnlinkGithub(true);
    }
    setValue('repositoryUrl', '', { shouldValidate: true });
  };

  const handleConnectGitHub = async () => {
    setIsConnectingGitHub(true);
    setErrorMsg(null);
    await initiateGitHubConnect({
      returnTo: '/projects',
      includePrivate: true,
      onError: (msg) => {
        setErrorMsg(msg);
        setIsConnectingGitHub(false);
      },
    });
  };

  const onSubmit = async (data: ProjectFormData) => {
    setErrorMsg(null);
    try {
      const normalizedManualUrl = normalizeOptionalUrl(data.repositoryUrl) ?? undefined;

      if (isEditing && projectToEdit) {
        const updated = await updateMutation.mutateAsync({
          id: projectToEdit.id,
          payload: {
            name: data.name,
            description: data.description || undefined,
            repositoryUrl: repoMode === 'manual' ? normalizedManualUrl ?? '' : normalizedManualUrl,
            techStack: data.techStack || undefined,
            status: data.status as ProjectStatus,
            githubRepoId: repoMode === 'github' && selectedRepoId ? selectedRepoId : undefined,
            unlinkGithub:
              unlinkGithub || (repoMode === 'manual' && Boolean(projectToEdit.githubRepoId))
                ? true
                : undefined,
          },
        });
        if (onSuccess) {
          onSuccess(updated);
        } else {
          onClose();
        }
      } else {
        const created = await createMutation.mutateAsync({
          name: data.name,
          description: data.description || undefined,
          repositoryUrl: normalizedManualUrl,
          techStack: data.techStack || undefined,
          status: data.status as ProjectStatus,
          githubRepoId: repoMode === 'github' && selectedRepoId ? selectedRepoId : undefined,
        });
        if (onSuccess) {
          onSuccess(created);
        } else {
          onClose();
        }
      }
    } catch (err) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('An error occurred while saving the project.');
      }
    }
  };

  const statusOptions = [
    { label: 'Active', value: 'ACTIVE' },
    { label: 'On Hold', value: 'ON_HOLD' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Archived', value: 'ARCHIVED' },
  ];

  const { onBlur: registerRepoOnBlur, ...repoFieldProps } = register('repositoryUrl');

  const activeLinkedLabel =
    selectedRepo?.fullName ||
    (selectedRepoId && projectToEdit?.githubRepoId === selectedRepoId
      ? projectToEdit.githubRepoFullName
      : null);
  const activeLinkedVisibility =
    selectedRepo?.isPrivate ?? (projectToEdit?.githubVisibility === 'private');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Project' : 'Create New Project'}
      description={
        isEditing
          ? 'Update the project details and metadata'
          : 'Define a new project repository or workspace to track'
      }
      className="max-w-xl"
    >
      {errorMsg && (
        <div className="mb-4">
          <Alert variant="error">{errorMsg}</Alert>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Project Name *"
          placeholder="e.g. DevPulse Web Platform"
          error={errors.name?.message}
          {...register('name')}
        />

        <Textarea
          label="Description"
          placeholder="What is this project about?"
          error={errors.description?.message}
          {...register('description')}
        />

        {/* GitHub Repository Section (Optional) */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-200 flex items-center gap-1.5">
              <GitHubIcon className="w-3.5 h-3.5 text-zinc-300" />
              <span>GitHub Repository</span>
              <span className="text-zinc-500 font-normal">(optional)</span>
            </span>

            {isGitHubConnected && (
              <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setRepoMode('github')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    repoMode === 'github'
                      ? 'bg-zinc-800 text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Select from GitHub
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRepoMode('manual');
                    setSelectedRepo(null);
                    setSelectedRepoId(null);
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    repoMode === 'manual'
                      ? 'bg-zinc-800 text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Enter URL Manually
                </button>
              </div>
            )}
          </div>

          {!isGitHubConnected ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3 py-2.5">
                <p className="text-xs text-zinc-400">
                  Connect your GitHub account to select repositories directly.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleConnectGitHub}
                  isLoading={isConnectingGitHub}
                  className="shrink-0"
                  leftIcon={<GitHubIcon className="w-3.5 h-3.5" />}
                >
                  Connect GitHub
                </Button>
              </div>

              <Input
                label="Repository URL (Manual)"
                placeholder="https://github.com/..."
                error={errors.repositoryUrl?.message}
                {...repoFieldProps}
                onBlur={(e) => {
                  registerRepoOnBlur(e);
                  const trimmed = e.target.value.trim();
                  if (!trimmed) {
                    if (e.target.value !== '') {
                      setValue('repositoryUrl', '', { shouldValidate: true });
                    }
                    return;
                  }
                  if (isValidUrl(trimmed)) {
                    setValue('repositoryUrl', normalizeUrl(trimmed), { shouldValidate: true });
                  }
                }}
              />
            </div>
          ) : repoMode === 'github' ? (
            <div className="space-y-2.5">
              {selectedRepoId && activeLinkedLabel && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <GitHubIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="font-mono font-medium text-blue-200 truncate">
                      {activeLinkedLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-zinc-300">
                      {activeLinkedVisibility ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                      {activeLinkedVisibility ? 'Private' : 'Public'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearGitHubRepo}
                    title="Clear selected repository"
                    className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <GitHubRepoSelector
                selectedRepoId={selectedRepoId}
                currentProjectId={projectToEdit?.id ?? null}
                onSelect={handleSelectGitHubRepo}
              />
            </div>
          ) : (
            <Input
              label="Repository URL"
              placeholder="https://github.com/..."
              error={errors.repositoryUrl?.message}
              {...repoFieldProps}
              onBlur={(e) => {
                registerRepoOnBlur(e);
                const trimmed = e.target.value.trim();
                if (!trimmed) {
                  if (e.target.value !== '') {
                    setValue('repositoryUrl', '', { shouldValidate: true });
                  }
                  return;
                }
                if (isValidUrl(trimmed)) {
                  setValue('repositoryUrl', normalizeUrl(trimmed), { shouldValidate: true });
                }
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Project Status"
            options={statusOptions}
            error={errors.status?.message}
            {...register('status')}
          />

          <Input
            label="Tech Stack"
            placeholder="e.g. React, TypeScript, Spring Boot"
            error={errors.techStack?.message}
            {...register('techStack')}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            isLoading={isSubmitting || createMutation.isPending || updateMutation.isPending}
          >
            {isEditing ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
