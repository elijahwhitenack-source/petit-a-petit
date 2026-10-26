/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { contentPipeline } from './src/content/pipeline.ts';

// GitHub Pages serves the app from /<repo>/. Change this if the repo is renamed.
const BASE = '/petit-a-petit/';

export default defineConfig({
  base: BASE,
  plugins: [
    contentPipeline(
      fileURLToPath(new URL('./CONTENT_REVIEW.md', import.meta.url)),
      fileURLToPath(new URL('./public/audio', import.meta.url)),
    ),
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/favicon.svg', 'icons/apple-touch-icon-180.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2,json,mp3}'],
        navigateFallback: `${BASE}index.html`,
      },
      manifest: {
        name: 'Petit à Petit',
        short_name: 'Petit à Petit',
        description: 'French, little by little.',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#F6F1E7',
        background_color: '#F6F1E7',
        start_url: BASE,
        scope: BASE,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/._*'],
    setupFiles: ['src/tests/setup.ts'],
  },
});
