import { describe, expect, it } from 'vitest';
import frontPage from '../index.html?raw';
import parentsPage from '../parents.html?raw';
import desktopBuild from '../desktop/builder.yml?raw';
import gamePage from '../play/index.html?raw';
import { ENGLISH, type TextTree } from '../src/languages/texts';
import { PLACE_IDS } from '../src/world/places';
import footer from './parts/footer.html?raw';
import header from './parts/header.html?raw';
import robots from '../public/robots.txt?raw';
import readme from '../README.md?raw';
import { PREVIEW_PICTURE, SITE_ADDRESS, createSitemap, listPages, renderPage } from './render';

function readFolder(files: Record<string, TextTree>): Record<string, TextTree> {
  return Object.fromEntries(
    Object.entries(files).map(([file, texts]) => [file.slice(file.lastIndexOf('/') + 1, -'.json'.length), texts]),
  );
}

const SITE_TEXTS = readFolder(
  import.meta.glob<TextTree>('./languages/*.json', { import: 'default', eager: true }),
) as Record<string, Record<string, TextTree>>;
const GAME_TEXTS = readFolder(
  import.meta.glob<TextTree>('../src/languages/*.json', { import: 'default', eager: true }),
);

const LANGUAGES = Object.fromEntries(
  Object.entries(SITE_TEXTS).map(([code, texts]) => [code, { ...texts, game: GAME_TEXTS[code] }]),
);

const FILES_WITH_KEYS: Record<string, string> = { 'index.html': frontPage, 'parents.html': parentsPage };

/** By their address, with the header and footer. */
const PAGES: Record<string, string> = {
  '/play/': gamePage,
  ...Object.fromEntries(
    listPages(LANGUAGES).map((page) => [
      `/${page.path}`.replace(/index\.html$/, ''),
      renderPage(FILES_WITH_KEYS[page.file], page, LANGUAGES, { header, footer }),
    ]),
  ),
};

const PICTURES = Object.keys(import.meta.glob('./pictures/*.png')).map((file) => file.replace('.', '/site'));

/** Files that go online as they are. */
const FILES = Object.keys(import.meta.glob('../public/*')).map((file) => file.replace('../public', ''));

/** What the game does with the part of an address behind the #. */
const GAME_HASHES = ['parents'];

function listMatches(page: string, pattern: RegExp): string[] {
  return [...page.matchAll(pattern)].map(([, match]) => match);
}

/** Whether a link to a page or a file leads somewhere, also within that page. */
function isWorkingLink(link: string): boolean {
  if (FILES.includes(link)) {
    return true;
  }

  const [address, id] = link.split('#');
  const page = PAGES[address];

  return (
    page !== undefined && (!id || page.includes(`id="${id}"`) || (address === '/play/' && GAME_HASHES.includes(id)))
  );
}

describe('the website', () => {
  it('has the pages that people can go to', () => {
    expect(Object.keys(PAGES)).toEqual(expect.arrayContaining(['/', '/parents.html', '/play/']));
  });

  it.each(Object.entries(PAGES))('has only working links and pictures in %s', (_address, page) => {
    const links = listMatches(page, /<a\b[^>]*\bhref="(\/[^"]*)"/g);
    const pictures = listMatches(page, /src="(\/site\/pictures\/[^"]*)"/g);

    expect(links.filter((link) => !isWorkingLink(link))).toEqual([]);
    expect(pictures.filter((picture) => !PICTURES.includes(picture))).toEqual([]);
  });

  it('names every place on the front page, apart from the grounds that all others are on', () => {
    const names = PLACE_IDS.filter((id) => id !== 'grounds').map((id) => ENGLISH.places[id].shortName);

    // A name can continue on the next line.
    const page = PAGES['/'].replace(/\s+/g, ' ');

    expect(names.filter((name) => !page.includes(name))).toEqual([]);
  });

  it('is in every language of the game', () => {
    expect(Object.keys(SITE_TEXTS).sort()).toEqual(Object.keys(GAME_TEXTS).sort());
  });

  it.each(Object.entries(SITE_TEXTS))('has the same keys in %s as in English', (_code, texts) => {
    const listKeys = (tree: TextTree, path = ''): string[] =>
      typeof tree === 'string'
        ? [tree.trim() ? path : `${path} is empty`]
        : Object.entries(tree).flatMap(([key, part]) => listKeys(part, `${path}.${key}`));

    expect(listKeys(texts).sort()).toEqual(listKeys(SITE_TEXTS.en).sort());
  });

  it('offers every file of the desktop version, from the newest release', () => {
    const links = listMatches(PAGES['/parents.html'], /href="([^"]*\/releases\/[^"]*)"/g);
    const names = listMatches(desktopBuild, /artifactName: (\S+)\.\$\{ext\}/g);
    const folder = 'https://github.com/experiment-games/headcanon-club/releases/latest/download/';

    expect(names).toHaveLength(3);
    expect(links.map((link) => link.replace(/\.\w+$/, '')).sort()).toEqual(names.map((name) => folder + name).sort());
  });

  it.each(Object.keys(SITE_TEXTS))('stays in the language %s, and leads to all others', (code) => {
    const folder = code === 'en' ? '/' : `/${code}/`;
    const page = PAGES[`${folder}parents.html`];

    expect(page).toContain(`<html lang="${code}">`);
    expect(page).toContain(`<a aria-current="page" href="${folder}parents.html"`);
    expect(PAGES[folder]).toContain(`href="${folder}parents.html#download"`);
    expect(page).not.toContain('{{');
    expect(listMatches(page, /<a\b[^>]*\bhreflang="([^"]*)"/g).sort()).toEqual(Object.keys(SITE_TEXTS).sort());
  });
});

