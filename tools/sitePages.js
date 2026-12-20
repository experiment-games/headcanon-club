import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PREVIEW_PICTURE, createSitemap, listPages, renderPage } from '../site/render.ts';

const ROOT = resolve(import.meta.dirname, '..');

/** @param {string} path */
function readText(path) {
  return readFileSync(resolve(ROOT, path), 'utf8');
}

/** Every language of the website. The pages also use texts of the game, such as the names of places. */
function readLanguages() {
  const codes = readdirSync(resolve(ROOT, 'site/languages')).map((file) => file.slice(0, -'.json'.length));
  const sortedCodes = ['en', ...codes.filter((code) => code !== 'en')];

  return Object.fromEntries(
    sortedCodes.map((code) => [
      code,
      {
        ...JSON.parse(readText(`site/languages/${code}.json`)),
        game: JSON.parse(readText(`src/languages/${code}.json`)),
      },
    ]),
  );
}

/** @param {string} path */
function findPage(path) {
  const file = path.replace(/^\//, '').replace(/(^|\/)$/, '$1index.html');

  return listPages(readLanguages()).find((page) => page.path === file);
}

/**
 * Makes the links of a page relative, so that they work wherever the game is put, such as in a folder of GitHub Pages. Vite
 * does this for pictures, styles and scripts, but not for links.
 *
 * @param {string} html
 * @param {string} path
 */
function makeLinksRelative(html, path) {
  const root = '../'.repeat(path.split('/').length - 2) || './';

  return html.replace(/(<a\b[^>]*\bhref=")\//g, `$1${root}`);
}

/** The files that the website gets, for the build. Most of them only exist there. */
export function listSitePaths() {
  return listPages(readLanguages()).map(({ path }) => path);
}

/**
 * Puts the website online in every language, out of the same two HTML files.
 *
 * @returns {import('vite').Plugin}
 */
export function sitePages() {
  return {
    name: 'site-pages',

    resolveId(id) {
      return findPage(id) ? resolve(ROOT, id) : undefined;
    },

    load(id) {
      const page = listPages(readLanguages()).find(({ path }) => resolve(ROOT, path) === resolve(id));

      return page && readText(page.file);
    },

    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = request.url?.split(/[?#]/)[0] ?? '';
        const page = findPage(path);

        if (!page) {
          next();

          return;
        }

        try {
          response.setHeader('Content-Type', 'text/html');
          response.end(await server.transformIndexHtml(`/${page.path}`, readText(page.file)));
        } catch (error) {
          next(error);
        }
      });
    },

    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: createSitemap(readLanguages()) });
      this.emitFile({
        type: 'asset',
        fileName: PREVIEW_PICTURE.path,
        source: readFileSync(resolve(ROOT, PREVIEW_PICTURE.file)),
      });
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html, { path, server }) {
        const page = findPage(path);

        if (!page) {
          return html;
        }

        const parts = { header: readText('site/parts/header.html'), footer: readText('site/parts/footer.html') };
        const whole = renderPage(html, page, readLanguages(), parts);

        return server ? whole : makeLinksRelative(whole, path);
      },
    },
  };
}
