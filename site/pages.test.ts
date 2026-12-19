import { describe, expect, it } from 'vitest';

const PAGES = import.meta.glob<string>('./**/*.html', { query: '?raw', import: 'default', eager: true });
const PICTURES = Object.keys(import.meta.glob('./pictures/*.png'));

function listMatches(page: string, pattern: RegExp): string[] {
  return [...page.matchAll(pattern)].map(([, match]) => match);
}

/** Whether a link to a page of the website leads somewhere, also within that page. */
function isWorkingLink(link: string): boolean {
  const [address, id] = link.split('#');
  const page = PAGES[address.replace(/^\/site\//, './').replace(/\/$/, '/index.html')];

  return page !== undefined && (!id || page.includes(`id="${id}"`));
}

describe('the website', () => {
  it.each(Object.entries(PAGES))('has only working links and pictures in %s', (_name, page) => {
    const links = listMatches(page, /href="(\/site\/[^"]*)"/g).filter((link) => !link.endsWith('.css'));
    const pictures = listMatches(page, /src="(\.\/pictures\/[^"]*)"/g);

    expect(links.filter((link) => !isWorkingLink(link))).toEqual([]);
    expect(pictures.filter((picture) => !PICTURES.includes(picture))).toEqual([]);
  });
});
