import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { GitHubRepoExplorer } from './GitHubRepoExplorer';

export function GitHubRepoDetailPage() {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const numericRepoId = repositoryId ? Number(repositoryId) : NaN;
  const initialView = searchParams.get('tab') === 'tracking' ? 'tracking' : 'files';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-4">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => navigate('/github')}
          leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          Back to GitHub Repositories
        </Button>
      </div>

      {!Number.isFinite(numericRepoId) || numericRepoId <= 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
          Invalid GitHub repository identifier.
        </div>
      ) : (
        <GitHubRepoExplorer
          repositoryId={numericRepoId}
          returnTo="/github"
          showOverviewHeader
          showTrackingTab
          initialView={initialView}
        />
      )}
    </div>
  );
}
