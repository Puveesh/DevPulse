import React, { useState } from 'react';
import { Check, Code2, Globe, Lock, Search, Star, AlertCircle } from 'lucide-react';
import { useGitHubRepositories } from '../../hooks/useGitHub';
import { Skeleton } from '../../components/ui/Skeleton';
import { Alert } from '../../components/ui/Alert';
import { extractErrorMessage } from '../../lib/api';
import type { GitHubRepo } from '../../types';

interface GitHubRepoSelectorProps {
  selectedRepoId?: number | null;
  currentProjectId?: string | null;
  onSelect: (repo: GitHubRepo) => void;
}

export const GitHubRepoSelector: React.FC<GitHubRepoSelectorProps> = ({
  selectedRepoId,
  currentProjectId,
  onSelect,
}) => {
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, error } = useGitHubRepositories({
    search: search.trim() || undefined,
    size: 100,
    sort: 'updated',
  });

  const repos = data?.repositories || [];

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your GitHub repositories..."
          className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-700/80 bg-zinc-900/90 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500/80"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <Alert variant="error">{extractErrorMessage(error)}</Alert>
      ) : repos.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 text-center text-xs text-zinc-400">
          {search ? 'No repositories match your search.' : 'No repositories found on your connected GitHub account.'}
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/70 divide-y divide-zinc-800/70">
          {repos.map((repo) => {
            const isSelected = selectedRepoId === repo.id;
            const linkedElsewhere =
              repo.alreadyLinkedToProject &&
              repo.linkedProjectId !== currentProjectId;

            return (
              <button
                key={repo.id}
                type="button"
                disabled={linkedElsewhere}
                onClick={() => onSelect(repo)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors ${
                  linkedElsewhere
                    ? 'opacity-55 cursor-not-allowed bg-zinc-950'
                    : isSelected
                    ? 'bg-blue-600/15 border-l-2 border-l-blue-500 cursor-pointer'
                    : 'hover:bg-zinc-900/80 cursor-pointer'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-zinc-100 truncate">
                      {repo.fullName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border ${
                        repo.isPrivate
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                      }`}
                    >
                      {repo.isPrivate ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                      {repo.isPrivate ? 'Private' : 'Public'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                    {repo.language && (
                      <span className="inline-flex items-center gap-1">
                        <Code2 className="w-3 h-3 text-blue-400" />
                        {repo.language}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400" />
                      {repo.stargazersCount}
                    </span>
                    {linkedElsewhere && repo.linkedProjectName && (
                      <span className="inline-flex items-center gap-1 text-amber-400">
                        <AlertCircle className="w-3 h-3" />
                        Linked to {repo.linkedProjectName}
                      </span>
                    )}
                  </div>
                </div>

                {isSelected && (
                  <Check className="w-4 h-4 text-blue-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
