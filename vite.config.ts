import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import { resolve } from 'path';
import manifest from './manifest.json';

// @crxjs/vite-plugin >=2.4 clears its content-script map in buildStart on every
// build, but only refills it when transforming its virtual manifest module.
// In `vite build --watch` Rollup reuses that module from cache without
// transforming it, so every rebuild after the first fails with
// "Content script fileName is undefined". Force it to be transformed again.
const crxWatchManifest: Plugin = {
  name: 'crx-watch-manifest',
  apply: 'build',
  shouldTransformCachedModule: ({ id }) => (id === '/@crx/manifest' ? true : null),
};

export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),
    crxWatchManifest,
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: process.env.NODE_ENV === 'development',
  },
});
