import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { placeFiles } from './tools/placeFiles.js';

/** The website comes first, and the game is in a folder of its own. */
const PAGES = ['index.html', 'parents.html', 'play/index.html'];

function readPart(name) {
  return readFileSync(resolve(import.meta.dirname, `site/parts/${name}.html`), 'utf8');
}

/**
 * Makes the links of a page relative, so that they work wherever the game is put, such as in a folder of GitHub Pages. Vite
 * does this for pictures, styles and scripts, but not for links.
 */
function makeLinksRelative(html, path) {
  const root = '../'.repeat(path.split('/').length - 2) || './';

  return html.replace(/(<a\b[^>]*\bhref=")\//g, `$1${root}`);
}

/** Puts the same header and footer on every page of the website, and marks the link to the page itself. */
const siteParts = {
  name: 'site-parts',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path, server }) {
      const address = path.replace(/index\.html$/, '');
      const header = readPart('header').replace(`<a href="${address}"`, `<a aria-current="page" href="${address}"`);

      const page = html.replace('<!-- header -->', () => header).replace('<!-- footer -->', () => readPart('footer'));

      return server ? page : makeLinksRelative(page, path);
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [siteParts, placeFiles()],
  test: {
    // Some tests play whole matches or look at every spot of a place. That takes a few seconds while all others run too.
    testTimeout: 20_000,
  },
  build: {
    rolldownOptions: {
      input: PAGES,
    },
  },
});
