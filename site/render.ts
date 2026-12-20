import type { TextTree } from '../src/languages/texts';

// Makes the pages of the website in every language. The HTML files have keys instead of texts, such as {{ front.title }}.
// English is at the top, and every other language in a folder of its own, such as /nl/parents.html.

const ENGLISH_CODE = 'en';

/** The pages that there are in every language. */
const PAGE_FILES = ['index.html', 'parents.html'];

/** Where the website is online. Search engines and previews in chats need whole addresses. */
export const SITE_ADDRESS = 'https://hc.experiment.games/';

/** The picture that chats show with a link to the website. The build puts it online at a name that doesn't change. */
export const PREVIEW_PICTURE = { file: 'site/pictures/hero.png', path: 'preview.png', width: 810, height: 375 };

/** For whom the game is, in years. */
const AGES = { from: 6, to: 9 };

/** A language of the website, by its code. */
export type Languages = Record<string, TextTree>;

export interface Page {
  /** Where it goes online, from the folder of the website. */
  path: string;
  /** The HTML file that it is made of. */
  file: string;
  code: string;
}

export function listPages(languages: Languages): Page[] {
  return Object.keys(languages).flatMap((code) =>
    PAGE_FILES.map((file) => ({ path: code === ENGLISH_CODE ? file : `${code}/${file}`, file, code })),
  );
}

/** The address of a page, as links have it. */
function getAddress({ path }: Page): string {
  return `/${path.replace(/index\.html$/, '')}`;
}

function getWholeAddress(page: Page): string {
  return new URL(getAddress(page).slice(1), SITE_ADDRESS).href;
}

/** The same page in every language, and which of them is for someone whose language the website doesn't have. */
function listVersions(page: Page, languages: Languages): { code: string; address: string }[] {
  const versions = listPages(languages).filter(({ file }) => file === page.file);
  const english = versions.find(({ code }) => code === ENGLISH_CODE);

  return [
    ...versions.map((version) => ({ code: version.code, address: getWholeAddress(version) })),
    ...(english ? [{ code: 'x-default', address: getWholeAddress(english) }] : []),
  ];
}

function escapeText(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

function findText(texts: TextTree, key: string): string | undefined {
  const text = key
    .split('.')
    .reduce<TextTree | undefined>((tree, part) => (tree as Record<string, TextTree> | undefined)?.[part], texts);

  return typeof text === 'string' && text ? text : undefined;
}

/** Finds a text in a language, or the English one for what isn't translated yet. */
function getText(languages: Languages, code: string, key: string): string {
  const text = findText(languages[code], key) ?? findText(languages[ENGLISH_CODE], key);

  if (text === undefined) {
    throw new Error(`The website has no text for "${key}".`);
  }

  // The game marks in the same way where a long word may break.
  return escapeText(text).replaceAll('|', '&shy;');
}

/** Links to the same page in every language. It works without scripts, and each language has its own name. */
function createLanguageMenu(page: Page, languages: Languages): string {
  const links = listPages(languages)
    .filter(({ file }) => file === page.file)
    .map((other) => {
      const current = other.code === page.code ? ' aria-current="true"' : '';
      const name = getText(languages, other.code, 'shared.language');

      return `<a href="${getAddress(other)}" hreflang="${other.code}" lang="${other.code}"${current}>${name}</a>`;
    });

  return `<details class="languages">
    <summary aria-label="{{ shared.languages }}"><i data-icon="globe"></i>${page.code.slice(0, 2).toUpperCase()}</summary>
    <div class="card">${links.join('')}</div>
  </details>`;
}

/**
 * Tells search engines where the page is in every language, and gives chats what they show with a link to it. They show the
 * title and the description that the page has itself.
 */
function createHeadTags(page: Page, languages: Languages, html: string): string {
  const title = /<title>(.*?)<\/title>/.exec(html)?.[1] ?? '';
  const description = /<meta name="description" content="(.*?)"/.exec(html)?.[1] ?? '';
  const address = getWholeAddress(page);
  const versions = listVersions(page, languages).map(
    ({ code, address: other }) => `<link rel="alternate" hreflang="${code}" href="${other}" />`,
  );

  return [
    `<link rel="canonical" href="${address}" />`,
    ...versions,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Headcanon Club" />',
    `<meta property="og:url" content="${address}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${SITE_ADDRESS}${PREVIEW_PICTURE.path}" />`,
    `<meta property="og:image:width" content="${PREVIEW_PICTURE.width}" />`,
    `<meta property="og:image:height" content="${PREVIEW_PICTURE.height}" />`,
    `<meta property="og:image:alt" content="${getText(languages, page.code, 'front.picture')}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
}

/** What search engines can read about the game itself, in the language of the page. */
function createGameData(page: Page, languages: Languages): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: 'Headcanon Club',
    url: getWholeAddress(page),
    description:
      findText(languages[page.code], 'front.description') ?? findText(languages[ENGLISH_CODE], 'front.description'),
    image: `${SITE_ADDRESS}${PREVIEW_PICTURE.path}`,
    inLanguage: Object.keys(languages),
    gamePlatform: ['Web browser', 'Windows', 'macOS', 'Linux'],
    playMode: 'SinglePlayer',
    isAccessibleForFree: true,
    typicalAgeRange: `${AGES.from}-${AGES.to}`,
    audience: { '@type': 'PeopleAudience', suggestedMinAge: AGES.from, suggestedMaxAge: AGES.to },
  };

  // A text could otherwise end the script early.
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}

/** The list of every page for search engines, with where each is in the other languages. */
export function createSitemap(languages: Languages): string {
  const pages = listPages(languages).map((page) => {
    const versions = listVersions(page, languages).map(
      ({ code, address }) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${address}" />`,
    );

    return [`  <url>`, `    <loc>${getWholeAddress(page)}</loc>`, ...versions, `  </url>`].join('\n');
  });
  const game = `  <url>\n    <loc>${SITE_ADDRESS}play/</loc>\n  </url>`;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...pages,
    game,
    '</urlset>',
    '',
  ].join('\n');
}

/** Has the links to other pages stay in the language, and marks the one to the page itself in the header. */
function localizeLinks(html: string, page: Page, languages: Languages): string {
  const pages = listPages(languages).filter(({ code }) => code === page.code);

  return html.replaceAll(
    /<a\b([^>]*?) href="(\/(?:[\w-]+\.html)?)(#[\w-]+)?"/g,
    (link, attributes: string, address: string, hash = '') => {
      const target = pages.find(({ file }) => `/${file.replace(/^index\.html$/, '')}` === address);

      return target ? `<a${attributes} href="${getAddress(target)}${hash}"` : link;
    },
  );
}

/** Makes a whole page out of its HTML file, in the language that it is for. */
export function renderPage(
  html: string,
  page: Page,
  languages: Languages,
  parts: { header: string; footer: string },
): string {
  const address = getAddress(page);
  const localize = (part: string) => localizeLinks(part, page, languages);
  const header = localize(parts.header)
    .replace(`<a href="${address}"`, `<a aria-current="page" href="${address}"`)
    .replace('<!-- languages -->', () => createLanguageMenu(page, languages));
  const localized = localize(html)
    .replace('<!-- header -->', () => header)
    .replace('<!-- footer -->', () => localize(parts.footer));

  const whole = localized
    .replaceAll('{{ code }}', page.code)
    .replaceAll(/\{\{ ([\w.]+) \}\}/g, (_place, key: string) => getText(languages, page.code, key));

  return whole
    .replace('<!-- head -->', () => createHeadTags(page, languages, whole))
    .replace('<!-- game -->', () => createGameData(page, languages));
}
