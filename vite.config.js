import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { placeFiles } from './tools/placeFiles.js';

const SITE_PAGES = ['index', 'parents'];

function readPart(name) {
  return readFileSync(resolve(import.meta.dirname, `site/parts/${name}.html`), 'utf8');
}

/** Puts the same header and footer on every page of the website, and marks the link to the page itself. */
const siteParts = {
  name: 'site-parts',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const address = path.replace(/index\.html$/, '');
      const header = readPart('header').replace(`<a href="${address}"`, `<a aria-current="page" href="${address}"`);

      return html.replace('<!-- header -->', () => header).replace('<!-- footer -->', () => readPart('footer'));
    },
  },
};

export default defineConfig({
  plugins: [siteParts, placeFiles()],
  test: {
    // Some tests play whole matches or look at every spot of a place. That takes a few seconds while all others run too.
    testTimeout: 20_000,
  },
  build: {
    rolldownOptions: {
      input: ['index.html', ...SITE_PAGES.map((page) => `site/${page}.html`)],
    },
  },
});
