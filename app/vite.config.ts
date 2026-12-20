/// <reference types="vitest" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/Darts-WM/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        name: 'Darts-WM 2027',
        short_name: 'Darts-WM',
        description: 'Live-Score, Spielplan, Rangliste, Titelchancen und Turnierbaum der Darts-WM.',
        lang: 'de',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0E1B2C',
        theme_color: '#0E1B2C',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Nur die App-Hülle wird gespeichert. Daten kommen immer frisch vom Worker.
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  test: { environment: 'jsdom', env: { VITE_DATA: 'mock' } },
});
