import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  ExternalLink,
  Loader2,
  Unlink,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { GitHubIcon } from '../../../components/common/GitHubIcon';
import { cn } from '../../../lib/utils';
import { isValidUrl, normalizeUrl } from '../../../lib/url';
import type { GitHubConnectionStatus } from '../../../types';

interface Step3LinksProps {
  githubConnection?: GitHubConnectionStatus | null;
  isGitHubLoading?: boolean;
  isConnectingGitHub?: boolean;
  isDisconnectingGitHub?: boolean;
  onConnectGitHub?: (includePrivate: boolean) => void;
  onDisconnectGitHub?: () => void;
  portfolioUrl: string;
  onPortfolioUrlChange: (val: string) => void;
  linkedinUrl: string;
  onLinkedinUrlChange: (val: string) => void;
  onBack: () => void;
  onComplete: () => void;
  isSubmitting: boolean;
}

export const Step3Links: React.FC<Step3LinksProps> = ({
  githubConnection,
  isGitHubLoading = false,
  isConnectingGitHub = false,
  isDisconnectingGitHub = false,
  onConnectGitHub,
  onDisconnectGitHub,
  portfolioUrl,
  onPortfolioUrlChange,
  linkedinUrl,
  onLinkedinUrlChange,
  onBack,
  onComplete,
  isSubmitting,
}) => {
  const [includePrivate, setIncludePrivate] = useState(true);
  const [errors, setErrors] = useState<{
    portfolioUrl?: string;
    linkedinUrl?: string;
  }>({});

  const isGitHubConnected = Boolean(githubConnection?.connected);

  const handleBlurNormalize = (
    field: 'portfolioUrl' | 'linkedinUrl',
    value: string,
    onChange: (val: string) => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) {
      if (value !== '') onChange('');
      return;
    }

    if (isValidUrl(trimmed)) {
      onChange(normalizeUrl(trimmed));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    }
  };

  const handleValidateAndComplete = () => {
    const newErrors: typeof errors = {};

    if (!isValidUrl(portfolioUrl)) {
      newErrors.portfolioUrl = 'Please enter a valid Portfolio URL (e.g. https://myportfolio.dev).';
    }

    if (!isValidUrl(linkedinUrl)) {
      newErrors.linkedinUrl = 'Please enter a valid LinkedIn URL (e.g. https://linkedin.com/in/username).';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (portfolioUrl.trim()) onPortfolioUrlChange(normalizeUrl(portfolioUrl));
    if (linkedinUrl.trim()) onLinkedinUrlChange(normalizeUrl(linkedinUrl));

    setErrors({});
    onComplete();
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-100">
          Connect Your Developer Accounts
        </h1>
        <p className="text-sm md:text-base text-zinc-400 max-w-md mx-auto">
          Connect your developer accounts to bring your projects and repositories into DevPulse.
        </p>
      </div>

      {/* GitHub Connection Card */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 shadow-xl shadow-black/30 backdrop-blur-sm space-y-4">
        {isGitHubLoading ? (
          <div className="flex items-center gap-3 text-xs text-zinc-400 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
            <span>Checking GitHub connection status...</span>
          </div>
        ) : isGitHubConnected && githubConnection ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {githubConnection.avatarUrl ? (
                <img
                  src={githubConnection.avatarUrl}
                  alt={githubConnection.username || 'GitHub Avatar'}
                  className="w-12 h-12 rounded-full border-2 border-emerald-500/40 object-cover shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full border border-zinc-700 bg-zinc-800 flex items-center justify-center shrink-0">
                  <GitHubIcon className="w-6 h-6 text-zinc-200" />
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white truncate">
                    @{githubConnection.username}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 className="w-3 h-3" />
                    Connected
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  {githubConnection.totalReposCount} accessible repositories ready for DevPulse projects.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onConnectGitHub?.(includePrivate)}
                disabled={isConnectingGitHub || isDisconnectingGitHub}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Change account
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDisconnectGitHub?.()}
                isLoading={isDisconnectingGitHub}
                className="border-zinc-700 hover:border-rose-500/50 hover:text-rose-300"
                leftIcon={<Unlink className="w-3.5 h-3.5" />}
              >
                Disconnect
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl border border-zinc-700/80 bg-zinc-950 flex items-center justify-center shrink-0">
                <GitHubIcon className="w-6 h-6 text-white" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-100">Connect GitHub</h2>
                  <span className="text-xs font-normal text-zinc-400">(optional)</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Connect your GitHub account to discover repositories and link them to your DevPulse projects.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePrivate}
                onChange={(e) => setIncludePrivate(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-900 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Allow access to private repositories</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button
                type="button"
                onClick={() => onConnectGitHub?.(includePrivate)}
                isLoading={isConnectingGitHub}
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                leftIcon={<GitHubIcon className="w-4 h-4" />}
              >
                {isConnectingGitHub ? 'Connecting to GitHub...' : 'Connect GitHub'}
              </Button>

              <button
                type="button"
                onClick={handleValidateAndComplete}
                disabled={isSubmitting || isConnectingGitHub}
                className="text-xs text-zinc-400 hover:text-zinc-200 underline underline-offset-4 cursor-pointer"
              >
                Skip for now
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Optional Portfolio & LinkedIn Fields */}
      <div className="space-y-6 p-6 md:p-8 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 shadow-xl shadow-black/30 backdrop-blur-sm">
        {/* Portfolio / Personal Website */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
            <Globe className="h-4 w-4 text-cyan-400" />
            <span>Portfolio / Personal Website</span>
            <span className="text-xs font-normal text-zinc-400">(optional)</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={portfolioUrl}
              onChange={(e) => {
                onPortfolioUrlChange(e.target.value);
                if (errors.portfolioUrl) setErrors((prev) => ({ ...prev, portfolioUrl: undefined }));
              }}
              onBlur={() => handleBlurNormalize('portfolioUrl', portfolioUrl, onPortfolioUrlChange)}
              placeholder="https://yourportfolio.dev"
              className={cn(
                'w-full rounded-lg border bg-zinc-900/90 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus:ring-2',
                errors.portfolioUrl
                  ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-zinc-800 focus:border-emerald-500/70 focus:ring-emerald-500/20'
              )}
            />
          </div>
          {errors.portfolioUrl ? (
            <p className="text-xs text-rose-400">{errors.portfolioUrl}</p>
          ) : (
            <p className="text-xs text-zinc-400">Your portfolio, blog, or personal showcase domain.</p>
          )}
        </div>

        {/* LinkedIn */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
            <ExternalLink className="h-4 w-4 text-blue-400" />
            <span>LinkedIn Profile</span>
            <span className="text-xs font-normal text-zinc-400">(optional)</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={linkedinUrl}
              onChange={(e) => {
                onLinkedinUrlChange(e.target.value);
                if (errors.linkedinUrl) setErrors((prev) => ({ ...prev, linkedinUrl: undefined }));
              }}
              onBlur={() => handleBlurNormalize('linkedinUrl', linkedinUrl, onLinkedinUrlChange)}
              placeholder="https://linkedin.com/in/your-username"
              className={cn(
                'w-full rounded-lg border bg-zinc-900/90 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus:ring-2',
                errors.linkedinUrl
                  ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-zinc-800 focus:border-emerald-500/70 focus:ring-emerald-500/20'
              )}
            />
          </div>
          {errors.linkedinUrl ? (
            <p className="text-xs text-rose-400">{errors.linkedinUrl}</p>
          ) : (
            <p className="text-xs text-zinc-400">Your professional network profile.</p>
          )}
        </div>
      </div>

      {/* Step Navigation */}
      <div className="pt-4 flex items-center justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          leftIcon={<ArrowLeft className="h-4 w-4 shrink-0" />}
          className="border-zinc-700 text-zinc-300 hover:text-white font-medium px-4 py-2"
        >
          Back
        </Button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-400 hidden sm:inline">Step 3 of 3</span>
          <Button
            type="button"
            onClick={handleValidateAndComplete}
            disabled={isSubmitting}
            leftIcon={
              isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )
            }
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 shadow-lg shadow-emerald-950/40"
          >
            {isSubmitting ? 'Completing setup...' : 'Complete Profile'}
          </Button>
        </div>
      </div>
    </div>
  );
};
