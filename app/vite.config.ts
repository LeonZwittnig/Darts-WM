/// <reference types="vitest" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  base: '/darts-wm/',
  plugins: [preact()],
  test: { environment: 'jsdom' },
});
