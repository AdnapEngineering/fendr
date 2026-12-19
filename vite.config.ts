import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { catalogPlugin } from './build/catalog-plugin.ts';
import { PAGES, pagesPlugin } from './build/pages-plugin.ts';

/** The headers Cloudflare sends with every page, so that the browser tests run with them too. */
const headers = Object.fromEntries(
  readFileSync('public/_headers', 'utf8')
    .split(/^\/\*$/m)[1]!
    .split(/^\//m)[0]!
    .split('\n')
    .filter(line => line.startsWith('  '))
    .map(line => line.trim().split(/: (.*)/, 2) as [string, string])
);

export default defineConfig({
  preview: { headers },
  plugins: [
    catalogPlugin(),
    pagesPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      // Swipes are saved as they happen, so swapping in a new version never loses anything.
      registerType: 'autoUpdate',
      // src/main.tsx registers it, so the page can reload itself when a new version takes over.
      injectRegister: false,
      manifest: {
        id: '/',
        name: 'Fendr',
        short_name: 'Fendr',
        description: 'Swipe on real cars to find your kind of car.',
        start_url: '/',
        display: 'standalone',
        background_color: '#cde0eb',
        theme_color: '#cde0eb',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Without this a new version waits, and normal reloads keep showing the old one.
        skipWaiting: true,
        // Chrome can miss that, so the page can ask again; see src/lib/update.ts.
        importScripts: ['/skip-waiting.js'],
        // Copies of index.html, which it falls back to for every page.
        globIgnores: [...PAGES.map(page => `${page}.html`), 'skip-waiting.js'],
        globPatterns: ['**/*.{js,css,html,woff2}', 'icons/*', 'qr.svg'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/photos/'),
            handler: 'CacheFirst',
            options: { cacheName: 'photos', expiration: { maxEntries: 400 } },
          },
        ],
      },
    }),
  ],
});
