import { defineConfig } from 'vitest/config';
import { placeFiles } from './tools/placeFiles.js';
import { listSitePaths, sitePages } from './tools/sitePages.js';

export default defineConfig({
  base: './',
  plugins: [sitePages(), placeFiles()],
  test: {
    // Some tests play whole matches or look at every spot of a place, and some hooks load most of the game. That takes a
    // few seconds while all others run too.
    testTimeout: 20_000,
    hookTimeout: 20_000,
    setupFiles: ['src/testSetup.ts'],
  },
  build: {
    rolldownOptions: {
      // The website comes first, and the game is in a folder of its own.
      input: [...listSitePaths(), 'play/index.html'],
    },
  },
});
