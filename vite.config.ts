import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
    // Keep the logos as files: the Content Security Policy allows images from this site only.
    assetsInlineLimit: 0,
  },
});
