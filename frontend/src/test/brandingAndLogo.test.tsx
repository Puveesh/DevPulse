import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'fs';
import path from 'path';
import { DevPulseLogo, DevPulseLogoMark } from '../components/common/DevPulseLogo';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { NotFoundPage } from '../pages/NotFoundPage';

describe('DevPulse Branding, Logo & Metadata Suite', () => {
  describe('DevPulseLogo & Mark Component', () => {
    it('renders the DevPulse logo mark with accessible label', () => {
      render(<DevPulseLogoMark />);
      const mark = screen.getByLabelText('DevPulse Logo Mark');
      expect(mark).toBeDefined();
      expect(mark.getAttribute('viewBox')).toBe('0 0 100 100');
    });

    it('renders the logo in badge variant with text and subtitle', () => {
      render(
        <DevPulseLogo
          size="sm"
          variant="badge"
          showText
          subtitle="v0.1.0-alpha"
        />
      );
      expect(screen.getByText('DevPulse')).toBeDefined();
      expect(screen.getByText('v0.1.0-alpha')).toBeDefined();
    });

    it('renders centered lockup for authentication pages', () => {
      const { container } = render(
        <DevPulseLogo
          size="lg"
          variant="badge"
          showText
          subtitle="Developer Worklog & Analytics Platform"
          centered
        />
      );
      expect(screen.getByText('DevPulse')).toBeDefined();
      expect(screen.getByText('Developer Worklog & Analytics Platform')).toBeDefined();
      expect(container.querySelector('.items-center.text-center')).not.toBeNull();
    });

    it('supports multiple standard responsive sizes', () => {
      const { rerender, container } = render(<DevPulseLogo size="xs" variant="badge" />);
      expect(container.querySelector('.w-5.h-5')).not.toBeNull();

      rerender(<DevPulseLogo size="xl" variant="badge" />);
      expect(container.querySelector('.w-16.h-16')).not.toBeNull();
    });
  });

  describe('Branded LoadingSpinner & NotFoundPage', () => {
    it('renders branded animated DevPulse logo in LoadingSpinner', () => {
      render(<LoadingSpinner message="Verifying authentication..." />);
      expect(screen.getByLabelText('DevPulse Logo Mark')).toBeDefined();
      expect(screen.getByText('Verifying authentication...')).toBeDefined();
    });

    it('renders branded DevPulse logo in NotFoundPage', () => {
      render(
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      );
      expect(screen.getByLabelText('DevPulse Logo Mark')).toBeDefined();
      expect(screen.getByText('404')).toBeDefined();
      expect(screen.getByText('Page Not Found')).toBeDefined();
    });
  });

  describe('Static Assets & index.html Metadata', () => {
    it('verifies that DevPulse favicon and asset files exist in public directory', () => {
      const publicDir = path.resolve(process.cwd(), 'public');
      const faviconSvgPath = path.join(publicDir, 'favicon.svg');
      const favicon32Path = path.join(publicDir, 'favicon-32x32.png');
      const favicon16Path = path.join(publicDir, 'favicon-16x16.png');
      const appleTouchPath = path.join(publicDir, 'apple-touch-icon.png');
      const ogImagePath = path.join(publicDir, 'og-image.png');
      const logoSvgPath = path.join(publicDir, 'devpulse-logo.svg');

      expect(fs.existsSync(faviconSvgPath)).toBe(true);
      expect(fs.existsSync(favicon32Path)).toBe(true);
      expect(fs.existsSync(favicon16Path)).toBe(true);
      expect(fs.existsSync(appleTouchPath)).toBe(true);
      expect(fs.existsSync(ogImagePath)).toBe(true);
      expect(fs.existsSync(logoSvgPath)).toBe(true);

      const svgContent = fs.readFileSync(faviconSvgPath, 'utf8');
      expect(svgContent).toContain('<svg');
      expect(svgContent).toContain('M 20 37 L 11 50 L 20 63'); // Left bracket <
      expect(svgContent).toContain('M 80 37 L 89 50 L 80 63'); // Right bracket >
    });

    it('verifies that index.html contains complete DevPulse title, description, and OG metadata', () => {
      const indexHtmlPath = path.resolve(process.cwd(), 'index.html');
      const htmlContent = fs.readFileSync(indexHtmlPath, 'utf8');

      expect(htmlContent).toContain('<title>DevPulse — Developer Work Log &amp; Analytics</title>');
      expect(htmlContent).toContain('name="description"');
      expect(htmlContent).toContain('DevPulse is a developer productivity platform');
      expect(htmlContent).toContain('property="og:site_name" content="DevPulse"');
      expect(htmlContent).toContain('property="og:title" content="DevPulse — Developer Work Log &amp; Analytics"');
      expect(htmlContent).toContain('property="og:image" content="https://devpulselite.vercel.app/og-image.png"');
      expect(htmlContent).toContain('property="og:image:width" content="1200"');
      expect(htmlContent).toContain('property="og:image:height" content="630"');
      expect(htmlContent).toContain('name="twitter:image" content="https://devpulselite.vercel.app/og-image.png"');
      expect(htmlContent).toContain('name="theme-color" content="#090a0f"');
      expect(htmlContent).toContain('rel="icon" type="image/svg+xml" href="/favicon.svg"');
      expect(htmlContent).toContain('rel="apple-touch-icon"');
    });
  });
});
