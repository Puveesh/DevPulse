import React, { useState } from 'react';
import { Shield, ExternalLink } from 'lucide-react';
import { DevPulseLogo } from '../common/DevPulseLogo';
import { Modal } from '../ui/Modal';

function GithubIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

/**
 * Persistent Global Footer
 * Mounted once in AppLayout to guarantee that navigation between
 * Dashboard, Projects, Worklogs, Analytics, and Settings updates only
 * the page content while this footer remains permanently mounted.
 */
export const Footer = React.memo(function Footer() {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  return (
    <>
      <footer className="shrink-0 w-full border-t border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md py-2.5 sm:py-3 px-6 md:px-8 text-xs text-zinc-400 z-20 transition-colors duration-150">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          {/* Brand, Tagline & Copyright */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-center sm:text-left">
            <div className="flex items-center gap-2">
              <DevPulseLogo size="xs" variant="badge" />
              <span className="footer-brand-title font-semibold text-zinc-200 tracking-tight">DevPulse</span>
            </div>
            <span className="footer-divider text-zinc-700 hidden sm:inline" aria-hidden="true">•</span>
            <span className="footer-tagline text-zinc-400">Built for developers who build.</span>
            <span className="footer-divider text-zinc-700 hidden sm:inline" aria-hidden="true">•</span>
            <span className="footer-copyright text-zinc-500">© 2026 DevPulse. All rights reserved.</span>
          </div>

          {/* Valid Destination Links */}
          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="footer-link text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="footer-link text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Privacy
            </button>
            <a
              href="https://github.com/Puveesh/DevPulse"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link flex items-center gap-1.5 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              title="View DevPulse repository on GitHub"
            >
              <GithubIcon className="w-3.5 h-3.5" />
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3 text-zinc-500" />
            </a>
          </div>
        </div>
      </footer>

      {/* About DevPulse Modal */}
      <Modal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        title={
          <div className="flex items-center gap-2.5">
            <DevPulseLogo size="sm" variant="badge" />
            <div>
              <span className="text-base font-bold text-zinc-100">About DevPulse</span>
              <span className="ml-2 text-[11px] font-mono text-zinc-500">v0.1.0-alpha</span>
            </div>
          </div>
        }
        description="Developer Worklog & Performance Analytics Platform"
      >
        <div className="space-y-4 text-xs text-zinc-300">
          <p className="text-zinc-300 leading-relaxed">
            DevPulse is an intelligent developer workspace designed to streamline project management, track deep work sessions, and deliver actionable engineering productivity metrics.
          </p>

          <div className="rounded-lg bg-zinc-900/60 border border-zinc-800/80 p-3.5 space-y-2">
            <div className="font-semibold text-zinc-200">Core Highlights</div>
            <ul className="list-disc list-inside space-y-1 text-zinc-400">
              <li>Real-time work session tracking with active timers and pause intervals</li>
              <li>GitHub &amp; LeetCode-style monthly contribution activity heatmaps</li>
              <li>Context-aware daily notes powered by rich text editor and project linking</li>
              <li>Zero-telemetry data isolation and encrypted bearer session tokens</li>
            </ul>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-zinc-400">
            <span>Built for developers who build.</span>
            <a
              href="https://github.com/Puveesh/DevPulse"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium transition-colors"
            >
              <GithubIcon className="w-3.5 h-3.5" />
              <span>GitHub Repository</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </Modal>

      {/* Privacy & Security Modal */}
      <Modal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        title={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-400">
              <Shield className="w-4 h-4 text-emerald-500" />
            </div>
            <span className="text-base font-bold text-zinc-100">Privacy &amp; Security</span>
          </div>
        }
        description="How DevPulse safeguards your development telemetry and workspace data"
      >
        <div className="space-y-4 text-xs text-zinc-300">
          <div className="space-y-3">
            <div className="rounded-lg bg-zinc-900/60 border border-zinc-800/80 p-3.5 space-y-1.5">
              <div className="font-semibold text-zinc-200">Data Isolation &amp; Ownership</div>
              <p className="text-zinc-400 leading-relaxed">
                All projects, session notes, task lists, and worklogs belong exclusively to your authenticated developer account. DevPulse does not sell, profile, or share your data with advertisers.
              </p>
            </div>

            <div className="rounded-lg bg-zinc-900/60 border border-zinc-800/80 p-3.5 space-y-1.5">
              <div className="font-semibold text-zinc-200">Authentication &amp; Session Storage</div>
              <p className="text-zinc-400 leading-relaxed">
                Sessions are authenticated via industry-standard cryptographically signed JWTs. Tokens are securely stored within your browser client with active token invalidation upon sign-out.
              </p>
            </div>

            <div className="rounded-lg bg-zinc-900/60 border border-zinc-800/80 p-3.5 space-y-1.5">
              <div className="font-semibold text-zinc-200">Zero Third-Party Trackers</div>
              <p className="text-zinc-400 leading-relaxed">
                DevPulse is strictly tracker-free. We do not load third-party ad networks, telemetry trackers, or external tracking pixels into the application shell.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-800 flex justify-end">
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(false)}
              className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
});

export default Footer;
