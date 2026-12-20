import { describe, expect, it } from 'vitest';
import { ENGLISH } from '../src/languages/texts';
import { PLACE_IDS } from '../src/world/places';

/** By their address. The parts are on both pages of the website. */
const PAGES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>(['../*.html', '../play/*.html', './parts/*.html'], {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).map(([file, page]) => [file.replace(/^\.\.?/, '').replace(/index\.html$/, ''), page]),
);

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
});
