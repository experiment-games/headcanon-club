import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fillFile } from './fillFile';
import { fillIn, type Texts } from './texts';

describe('a text with values', () => {
  it('has them wherever the language puts them', () => {
    expect(fillIn('{price} for {name}, {name}!', { name: 'a hat', price: 5 })).toBe('5 for a hat, a hat!');
  });

  it('takes a name as it is', () => {
    expect(fillIn('hi {name}', { name: '$& {name}' })).toBe('hi $& {name}');
  });
});

/** A few words in another language, with letters that English doesn't have. */
function createTexts(): Texts {
  const file = fillFile({});
  file.furniture.sofa.name = 'Größe Bank';
  file.places.castle = { name: 'Het kasteel', shortName: 'Kasteel' };
  file.furniture.wandRack.name = 'Tover|stokken|rek';
  file.phrases.love_song.text = 'Mooi liedje!';
  file.phrases.not_my_song.text = 'Geen mooi liedje.';
  file.phrases.treasure_hunt.text = 'Zullen we graven!';
  file.guests.parrot[0] = 'Krah!';

  file.chat = {
    fillers: 'we een',
    positive: 'mooi leuk leuke',
    negative: 'stom',
    negations: 'geen niet',
    questions: 'zullen',
    pluralEndings: 'en s',
    shorthand: { lied: 'liedje' },
  };
  file.names = { first: 'Dappere Vrolijke', last: 'Draak Otter' };

  return file;
}

/** Loads a part of the game as it is in that language. */
async function loadGame() {
  vi.resetModules();
  const { setLanguage } = await import('./texts');
  setLanguage('nl', createTexts());

  return {
    ...(await import('../furniture/catalogue')),
    ...(await import('../furniture/catalogueSearch')),
    ...(await import('../chat/suggest')),
    ...(await import('../chat/botLines')),
    ...(await import('../chat/names')),
    ...(await import('../world/publicRooms')),
    ...(await import('../themeChoices')),
  };
}

describe('the game in another language', () => {
  let game: Awaited<ReturnType<typeof loadGame>>;

  beforeAll(async () => {
    game = await loadGame();
  });

  afterAll(() => vi.resetModules());

  it('has furniture that is found by its translated name', () => {
    const found = game.searchItems(Object.values(game.CATALOGUE), 'grosse', () => '');

    expect(found.map(({ id }) => id)).toEqual(['sofa']);
  });

  it('finds a long word that may break, and never shows the mark for that', () => {
    const found = game.searchItems(Object.values(game.CATALOGUE), 'toverstokkenrek', () => '');

    expect(found.map(({ name }) => name)).toEqual(['Tover\u00adstokken\u00adrek']);
  });

  it('has English for what is not translated yet', () => {
    expect(game.CATALOGUE.table.name).toBe('Café table');
    expect(game.CATALOGUE.rowingBoat.parrot?.name).toBe('Captain Kiwi');
  });

  it('has places with and without an article', () => {
    const castle = game.PUBLIC_ROOMS.find(({ id }) => id === 'castle');

    expect(castle).toMatchObject({ name: 'Het kasteel', shortName: 'Kasteel' });
  });

  it.each([
    ['leuk lied', 'Mooi liedje!'],
    ['leuke liedjes', 'Mooi liedje!'],
    ['stom liedje', 'Geen mooi liedje.'],
  ])('looks for "%s" with the words of that language', (text, expected) => {
    expect(game.suggestPhrases(text)[0]?.text).toBe(expected);
  });

  it('has translated lines and names', () => {
    const lines = Array.from({ length: 200 }, () => game.pickBotLine('parrot'));

    expect(lines).toContain('Krah!');
    expect(lines).not.toContain('Squawk!');
    expect(game.createRandomName()).toMatch(/^(Dappere|Vrolijke) (Draak|Otter)$/);
  });

  it('still never talks about what a parent left out', () => {
    const listTexts = () => game.listPhrases().map(({ text }) => text);
    expect(listTexts()).toContain('Zullen we graven!');
    game.leaveOutThemes(['pirates']);

    expect(listTexts()).not.toContain('Zullen we graven!');
    game.leaveOutThemes([]);
  });
});