describe('what search engines and chats see of the website', () => {
  const WEBSITE_PAGES = Object.entries(PAGES).filter(([address]) => address !== '/play/');
  const CODES = [...Object.keys(SITE_TEXTS), 'x-default'].sort();

  it('is where the README sends people', () => {
    expect(readme).toContain(`(${SITE_ADDRESS})`);
  });

  it('shows search engines where the sitemap is', () => {
    expect(robots).toContain(`Sitemap: ${SITE_ADDRESS}sitemap.xml`);
  });

  it.each(WEBSITE_PAGES)('gives the whole address of %s, and of it in every language', (address, page) => {
    const whole = SITE_ADDRESS + address.slice(1);

    expect(page).toContain(`<link rel="canonical" href="${whole}" />`);
    expect(page).toContain(`<meta property="og:url" content="${whole}" />`);
    expect(listMatches(page, /<link rel="alternate" hreflang="([^"]*)"/g).sort()).toEqual(CODES);
    expect(listMatches(page, /<link rel="alternate" hreflang="[^"]*" href="([^"]*)"/g)).toContain(whole);
  });

  it.each(WEBSITE_PAGES)('has a preview with the title and description of %s', (_address, page) => {
    const title = /<title>(.*?)<\/title>/.exec(page)?.[1];
    const description = /<meta name="description" content="(.*?)"/.exec(page)?.[1];

    expect(title).toBeTruthy();
    expect(description).toBeTruthy();
    expect(page).toContain(`<meta property="og:title" content="${title}" />`);
    expect(page).toContain(`<meta property="og:description" content="${description}" />`);
    expect(page).toContain(`<meta property="og:image" content="${SITE_ADDRESS}${PREVIEW_PICTURE.path}" />`);
  });

  it('has the real size of the preview picture', () => {
    const pictures = import.meta.glob<string>('./pictures/*.png', { query: '?inline', import: 'default', eager: true });
    const file = atob(pictures[PREVIEW_PICTURE.file.replace('site/', './')].split(',')[1]);
    const view = new DataView(Uint8Array.from(file, (letter) => letter.charCodeAt(0)).buffer);

    // A PNG file has its width and height at the start.
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([PREVIEW_PICTURE.width, PREVIEW_PICTURE.height]);
  });

  it.each(Object.keys(SITE_TEXTS))('describes the game on the front page in %s', (code) => {
    const page = PAGES[code === 'en' ? '/' : `/${code}/`];
    const data = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(page)?.[1] ?? '';

    expect(JSON.parse(data)).toMatchObject({
      '@type': 'VideoGame',
      description: (SITE_TEXTS[code].front as Record<string, string>).description,
      isAccessibleForFree: true,
    });
  });

  it('lists every page in the sitemap', () => {
    const addresses = listMatches(createSitemap(LANGUAGES), /<loc>([^<]*)<\/loc>/g);

    expect(addresses.sort()).toEqual(
      Object.keys(PAGES)
        .map((address) => SITE_ADDRESS + address.slice(1))
        .sort(),
    );
  });
});
