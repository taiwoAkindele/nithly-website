import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { pages } from './scripts/serve.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['VITE_', 'VERCEL']);
  if (env.VERCEL && (!env.VITE_SITE_ORIGIN || !env.VITE_DASHBOARD_ORIGIN)) {
    throw new Error('Set VITE_SITE_ORIGIN and VITE_DASHBOARD_ORIGIN for this deployment.');
  }
  if (env.VERCEL_ENV === 'preview' && env.VITE_INDEX_PUBLIC === 'true') {
    throw new Error('Preview sites must remain private.');
  }
  return {
    plugins: [react(), pages()],
    appType: 'custom',
    build: { sourcemap: false, assetsInlineLimit: 0 },
    define: { 'import.meta.env.VERCEL_ENV': JSON.stringify(env.VERCEL_ENV ?? '') },
  };
});
