/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

const DEFAULT_SITE_ORIGIN = 'https://devpulselite.vercel.app';

function resolvePublicSiteOrigin(): string {
  const explicitOrigin = process.env.VITE_SITE_URL?.trim();
  if (explicitOrigin) {
    return explicitOrigin.replace(/\/+$/, '');
  }
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  return DEFAULT_SITE_ORIGIN;
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'devpulse-og-origin',
      transformIndexHtml(html) {
        const origin = resolvePublicSiteOrigin();
        return origin === DEFAULT_SITE_ORIGIN
          ? html
          : html.replaceAll(DEFAULT_SITE_ORIGIN, origin);
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
