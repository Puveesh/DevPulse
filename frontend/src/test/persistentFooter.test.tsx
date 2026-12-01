import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Footer } from '../components/layout/Footer';
import { AppLayout } from '../components/layout/AppLayout';
import * as AuthContextModule from '../contexts/AuthContext';
import { vi } from 'vitest';

describe('Persistent Global Footer Tests', () => {
  it('renders copyright, app name, and subtle tagline', () => {
    render(<Footer />);

    expect(screen.getByText('DevPulse')).toBeDefined();
    expect(screen.getByText('Built for developers who build.')).toBeDefined();
    expect(screen.getByText('© 2026 DevPulse. All rights reserved.')).toBeDefined();
  });

  it('renders valid destination links with GitHub repository link', () => {
    render(<Footer />);

    const githubLink = screen.getByTitle('View DevPulse repository on GitHub') as HTMLAnchorElement;
    expect(githubLink).toBeDefined();
    expect(githubLink.href).toBe('https://github.com/Puveesh/DevPulse');
    expect(githubLink.target).toBe('_blank');
    expect(githubLink.rel).toContain('noopener');
    expect(githubLink.rel).toContain('noreferrer');

    expect(screen.getByRole('button', { name: 'About' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Privacy' })).toBeDefined();
  });

  it('opens About modal on clicking About link and closes properly', () => {
    render(<Footer />);

    const aboutBtn = screen.getByRole('button', { name: 'About' });
    fireEvent.click(aboutBtn);

    expect(screen.getByText('About DevPulse')).toBeDefined();
    expect(screen.getByText('v0.1.0-alpha')).toBeDefined();
    expect(screen.getByText(/Developer Worklog & Performance Analytics Platform/i)).toBeDefined();

    // Close button in modal (has sr-only "Close")
    const closeBtn = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(closeBtn);

    expect(screen.queryByText('About DevPulse')).toBeNull();
  });

  it('opens Privacy modal on clicking Privacy link and closes properly', () => {
    render(<Footer />);

    const privacyBtn = screen.getByRole('button', { name: 'Privacy' });
    fireEvent.click(privacyBtn);

    expect(screen.getByText('Privacy & Security')).toBeDefined();
    expect(screen.getByText(/Data Isolation & Ownership/i)).toBeDefined();
    expect(screen.getByText(/Zero Third-Party Trackers/i)).toBeDefined();

    const dismissBtn = screen.getByRole('button', { name: 'Dismiss' });
    fireEvent.click(dismissBtn);

    expect(screen.queryByText('Privacy & Security')).toBeNull();
  });

  it('remains mounted in AppLayout across route navigation without remounting', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u1', email: 'dev@devpulse.io', displayName: 'Developer' } as any,
      token: 'valid-token',
      isLoading: false,
      isAuthenticated: true,
      logout: vi.fn(),
    } as any);

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    function PageOne() {
      return (
        <div>
          <h1>Dashboard Page Content</h1>
          <Link to="/projects">Go to Projects</Link>
        </div>
      );
    }

    function PageTwo() {
      return (
        <div>
          <h1>Projects Page Content</h1>
          <Link to="/dashboard">Go to Dashboard</Link>
        </div>
      );
    }

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<PageOne />} />
              <Route path="/projects" element={<PageTwo />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Initial page: PageOne is rendered and Footer is rendered
    expect(screen.getByText('Dashboard Page Content')).toBeDefined();
    const initialFooterCopyright = screen.getByText('© 2026 DevPulse. All rights reserved.');
    expect(initialFooterCopyright).toBeDefined();

    // Navigate to PageTwo
    const navLink = screen.getByText('Go to Projects');
    fireEvent.click(navLink);

    // Page content changed to PageTwo
    expect(screen.getByText('Projects Page Content')).toBeDefined();
    expect(screen.queryByText('Dashboard Page Content')).toBeNull();

    // Footer is still mounted in DOM (same node element preserved in AppLayout)
    const afterNavFooterCopyright = screen.getByText('© 2026 DevPulse. All rights reserved.');
    expect(afterNavFooterCopyright).toBe(initialFooterCopyright);
  });

  it('places middle content in a scrollable overflow-y-auto container while keeping footer pinned at the bottom', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u1', email: 'dev@devpulse.io', displayName: 'Developer' } as any,
      token: 'valid-token',
      isLoading: false,
      isAuthenticated: true,
      logout: vi.fn(),
    } as any);

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<div>Scrollable Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Verify middle scroll container has overflow-y-auto and min-h-0
    const scrollContainer = container.querySelector('.overflow-y-auto');
    expect(scrollContainer).not.toBeNull();
    expect(scrollContainer?.classList.contains('min-h-0')).toBe(true);
    expect(scrollContainer?.classList.contains('flex-1')).toBe(true);

    // Verify main is inside scrollContainer
    const mainEl = scrollContainer?.querySelector('main');
    expect(mainEl).not.toBeNull();

    // Verify footer is a direct sibling outside scrollContainer and has shrink-0
    const footerEl = container.querySelector('footer');
    expect(footerEl).not.toBeNull();
    expect(scrollContainer?.contains(footerEl!)).toBe(false);
    expect(footerEl?.classList.contains('shrink-0')).toBe(true);
  });
});
