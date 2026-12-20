import type { TextTree } from '../src/languages/texts';

// Makes the pages of the website in every language. The HTML files have keys instead of texts, such as {{ front.title }}.
// English is at the top, and every other language in a folder of its own, such as /nl/parents.html.

const ENGLISH_CODE = 'en';

/** The pages that there are in every language. */
const PAGE_FILES = ['index.html', 'parents.html'];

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

  return localized
    .replaceAll('{{ code }}', page.code)
    .replaceAll(/\{\{ ([\w.]+) \}\}/g, (_place, key: string) => getText(languages, page.code, key));
}
